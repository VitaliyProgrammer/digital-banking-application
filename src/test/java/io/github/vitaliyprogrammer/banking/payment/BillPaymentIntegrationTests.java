package io.github.vitaliyprogrammer.banking.payment;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.get;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.post;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathEqualTo;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathMatching;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.vitaliyprogrammer.banking.IntegrationTest;
import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.card.exception.CardNotUsableException;
import io.github.vitaliyprogrammer.banking.card.exception.CardNotFoundException;
import io.github.vitaliyprogrammer.banking.card.dto.request.IssueCardRequestDto;
import io.github.vitaliyprogrammer.banking.card.service.CardService;
import io.github.vitaliyprogrammer.banking.card.entity.status.CardType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.exception.InsufficientFundsException;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.payment.configuration.ProviderProperties;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillBatchRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillPaymentRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.TopUpRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.FeeQuoteResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidCompanyDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidHomeDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaymentResponseDto;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentStatus;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;
import io.github.vitaliyprogrammer.banking.payment.exception.CurrencyMismatchException;
import io.github.vitaliyprogrammer.banking.payment.exception.IdempotencyKeyReusedException;
import io.github.vitaliyprogrammer.banking.payment.exception.ServiceNameRequiredException;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import io.github.vitaliyprogrammer.banking.payment.service.impl.BillPaymentProcessor;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * Proof tests for phase 4. The provider is a real HTTP server (WireMock) that can be slow, refuse or accept.
 * Whatever it does, the client's money ends up either with the provider or back on the client's account,
 * never stuck or lost, and the ledger reconciles after every test.
 */
class BillPaymentIntegrationTests extends IntegrationTest {

    private static final String PROVIDER = "city-power";

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private AccountService accountService;

    @Autowired
    private BillPaymentProcessor billPaymentProcessor;

    @Autowired
    private ProviderProperties providerProperties;

    private UUID clientId;

    private UUID clientAccount;

    @Autowired
    private CardService cardService;

    private UUID card;

    @BeforeEach
    void clientWithMoney() {
        clientId = createUser();
        clientAccount = accountService.open(clientId, new OpenAccountRequestDto(Currency.UAH)).id();
        paymentService.topUp(clientId, newKey(), new TopUpRequestDto(clientAccount, new BigDecimal("1000.00")));
        card = cardService.issue(clientId, new IssueCardRequestDto(CardType.VIRTUAL, Currency.UAH)).id();
    }

    @Test
    void acceptedPaymentIsSentOnceEvenWithFiveWorkers() throws Exception {
        wireMock.stubFor(post(urlPathEqualTo("/" + PROVIDER + "/payments"))
                .willReturn(okJson("{\"status\": \"ACCEPTED\"}").withFixedDelay(200)));

        BigDecimal inTransitBefore = inTransit();
        PaymentResponseDto payment = payElectricity("300.00");

        assertThat(payment.status()).isEqualTo(PaymentStatus.PROCESSING);
        assertThat(payment.fee()).as("0.5% utilities fee").isEqualByComparingTo("1.50");
        // 300.00 plus the 0.5% utilities fee (1.50) are held at once; a rejection returns both.
        assertThat(balanceOf(clientAccount)).as("held right away").isEqualByComparingTo("698.50");

        // Five application instances wake up at the same moment and look for work.
        runConcurrently(5, i -> () -> billPaymentProcessor.processPending());

        wireMock.verify(1, postRequestedFor(urlPathEqualTo("/" + PROVIDER + "/payments")));
        assertThat(statusOf(payment.id())).isEqualTo(PaymentStatus.COMPLETED);
        // HOLD is shared by all tests, so compare with what was in transit before this payment.
        assertThat(inTransit()).as("nothing left in transit").isEqualByComparingTo(inTransitBefore);
    }

    @Test
    void feeQuoteIsWhatThePaymentCharges() {
        FeeQuoteResponseDto quote = paymentService.quoteBillFee(electricityProvider(), new BigDecimal("300.00"));
        FeeQuoteResponseDto small = paymentService.quoteBillFee(electricityProvider(), new BigDecimal("50.00"));

        assertThat(quote.fee()).as("0.5% utilities fee").isEqualByComparingTo("1.50");
        assertThat(quote.total()).isEqualByComparingTo("301.50");
        assertThat(small.fee()).as("0.25 is below the minimum").isEqualByComparingTo("1.00");
        assertThat(payElectricity("300.00").fee()).isEqualByComparingTo(quote.fee());
    }

    @Test
    void severalBillsArePaidWithOnePayerAndOnceHoweverOftenTheRequestIsRepeated() {
        BillBatchRequestDto request = batch("300.00", "200.00");
        String key = newKey();

        List<PaymentResponseDto> payments = paymentService.payBills(clientId, key, request);
        List<PaymentResponseDto> repeated = paymentService.payBills(clientId, key, request);

        assertThat(payments).hasSize(2).allSatisfy(payment -> {
            assertThat(payment.status()).isEqualTo(PaymentStatus.PROCESSING);
            assertThat(payment.fromCardId()).isEqualTo(card);
            assertThat(payment.fromAccountId()).isEqualTo(clientAccount);
            assertThat(payment.payerName()).isEqualTo("Коваль Олена");
            assertThat(payment.payerAddress()).isEqualTo("Львів, вул. Зелена, 5, кв. 12");
        });
        assertThat(payments).extracting(PaymentResponseDto::batchId).doesNotContainNull().containsOnly(payments.getFirst().batchId());
        assertThat(payments).extracting(PaymentResponseDto::providerAccountNumber)
                .containsExactly("4410012345", "7720054321");
        assertThat(repeated).extracting(PaymentResponseDto::id)
                .containsExactlyElementsOf(payments.stream().map(PaymentResponseDto::id).toList());
        // 300.00 + 1.50 and 200.00 + 1.00, held once.
        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("497.50");
        assertThatThrownBy(() -> paymentService.payBills(clientId, key, batch("300.00", "201.00")))
                .isInstanceOf(IdempotencyKeyReusedException.class);
    }

    @Test
    void anUnlistedServiceIsPaidUnderTheNamesTheClientGave() {
        assertThatThrownBy(() -> paymentService.payBills(clientId, newKey(), other(card, "other-uah", " ", "ТОВ Щит")))
                .isInstanceOf(ServiceNameRequiredException.class);

        String key = newKey();
        PaymentResponseDto payment = paymentService
                .payBills(clientId, key, other(card, "other-uah", " Охорона ", "ТОВ Щит")).getFirst();

        assertThat(payment.serviceName()).isEqualTo("Охорона");
        assertThat(payment.companyName()).isEqualTo("ТОВ Щит");
        assertThat(payment.description()).isEqualTo("ТОВ Щит, 4410012345");
        // Another service under the same key is another request, not a repeated one.
        assertThatThrownBy(() -> paymentService.payBills(clientId, key, other(card, "other-uah", "Ліфт", "ТОВ Щит")))
                .isInstanceOf(IdempotencyKeyReusedException.class);
    }

    @Test
    void aListedServiceIsPaidToACompanyTheClientTyped() {
        assertThatThrownBy(() -> paymentService.payBills(clientId, newKey(), other(card, "own-water-uah", null, " ")))
                .isInstanceOf(ServiceNameRequiredException.class);

        PaymentResponseDto payment = paymentService
                .payBills(clientId, newKey(), other(card, "own-water-uah", null, " Водоканал Стрий ")).getFirst();

        assertThat(payment.companyName()).isEqualTo("Водоканал Стрий");
        assertThat(payment.serviceName()).isNull();
        assertThat(payment.description()).isEqualTo("Водоканал Стрий, 4410012345");
    }

    @Test
    void typedCompaniesAreRememberedTheLastOneFirst() {
        for (String company : List.of("Водоканал Стрий", "Львівводоканал", "Водоканал Стрий")) {
            paymentService.payBills(clientId, newKey(), other(card, "own-water-uah", null, company));
        }
        paymentService.payBills(clientId, newKey(), other(card, "city-water", null, null));
        paymentService.payBills(clientId, newKey(), other(card, "own-gas-uah", null, "Газ з помилкою"));
        wireMock.stubFor(post(urlPathMatching("/.+/payments")).willReturn(okJson("{\"status\": \"ACCEPTED\"}")));
        wireMock.stubFor(post(urlPathMatching("/own-gas-uah/payments"))
                .willReturn(okJson("{\"status\": \"REJECTED\", \"reason\": \"Unknown company\"}")));
        billPaymentProcessor.processPending();

        assertThat(paymentService.getPaidCompanies(clientId)).containsExactly(
                new PaidCompanyDto(ProviderCategory.WATER, Currency.UAH, null, "Водоканал Стрий"),
                new PaidCompanyDto(ProviderCategory.WATER, Currency.UAH, null, "Львівводоканал"));
        assertThat(paymentService.getPaidCompanies(createUser())).isEmpty();
    }

    @Test
    void theNextPaymentStartsFromTheHomeOfTheLastOneThatWasNotRefused() {
        assertThat(paymentService.getLastPaidHome(clientId)).isEqualTo(PaidHomeDto.NONE);

        paymentService.payBills(clientId, newKey(), other(card, "city-water", null, null));
        paymentService.payBills(clientId, newKey(), new BillBatchRequestDto("Олена", "Коваль", "Стрий, Львівська обл.",
                "вул. Нова, 1", " ", card, List.of(new BillBatchRequestDto.Bill(electricityProvider(), "999",
                new BigDecimal("50.00"), null, null))));

        // In parts, exactly as typed: the comma belongs to the city.
        assertThat(paymentService.getLastPaidHome(clientId))
                .isEqualTo(new PaidHomeDto("Стрий, Львівська обл.", "вул. Нова, 1", null, "999"));

        wireMock.stubFor(post(urlPathMatching("/.+/payments")).willReturn(okJson("{\"status\": \"ACCEPTED\"}")));
        wireMock.stubFor(post(urlPathMatching("/" + PROVIDER + "/payments"))
                .willReturn(okJson("{\"status\": \"REJECTED\", \"reason\": \"Unknown account\"}")));
        billPaymentProcessor.processPending();

        assertThat(paymentService.getLastPaidHome(clientId))
                .isEqualTo(new PaidHomeDto("Львів", "вул. Зелена, 5", "12", "4410012345"));
        assertThat(paymentService.getLastPaidHome(createUser())).isEqualTo(PaidHomeDto.NONE);
    }

    @Test
    void aHomeAbroadIsPaidWithACardInItsCurrency() {
        UUID euroAccount = accountService.open(clientId, new OpenAccountRequestDto(Currency.EUR)).id();
        paymentService.topUp(clientId, newKey(), new TopUpRequestDto(euroAccount, new BigDecimal("100.00")));
        UUID euroCard = cardService.issue(clientId, new IssueCardRequestDto(CardType.STUDENT, Currency.EUR)).id();

        PaymentResponseDto payment = paymentService
                .payBills(clientId, newKey(), other(euroCard, "euro-strom", null, null)).getFirst();

        assertThat(payment.currency()).isEqualTo(Currency.EUR);
        assertThat(payment.serviceName()).isNull();
        // 50.00 and the 0.5% fee.
        assertThat(balanceOf(euroAccount)).isEqualByComparingTo("49.75");
        assertThatThrownBy(() -> paymentService.payBills(clientId, newKey(), other(card, "euro-strom", null, null)))
                .isInstanceOf(CurrencyMismatchException.class);
    }

    @Test
    void aBlockedOrSomeoneElsesCardPaysNothing() {
        assertThatThrownBy(() -> paymentService.payBills(createUser(), newKey(), batch("300.00", "200.00")))
                .isInstanceOf(CardNotFoundException.class);

        cardService.block(clientId, card);
        assertThatThrownBy(() -> paymentService.payBills(clientId, newKey(), batch("300.00", "200.00")))
                .isInstanceOf(CardNotUsableException.class);

        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("1000.00");
    }

    @Test
    void whenTheMoneyIsNotEnoughForEveryBillNoneIsPaid() {
        // The first one alone would fit into 1000.00.
        assertThatThrownBy(() -> paymentService.payBills(clientId, newKey(), batch("600.00", "500.00")))
                .isInstanceOf(InsufficientFundsException.class);

        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("1000.00");
    }

    @Test
    void rejectedPaymentReturnsTheMoney() {
        wireMock.stubFor(post(urlPathEqualTo("/" + PROVIDER + "/payments"))
                .willReturn(okJson("{\"status\": \"REJECTED\", \"reason\": \"Unknown personal account\"}")));

        PaymentResponseDto payment = payElectricity("300.00");
        billPaymentProcessor.processPending();

        PaymentResponseDto result = paymentService.getPayment(clientId, payment.id());
        assertThat(result.status()).isEqualTo(PaymentStatus.FAILED);
        assertThat(result.failureReason()).isEqualTo("Unknown personal account");
        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("1000.00");
    }

    @Test
    void timeoutBecomesUnknownAndReconciliationFinishesTheJob() {
        // The provider takes the money, but answers after our timeout. Taken from the configuration, so the test
        // stays a timeout test whatever the timeout is set to.
        int lateBy = (int) providerProperties.readTimeout().plusSeconds(2).toMillis();
        wireMock.stubFor(post(urlPathEqualTo("/" + PROVIDER + "/payments"))
                .willReturn(okJson("{\"status\": \"ACCEPTED\"}").withFixedDelay(lateBy)));

        PaymentResponseDto payment = payElectricity("300.00");
        billPaymentProcessor.processPending();

        // The dangerous moment: we do not know what happened. Not FAILED, so the money is NOT returned yet.
        assertThat(statusOf(payment.id())).isEqualTo(PaymentStatus.UNKNOWN);
        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("698.50");

        wireMock.stubFor(get(urlPathMatching("/" + PROVIDER + "/payments/.+"))
                .willReturn(okJson("{\"status\": \"ACCEPTED\"}")));
        makeDueNow(payment.id());
        billPaymentProcessor.reconcileUnknown();

        assertThat(statusOf(payment.id())).isEqualTo(PaymentStatus.COMPLETED);
        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("698.50");
        // Reconciliation asked; it did not pay a second time.
        wireMock.verify(1, postRequestedFor(urlPathEqualTo("/" + PROVIDER + "/payments")));
    }

    @Test
    void unknownPaymentThatTheProviderNeverGotIsReturned() {
        wireMock.stubFor(post(urlPathEqualTo("/" + PROVIDER + "/payments"))
                .willReturn(aResponse().withStatus(503)));

        PaymentResponseDto payment = payElectricity("300.00");
        billPaymentProcessor.processPending();
        assertThat(statusOf(payment.id())).isEqualTo(PaymentStatus.UNKNOWN);

        wireMock.stubFor(get(urlPathMatching("/" + PROVIDER + "/payments/.+"))
                .willReturn(aResponse().withStatus(404)));
        makeDueNow(payment.id());
        billPaymentProcessor.reconcileUnknown();

        assertThat(statusOf(payment.id())).isEqualTo(PaymentStatus.FAILED);
        assertThat(balanceOf(clientAccount)).isEqualByComparingTo("1000.00");
    }

    private PaymentResponseDto payElectricity(String amount) {
        return paymentService.payBill(clientId, newKey(), new BillPaymentRequestDto(
                electricityProvider(), "4410012345", card, new BigDecimal(amount)));
    }

    private UUID electricityProvider() {
        return jdbcTemplate.queryForObject("SELECT id FROM providers WHERE code = ?", UUID.class, PROVIDER);
    }

    private PaymentStatus statusOf(UUID paymentId) {
        return paymentService.getPayment(clientId, paymentId).status();
    }

    /** Money in transit: HOLD is split into shards (V22), and a hold and its capture may use different ones. */
    private BigDecimal inTransit() {
        return jdbcTemplate.queryForObject(
                "SELECT sum(balance) FROM accounts WHERE type = 'HOLD' AND currency = 'UAH'", BigDecimal.class);
    }

    /** Instead of sleeping until the next reconciliation is due, move that moment into the past. */
    private void makeDueNow(UUID paymentId) {
        jdbcTemplate.update("UPDATE payments SET next_attempt_at = now() - interval '1 second' WHERE id = ?", paymentId);
    }

    private static String newKey() {
        return UUID.randomUUID().toString();
    }

    /** 50.00 to one provider. */
    private BillBatchRequestDto other(UUID fromCard, String providerCode, String serviceName, String companyName) {
        UUID provider = jdbcTemplate.queryForObject("SELECT id FROM providers WHERE code = ?", UUID.class, providerCode);
        return new BillBatchRequestDto("Олена", "Коваль", "Львів", "вул. Зелена, 5", "12", fromCard,
                List.of(new BillBatchRequestDto.Bill(provider, "4410012345", new BigDecimal("50.00"),
                        serviceName, companyName)));
    }

    private BillBatchRequestDto batch(String electricity, String water) {
        UUID waterProvider = jdbcTemplate.queryForObject("SELECT id FROM providers WHERE code = 'city-water'", UUID.class);
        return new BillBatchRequestDto("Олена", "Коваль", "Львів", "вул. Зелена, 5", "12", card,
                List.of(new BillBatchRequestDto.Bill(electricityProvider(), "4410012345", new BigDecimal(electricity),
                                null, null),
                        new BillBatchRequestDto.Bill(waterProvider, "7720054321", new BigDecimal(water), null, null)));
    }
}
