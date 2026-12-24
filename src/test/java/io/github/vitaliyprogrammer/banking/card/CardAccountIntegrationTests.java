package io.github.vitaliyprogrammer.banking.card;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.vitaliyprogrammer.banking.IntegrationTest;
import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountResponseDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.card.dto.request.IssueCardRequestDto;
import io.github.vitaliyprogrammer.banking.card.dto.response.CardResponseDto;
import io.github.vitaliyprogrammer.banking.card.entity.status.CardType;
import io.github.vitaliyprogrammer.banking.card.exception.CardAlreadyExistsException;
import io.github.vitaliyprogrammer.banking.card.service.CardService;
import io.github.vitaliyprogrammer.banking.payment.dto.request.TopUpRequestDto;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class CardAccountIntegrationTests extends IntegrationTest {

    @Autowired
    private CardService cardService;

    @Autowired
    private AccountService accountService;

    @Autowired
    private PaymentService paymentService;

    @Test
    void everyCardHasItsOwnIbanAndMoney() {
        UUID clientId = createUser();
        UUID universal = issue(clientId, CardType.UNIVERSAL, Currency.UAH).accountId();
        UUID payroll = issue(clientId, CardType.PAYROLL, Currency.UAH).accountId();
        UUID euro = issue(clientId, CardType.UNIVERSAL, Currency.EUR).accountId();

        paymentService.topUp(clientId, UUID.randomUUID().toString(),
                new TopUpRequestDto(payroll, new BigDecimal("500.00")));

        assertThat(balanceOf(payroll)).isEqualByComparingTo("500.00");
        assertThat(balanceOf(universal)).isEqualByComparingTo("0.00");
        assertThat(accountService.getAccounts(clientId))
                .extracting(AccountResponseDto::id).containsExactly(universal, payroll, euro);
        assertThat(accountService.getAccounts(clientId))
                .extracting(AccountResponseDto::number).doesNotHaveDuplicates();
        assertThatThrownBy(() -> issue(clientId, CardType.PAYROLL, Currency.UAH))
                .isInstanceOf(CardAlreadyExistsException.class);
    }

    @Test
    void aCardTakesAnAccountThatHasNoCardYet() {
        UUID clientId = createUser();
        UUID account = accountService.open(clientId, new OpenAccountRequestDto(Currency.USD)).id();

        assertThat(issue(clientId, CardType.VIRTUAL, Currency.USD).accountId()).isEqualTo(account);
        assertThat(issue(clientId, CardType.STUDENT, Currency.USD).accountId()).isNotEqualTo(account);
    }

    @Test
    void aReissuedCardGetsItsMoneyBackAndAnotherTypeDoesNot() {
        UUID clientId = createUser();
        CardResponseDto payroll = issue(clientId, CardType.PAYROLL, Currency.UAH);
        cardService.close(clientId, payroll.id());

        assertThat(issue(clientId, CardType.STUDENT, Currency.UAH).accountId()).isNotEqualTo(payroll.accountId());
        assertThat(issue(clientId, CardType.PAYROLL, Currency.UAH).accountId()).isEqualTo(payroll.accountId());
    }

    @Test
    void parallelRequestsForOneCardGiveOneCardAndOneAccount() throws Exception {
        UUID clientId = createUser();

        List<Boolean> issued = runConcurrently(5, _ -> () -> {
            try {
                issue(clientId, CardType.UNIVERSAL, Currency.UAH);
                return true;
            } catch (CardAlreadyExistsException e) {
                return false;
            }
        });

        assertThat(issued).containsOnlyOnce(true);
        assertThat(accountService.getAccounts(clientId)).hasSize(1);
    }

    private CardResponseDto issue(UUID ownerId, CardType type, Currency currency) {
        return cardService.issue(ownerId, new IssueCardRequestDto(type, currency));
    }
}
