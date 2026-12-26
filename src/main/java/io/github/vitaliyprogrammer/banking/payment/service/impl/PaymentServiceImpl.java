package io.github.vitaliyprogrammer.banking.payment.service.impl;

import io.github.vitaliyprogrammer.banking.account.dto.request.PostingRequestDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountReferenceDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.entity.status.EntryDirection;
import io.github.vitaliyprogrammer.banking.account.entity.status.TransactionType;
import io.github.vitaliyprogrammer.banking.account.exception.AccountNotFoundException;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.account.service.LedgerService;
import io.github.vitaliyprogrammer.banking.business.dto.response.IncomeTaxDto;
import io.github.vitaliyprogrammer.banking.business.service.BusinessService;
import io.github.vitaliyprogrammer.banking.card.dto.response.CardReferenceDto;
import io.github.vitaliyprogrammer.banking.card.exception.CardNotUsableException;
import io.github.vitaliyprogrammer.banking.card.service.CardService;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import io.github.vitaliyprogrammer.banking.exchange.dto.response.ExchangeQuoteResponseDto;
import io.github.vitaliyprogrammer.banking.exchange.exception.ExchangeQuoteAlreadyUsedException;
import io.github.vitaliyprogrammer.banking.exchange.exception.ExchangeQuoteExpiredException;
import io.github.vitaliyprogrammer.banking.exchange.service.ExchangeQuoteService;
import io.github.vitaliyprogrammer.banking.identity.service.UserService;
import io.github.vitaliyprogrammer.banking.outbox.event.OutboxEventType;
import io.github.vitaliyprogrammer.banking.outbox.service.OutboxService;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillBatchRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillPaymentRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.CardTransferRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.ExchangeRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.FeeRequest;
import io.github.vitaliyprogrammer.banking.payment.dto.request.SavingsTransferRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.TopUpRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.TransferRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.FeeQuoteResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidCompanyDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidHomeDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaymentResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.ProviderResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.SpendingResponseDto;
import io.github.vitaliyprogrammer.banking.payment.entity.Payment;
import io.github.vitaliyprogrammer.banking.payment.entity.Provider;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;
import io.github.vitaliyprogrammer.banking.payment.event.PaymentMessage;
import io.github.vitaliyprogrammer.banking.payment.exception.CurrencyMismatchException;
import io.github.vitaliyprogrammer.banking.payment.exception.IdempotencyKeyReusedException;
import io.github.vitaliyprogrammer.banking.payment.exception.PaymentNotFoundException;
import io.github.vitaliyprogrammer.banking.payment.exception.ProviderNotFoundException;
import io.github.vitaliyprogrammer.banking.payment.exception.RecipientNotFoundException;
import io.github.vitaliyprogrammer.banking.payment.exception.SameAccountTransferException;
import io.github.vitaliyprogrammer.banking.payment.exception.ServiceNameRequiredException;
import io.github.vitaliyprogrammer.banking.payment.repository.PaymentRepository;
import io.github.vitaliyprogrammer.banking.payment.repository.ProviderRepository;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import io.github.vitaliyprogrammer.banking.payment.service.impl.fee.FeeCalculator;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;

    private final ProviderRepository providerRepository;

    private final UserService userService;

    private final AccountService accountService;

    private final CardService cardService;

    private final ExchangeQuoteService exchangeQuoteService;

    private final LedgerService ledgerService;

    private final BusinessService businessService;

    private final FeeCalculator feeCalculator;

    private final OutboxService outboxService;

    private final PaymentMetrics paymentMetrics;

    private final TransactionTemplate transactionTemplate;

    private final Clock clock;

    @Override
    public PaymentResponseDto topUp(UUID userId, String idempotencyKey, TopUpRequestDto request) {

        String requestHash = hash(PaymentType.TOP_UP, request.accountId(), request.amount());

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createTopUp(userId, idempotencyKey, requestHash, request));
    }

    @Override
    public PaymentResponseDto transfer(UUID userId, String idempotencyKey, TransferRequestDto request) {

        userService.requireConfirmedEmail(userId);

        String recipientNumber = normalizeAccountNumber(request.toAccountNumber());
        String requestHash = hash(PaymentType.TRANSFER, request.fromAccountId(), recipientNumber,
                request.amount(), request.description());

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createTransfer(userId, idempotencyKey, requestHash, recipientNumber, request));
    }

    @Override
    public PaymentResponseDto cardTransfer(UUID userId, String idempotencyKey, CardTransferRequestDto request) {

        userService.requireConfirmedEmail(userId);

        String recipientCardNumber = normalizeCardNumber(request.toCardNumber());
        String requestHash = hash(PaymentType.CARD_TRANSFER, request.fromCardId(), recipientCardNumber,
                request.amount(), request.description());

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createCardTransfer(userId, idempotencyKey, requestHash, recipientCardNumber, request));
    }

    @Override
    @Transactional(readOnly = true)
    public FeeQuoteResponseDto quoteTransferFee(UUID userId, UUID fromAccountId, BigDecimal amount) {

        AccountReferenceDto from = accountService.getOwnedAccountReference(userId, fromAccountId);

        return FeeQuoteResponseDto.of(from.currency(), amount, transferFee(from, amount));
    }

    @Override
    @Transactional(readOnly = true)
    public FeeQuoteResponseDto quoteCardTransferFee(UUID userId, UUID fromCardId, BigDecimal amount) {

        CardReferenceDto fromCard = usableOwnCard(userId, fromCardId);
        AccountReferenceDto from = accountService.getOwnedAccountReference(userId, fromCard.accountId());

        return FeeQuoteResponseDto.of(from.currency(), amount, cardTransferFee(fromCard, from, amount));
    }

    @Override
    @Transactional(readOnly = true)
    public FeeQuoteResponseDto quoteBillFee(UUID providerId, BigDecimal amount) {

        Provider provider = payableProvider(providerId);

        return FeeQuoteResponseDto.of(provider.getCurrency(), amount, billFee(provider, amount));
    }

    @Override
    public PaymentResponseDto payBill(UUID userId, String idempotencyKey, BillPaymentRequestDto request) {

        userService.requireConfirmedEmail(userId);

        String accountNumber = request.accountNumber().strip();
        String requestHash = hash(PaymentType.BILL_PAYMENT, request.providerId(), accountNumber,
                request.fromCardId(), request.amount());

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createBillPayment(userId, idempotencyKey, requestHash, BillOrder.of(request, accountNumber)));
    }

    /**
     * The same three cases as {@link #executeOnce}, for a list. Every bill gets its own key, made from the key of the
     * request and the bill's place in it. The first place always exists and every row carries the hash of the whole
     * request, so a key used again for a different list is noticed however the lists differ.
     */
    @Override
    public List<PaymentResponseDto> payBills(UUID userId, String idempotencyKey, BillBatchRequestDto request) {

        userService.requireConfirmedEmail(userId);

        List<Object> parts = new ArrayList<>(List.of("BATCH", request.fromCardId(),
                request.payerName(), request.payerAddress()));
        request.bills().forEach(bill -> {
            parts.addAll(List.of(bill.providerId(), bill.accountNumber(), bill.amount()));
            Stream.of(bill.serviceName(), bill.companyName()).filter(Objects::nonNull).forEach(parts::add);
        });
        String requestHash = hash(parts.toArray());

        Optional<List<PaymentResponseDto>> existing = replayBatch(userId, idempotencyKey, requestHash, request);
        if (existing.isPresent()) {
            return existing.get();
        }

        UUID batchId = UUID.randomUUID();
        try {
            List<Payment> payments = Objects.requireNonNull(transactionTemplate.execute(_ ->
                    IntStream.range(0, request.bills().size())
                            .mapToObj(place -> createBillPayment(userId, billKey(idempotencyKey, place), requestHash,
                                    BillOrder.of(batchId, request, request.bills().get(place))))
                            .toList()));
            return payments.stream().map(PaymentResponseDto::from).toList();
        } catch (DataIntegrityViolationException e) {
            return replayBatch(userId, idempotencyKey, requestHash, request).orElseThrow(() -> e);
        }
    }

    @Override
    public PaymentResponseDto exchange(UUID userId, String idempotencyKey, ExchangeRequestDto request) {

        String requestHash = hash(PaymentType.EXCHANGE, request.quoteId());

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createExchange(userId, idempotencyKey, requestHash, request.quoteId()));
    }

    @Override
    public PaymentResponseDto depositToSavings(UUID userId, String idempotencyKey, UUID savingsId,
                                               SavingsTransferRequestDto request) {

        String requestHash = hash(PaymentType.SAVINGS_DEPOSIT, savingsId, request.accountId(), request.amount());

        return executeOnce(userId, idempotencyKey, requestHash, () -> createOwnTransfer(
                userId, idempotencyKey, requestHash, PaymentType.SAVINGS_DEPOSIT,
                accountService.getOwnedAccountReference(userId, request.accountId()),
                accountService.getOwnedSavingsReference(userId, savingsId),
                request.amount(), "Поповнення банки накопичення"));
    }

    @Override
    public PaymentResponseDto withdrawFromSavings(UUID userId, String idempotencyKey, UUID savingsId,
                                                  SavingsTransferRequestDto request) {

        String requestHash = hash(PaymentType.SAVINGS_WITHDRAWAL, savingsId, request.accountId(), request.amount());

        return executeOnce(userId, idempotencyKey, requestHash, () -> createOwnTransfer(
                userId, idempotencyKey, requestHash, PaymentType.SAVINGS_WITHDRAWAL,
                accountService.getOwnedSavingsReference(userId, savingsId),
                accountService.getOwnedAccountReference(userId, request.accountId()),
                request.amount(), "Зняття з банки накопичення"));
    }

    @Override
    public PaymentResponseDto payTax(UUID userId, String idempotencyKey, UUID fromAccountId, BigDecimal amount,
                                     String description) {

        String requestHash = hash(PaymentType.TAX_PAYMENT, fromAccountId, amount);

        return executeOnce(userId, idempotencyKey, requestHash,
                () -> createTaxPayment(userId, idempotencyKey, requestHash, fromAccountId, amount, description));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProviderResponseDto> getProviders() {

        return providerRepository.findAllByActiveTrueOrderByCategoryAscNameAsc().stream()
                .map(ProviderResponseDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaidCompanyDto> getPaidCompanies(UUID userId) {

        return paymentRepository.findPaidCompanies(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public PaidHomeDto getLastPaidHome(UUID userId) {

        return paymentRepository.findLastPaidHome(userId)
                .map(PaidHomeDto::from)
                .orElse(PaidHomeDto.NONE);
    }

    @Override
    @Transactional(readOnly = true)
    public ProviderResponseDto getProvider(UUID providerId) {

        return providerRepository.findById(providerId)
                .map(ProviderResponseDto::from)
                .orElseThrow(ProviderNotFoundException::new);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponseDto getPayment(UUID userId, UUID paymentId) {

        return paymentRepository.findByIdAndInitiatorId(paymentId, userId)
                .map(PaymentResponseDto::from)
                .orElseThrow(PaymentNotFoundException::new);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getBatch(UUID userId, UUID batchId) {

        return paymentRepository.findAllByBatchIdAndInitiatorIdOrderByCreatedAtAscIdAsc(batchId, userId).stream()
                .map(PaymentResponseDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<List<PaymentResponseDto>> getReceiptGroups(UUID userId, Set<PaymentType> types,
                                                                      UUID cardId, int page, int size) {

        // A blocked or closed card keeps its history; someone else's card is 404.
        UUID cardAccountId = cardId == null ? null : cardService.getOwnedCardReference(userId, cardId).accountId();
        Page<UUID> groups = paymentRepository.findReceiptGroups(userId, types, cardId, cardAccountId,
                PageRequest.of(page, size));
        Map<UUID, List<PaymentResponseDto>> payments = paymentRepository
                .findCompletedOfGroups(userId, groups.getContent()).stream()
                .map(PaymentResponseDto::from)
                .collect(Collectors.groupingBy(payment ->
                        payment.batchId() != null ? payment.batchId() : payment.id()));

        return PageResponseDto.from(groups, payments::get);
    }

    @Override
    @Transactional(readOnly = true)
    public SpendingResponseDto getSpending(UUID userId, LocalDate from, LocalDate to) {

        SpendingReport.checkPeriod(from, to);

        return SpendingReport.build(from, to, Currency.UAH,
                paymentRepository.sumSpending(userId, SpendingReport.startOf(from), SpendingReport.endOf(to)));
    }

    @Override
    @Transactional(readOnly = true)
    public SpendingResponseDto getCardSpending(UUID userId, UUID cardId, LocalDate from, LocalDate to) {

        SpendingReport.checkPeriod(from, to);

        // A blocked or closed card may still be looked at: its past payments have not gone anywhere.
        CardReferenceDto card = cardService.getOwnedCardReference(userId, cardId);
        Currency currency = accountService.getAccountReference(card.accountId()).currency();

        return SpendingReport.build(from, to, currency, paymentRepository.sumCardSpending(
                userId, cardId, SpendingReport.startOf(from), SpendingReport.endOf(to)));
    }

    /**
     * Idempotency in three cases:
     * 1. The key was used before → return that payment (or 422 if the request differs). No money moves.
     * 2. The key is new → run the operation in a fresh transaction. Its first write is the payment row,
     *    so a parallel request with the same key blocks on the unique index right there, before any money moves.
     * 3. That parallel request lost the race → its transaction is rolled back entirely; outside of it,
     *    read the winner's payment and return it, exactly as in case 1.
     * A programmatic transaction is needed because case 3 must read the winner after the rollback, outside of it.
     */
    private PaymentResponseDto executeOnce(UUID userId,
                                           String idempotencyKey,
                                           String requestHash,
                                           Supplier<Payment> operation) {

        Optional<Payment> existing = paymentRepository.findByInitiatorIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return replay(existing.get(), requestHash);
        }

        try {
            Payment payment = Objects.requireNonNull(transactionTemplate.execute(status -> {
                Payment created = operation.get();
                // Same transaction as the money: the event exists if and only if the payment committed.
                // A bill payment is still PROCESSING here; its event comes when the provider answers.
                if (created.isFinished()) {
                    outboxService.record(OutboxEventType.PAYMENT_COMPLETED, created.getId(), PaymentMessage.from(created));
                    paymentMetrics.paymentCompleted(created.getType());
                }
                return created;
            }));
            return PaymentResponseDto.from(payment);
        } catch (DataIntegrityViolationException e) {
            Payment winner = paymentRepository.findByInitiatorIdAndIdempotencyKey(userId, idempotencyKey)
                    .orElseThrow(() -> e);
            return replay(winner, requestHash);
        }
    }

    private static PaymentResponseDto replay(Payment payment, String requestHash) {

        if (!payment.getRequestHash().equals(requestHash)) {
            throw new IdempotencyKeyReusedException();
        }

        return PaymentResponseDto.from(payment);
    }

    /** Empty if the first bill of the request was never created: then none of them was. */
    private Optional<List<PaymentResponseDto>> replayBatch(UUID userId, String idempotencyKey, String requestHash,
                                                           BillBatchRequestDto request) {

        Optional<Payment> first = paymentRepository.findByInitiatorIdAndIdempotencyKey(userId, billKey(idempotencyKey, 0));
        if (first.isEmpty()) {
            return Optional.empty();
        }

        // Checks the hash: from here on the request is the same one, so every place in it has its payment.
        replay(first.get(), requestHash);

        return Optional.of(IntStream.range(0, request.bills().size())
                .mapToObj(place -> paymentRepository
                        .findByInitiatorIdAndIdempotencyKey(userId, billKey(idempotencyKey, place))
                        .map(PaymentResponseDto::from)
                        .orElseThrow(PaymentNotFoundException::new))
                .toList());
    }

    /** A hash, because the client's key may already take all 64 characters of the column. */
    private static String billKey(String idempotencyKey, int place) {

        return UUID.nameUUIDFromBytes((idempotencyKey + "|" + place).getBytes(StandardCharsets.UTF_8)).toString();
    }

    private Payment createTopUp(UUID userId, String idempotencyKey, String requestHash, TopUpRequestDto request) {

        AccountReferenceDto account = accountService.getOwnedAccountReference(userId, request.accountId());
        BigDecimal fee = feeCalculator.calculate(PaymentType.TOP_UP,
                FeeRequest.withoutCard(request.amount(), account.currency()));

        Payment payment = paymentRepository.saveAndFlush(Payment.pending(
                userId, idempotencyKey, requestHash, PaymentType.TOP_UP,
                null, account.id(), account.currency(), request.amount(), fee, "Поповнення рахунку", clock.instant()));

        // Money from outside the bank: on a sole proprietor's account that is income, so its tax goes aside at once.
        Optional<IncomeTaxDto> incomeTax = businessService.taxOnIncome(account, null, request.amount());
        List<PostingRequestDto.Line> lines = new ArrayList<>();
        lines.add(new PostingRequestDto.Line(ledgerService.getBankAccountId(AccountType.SETTLEMENT, account.currency()),
                EntryDirection.DEBIT, request.amount()));
        lines.addAll(recipientLines(account, request.amount(), incomeTax));

        UUID ledgerTransactionId = ledgerService.post(
                new PostingRequestDto(TransactionType.DEPOSIT, "Поповнення рахунку", lines));
        incomeTax.ifPresent(tax -> businessService.recordIncome(tax, payment.getId(), request.amount()));

        payment.complete(ledgerTransactionId, clock.instant());

        return payment;
    }

    private Payment createTransfer(UUID userId,
                                   String idempotencyKey,
                                   String requestHash,
                                   String recipientNumber,
                                   TransferRequestDto request) {

        AccountReferenceDto from = accountService.getOwnedAccountReference(userId, request.fromAccountId());
        AccountReferenceDto to = accountService.findClientAccountByNumber(recipientNumber)
                .orElseThrow(RecipientNotFoundException::new);

        requireTransferable(from, to);

        BigDecimal fee = transferFee(from, request.amount());
        String description = request.description() != null ? request.description() : "Переказ на рахунок " + to.number();

        Payment payment = paymentRepository.saveAndFlush(Payment.pending(
                userId, idempotencyKey, requestHash, PaymentType.TRANSFER,
                from.id(), to.id(), from.currency(), request.amount(), fee, description, clock.instant()));

        return moveMoney(payment, from, to);
    }

    /** Same money movement as a transfer; the difference is how both sides are found and what the fee depends on. */
    private Payment createCardTransfer(UUID userId,
                                       String idempotencyKey,
                                       String requestHash,
                                       String recipientCardNumber,
                                       CardTransferRequestDto request) {

        CardReferenceDto fromCard = usableOwnCard(userId, request.fromCardId());
        CardReferenceDto toCard = cardService.findCardByNumber(recipientCardNumber)
                .orElseThrow(RecipientNotFoundException::new);
        if (!toCard.usable()) {
            throw CardNotUsableException.recipientCard();
        }

        AccountReferenceDto from = accountService.getOwnedAccountReference(userId, fromCard.accountId());
        AccountReferenceDto to = accountService.getAccountReference(toCard.accountId());

        requireTransferable(from, to);

        BigDecimal fee = cardTransferFee(fromCard, from, request.amount());
        String description = request.description() != null
                ? request.description()
                : "Переказ на картку *" + toCard.lastFour();

        Payment payment = Payment.pending(
                userId, idempotencyKey, requestHash, PaymentType.CARD_TRANSFER,
                from.id(), to.id(), from.currency(), request.amount(), fee, description, clock.instant());
        payment.attachCards(fromCard.id(), toCard.id());

        return moveMoney(paymentRepository.saveAndFlush(payment), from, to);
    }

    /**
     * Only the hold happens here, in the request's transaction: the money leaves the client's balance at once
     * (it cannot be spent twice), but nothing has left the bank yet. The provider is called later by
     * {@link BillPaymentProcessor}, outside of any database transaction.
     */
    private Payment createBillPayment(UUID userId, String idempotencyKey, String requestHash, BillOrder order) {

        Provider provider = payableProvider(order.providerId());
        CardReferenceDto card = usableOwnCard(userId, order.fromCardId());
        AccountReferenceDto from = accountService.getOwnedAccountReference(userId, card.accountId());

        if (from.currency() != provider.getCurrency()) {
            throw new CurrencyMismatchException();
        }

        boolean namedByClient = provider.isNamedByClient();
        boolean unlistedService = provider.getCategory() == ProviderCategory.OTHER;
        if (namedByClient && isBlank(order.companyName()) || unlistedService && isBlank(order.serviceName())) {
            throw new ServiceNameRequiredException();
        }

        BigDecimal fee = billFee(provider, order.amount());
        String company = namedByClient ? order.companyName().strip() : provider.getName();
        String description = company + ", " + order.accountNumber();

        Payment payment = Payment.pendingBill(
                userId, idempotencyKey, requestHash, from.id(), from.currency(), order.amount(), fee,
                provider.getId(), order.accountNumber(), description, clock.instant());
        payment.attachCards(card.id(), null);
        if (order.batchId() != null) {
            payment.joinBatch(order.batchId(), order.payerName(), order.payerAddress());
            payment.rememberHome(order.city(), order.street(), order.apartment());
        }
        if (namedByClient) {
            payment.nameService(unlistedService ? order.serviceName().strip() : null, company);
        }
        paymentRepository.saveAndFlush(payment);

        UUID holdTransactionId = ledgerService.post(PostingRequestDto.transfer(
                TransactionType.HOLD, description,
                from.id(),
                ledgerService.getBankAccountId(AccountType.HOLD, from.currency()),
                order.amount().add(fee)));

        payment.startProcessing(holdTransactionId, clock.instant());

        return payment;
    }

    /**
     * The quote row stays locked until this transaction ends. A second request with the same quote but another
     * idempotency key waits on that lock, then sees the payment and gets 409. The unique index on
     * payments.quote_id is only the last line of defence. The checks order matters: "used" before "expired",
     * so a client who already exchanged is told exactly that.
     */
    private Payment createExchange(UUID userId, String idempotencyKey, String requestHash, UUID quoteId) {

        ExchangeQuoteResponseDto quote = exchangeQuoteService.lockForUse(userId, quoteId);

        if (paymentRepository.existsByQuoteId(quote.id())) {
            throw new ExchangeQuoteAlreadyUsedException();
        }

        if (!clock.instant().isBefore(quote.expiresAt())) {
            throw new ExchangeQuoteExpiredException();
        }

        BigDecimal fee = feeCalculator.calculate(PaymentType.EXCHANGE,
                FeeRequest.withoutCard(quote.sellAmount(), quote.fromCurrency()));
        String description = "Обмін " + quote.fromCurrency() + " на " + quote.toCurrency();

        Payment payment = paymentRepository.saveAndFlush(Payment.pendingExchange(
                userId, idempotencyKey, requestHash, quote.fromAccountId(), quote.toAccountId(),
                quote.fromCurrency(), quote.sellAmount(), fee, quote.id(), quote.buyAmount(), quote.rate(),
                description, clock.instant()));

        // Four lines, balanced per currency: the client's money goes to the bank's FX position in one currency,
        // and comes out of the FX position in the other.
        UUID ledgerTransactionId = ledgerService.post(new PostingRequestDto(TransactionType.EXCHANGE, description,
                List.of(
                        new PostingRequestDto.Line(quote.fromAccountId(), EntryDirection.DEBIT, quote.sellAmount()),
                        new PostingRequestDto.Line(fxPosition(quote.fromCurrency()), EntryDirection.CREDIT,
                                quote.sellAmount()),
                        new PostingRequestDto.Line(fxPosition(quote.toCurrency()), EntryDirection.DEBIT,
                                quote.buyAmount()),
                        new PostingRequestDto.Line(quote.toAccountId(), EntryDirection.CREDIT, quote.buyAmount()))));

        payment.complete(ledgerTransactionId, clock.instant());

        return payment;
    }

    private UUID fxPosition(Currency currency) {

        return ledgerService.getBankAccountId(AccountType.FX_POSITION, currency);
    }

    /** Between two accounts of the same client: both were already checked to belong to the user. */
    private Payment createOwnTransfer(UUID userId,
                                      String idempotencyKey,
                                      String requestHash,
                                      PaymentType type,
                                      AccountReferenceDto from,
                                      AccountReferenceDto to,
                                      BigDecimal amount,
                                      String description) {

        requireTransferable(from, to);

        BigDecimal fee = feeCalculator.calculate(type, FeeRequest.withoutCard(amount, from.currency()));

        Payment payment = paymentRepository.saveAndFlush(Payment.pending(
                userId, idempotencyKey, requestHash, type,
                from.id(), to.id(), from.currency(), amount, fee, description, clock.instant()));

        return moveMoney(payment, from, to);
    }

    /** The money leaves the bank: the account is debited and the settlement account (the outside world) credited. */
    private Payment createTaxPayment(UUID userId,
                                     String idempotencyKey,
                                     String requestHash,
                                     UUID fromAccountId,
                                     BigDecimal amount,
                                     String description) {

        AccountReferenceDto from = accountService.getAccountReference(fromAccountId);
        if (!from.ownerId().equals(userId)
                || (from.type() != AccountType.TAX_RESERVE && from.type() != AccountType.BUSINESS)) {
            throw new AccountNotFoundException();
        }

        BigDecimal fee = feeCalculator.calculate(PaymentType.TAX_PAYMENT, FeeRequest.withoutCard(amount, from.currency()));
        Payment payment = paymentRepository.saveAndFlush(Payment.pending(
                userId, idempotencyKey, requestHash, PaymentType.TAX_PAYMENT,
                from.id(), null, from.currency(), amount, fee, description, clock.instant()));

        UUID ledgerTransactionId = ledgerService.post(PostingRequestDto.transfer(
                TransactionType.TRANSFER, description,
                from.id(),
                ledgerService.getBankAccountId(AccountType.SETTLEMENT, from.currency()),
                amount));

        payment.complete(ledgerTransactionId, clock.instant());
        return payment;
    }

    private CardReferenceDto usableOwnCard(UUID userId, UUID cardId) {

        CardReferenceDto card = cardService.getOwnedCardReference(userId, cardId);

        if (!card.usable()) {
            throw CardNotUsableException.ownCard();
        }

        return card;
    }

    /** One place for each tariff call, shared by the payment and its quote: they cannot drift apart. */
    private BigDecimal transferFee(AccountReferenceDto from, BigDecimal amount) {

        return feeCalculator.calculate(PaymentType.TRANSFER, FeeRequest.withoutCard(amount, from.currency()));
    }

    private BigDecimal cardTransferFee(CardReferenceDto fromCard, AccountReferenceDto from, BigDecimal amount) {

        return feeCalculator.calculate(PaymentType.CARD_TRANSFER,
                FeeRequest.fromCard(amount, from.currency(), fromCard.type()));
    }

    /** The currency is the provider's: a bill is only ever paid from an account in that same currency. */
    private BigDecimal billFee(Provider provider, BigDecimal amount) {

        return feeCalculator.calculate(PaymentType.BILL_PAYMENT,
                FeeRequest.forBill(amount, provider.getCurrency(), provider.getCategory()));
    }

    private static boolean isBlank(String text) {

        return text == null || text.isBlank();
    }

    private Provider payableProvider(UUID providerId) {

        return providerRepository.findById(providerId)
                .filter(Provider::isActive)
                .orElseThrow(ProviderNotFoundException::new);
    }

    private static void requireTransferable(AccountReferenceDto from, AccountReferenceDto to) {

        if (from.id().equals(to.id())) {
            throw new SameAccountTransferException();
        }

        if (from.currency() != to.currency()) {
            throw new CurrencyMismatchException();
        }
    }

    /**
     * The payer pays amount + fee, the recipient gets the amount, the bank's fee account gets the fee:
     * three lines of one balanced ledger transaction, so they succeed or fail together.
     */
    private Payment moveMoney(Payment payment, AccountReferenceDto from, AccountReferenceDto to) {

        BigDecimal amount = payment.getAmount();
        BigDecimal fee = payment.getFee();

        Optional<IncomeTaxDto> incomeTax = businessService.taxOnIncome(to, payment.getInitiatorId(), amount);
        List<PostingRequestDto.Line> lines = new ArrayList<>();
        lines.add(new PostingRequestDto.Line(from.id(), EntryDirection.DEBIT, amount.add(fee)));
        lines.addAll(recipientLines(to, amount, incomeTax));

        if (fee.signum() > 0) {
            UUID feeAccountId = ledgerService.getBankAccountId(AccountType.FEE_INCOME, from.currency());
            lines.add(new PostingRequestDto.Line(feeAccountId, EntryDirection.CREDIT, fee));
        }

        // Card-to-card is a card payment, so it may be paid with the card's credit limit; other transfers may not.
        TransactionType type = payment.getType() == PaymentType.CARD_TRANSFER
                ? TransactionType.CARD_TRANSFER
                : TransactionType.TRANSFER;
        UUID ledgerTransactionId = ledgerService.post(
                new PostingRequestDto(type, payment.getDescription(), lines));
        incomeTax.ifPresent(tax -> businessService.recordIncome(tax, payment.getId(), amount));

        payment.complete(ledgerTransactionId, clock.instant());

        return payment;
    }

    /**
     * The recipient's side of a posting. For a sole proprietor's income it is two lines: the income less its tax to
     * the business account, and the tax to the tax jar. One balanced posting, so the tax can never be spent first.
     */
    private static List<PostingRequestDto.Line> recipientLines(AccountReferenceDto to, BigDecimal amount,
                                                               Optional<IncomeTaxDto> incomeTax) {

        BigDecimal tax = incomeTax.map(IncomeTaxDto::tax).orElse(BigDecimal.ZERO);
        if (tax.signum() == 0) {
            return List.of(new PostingRequestDto.Line(to.id(), EntryDirection.CREDIT, amount));
        }
        return List.of(
                new PostingRequestDto.Line(to.id(), EntryDirection.CREDIT, amount.subtract(tax)),
                new PostingRequestDto.Line(incomeTax.get().taxReserveAccountId(), EntryDirection.CREDIT, tax));
    }

    /** "UA04 3009 9977..." copied from an app and "ua043009..." must find the same account. */
    private static String normalizeAccountNumber(String number) {

        return number.replace(" ", "").toUpperCase(Locale.ROOT);
    }

    /** "4999 9912 3456 7890" and "4999-9912-3456-7890" are the same card. */
    private static String normalizeCardNumber(String number) {

        return number.replaceAll("[\\s-]", "");
    }

    /**
     * Fingerprint of the request, stored with the payment. 10 and 10.00 are the same amount,
     * so amounts are normalized before hashing.
     */
    private static String hash(Object... parts) {

        StringBuilder canonical = new StringBuilder();

        for (Object part : parts) {
            Object value = part instanceof BigDecimal decimal ? decimal.stripTrailingZeros().toPlainString() : part;
            canonical.append(value).append('|');
        }

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(canonical.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    /** One bill to pay, whichever form it came from. The batch and the payer are only for bills paid together. */
    private record BillOrder(
            UUID providerId,
            String accountNumber,
            UUID fromCardId,
            BigDecimal amount,
            UUID batchId,
            String payerName,
            String payerAddress,
            String city,
            String street,
            String apartment,
            String serviceName,
            String companyName
    ) {

        static BillOrder of(BillPaymentRequestDto request, String accountNumber) {
            return new BillOrder(request.providerId(), accountNumber, request.fromCardId(), request.amount(),
                    null, null, null, null, null, null, null, null);
        }

        static BillOrder of(UUID batchId, BillBatchRequestDto request, BillBatchRequestDto.Bill bill) {
            return new BillOrder(bill.providerId(), bill.accountNumber(), request.fromCardId(), bill.amount(),
                    batchId, request.payerName(), request.payerAddress(),
                    request.city().strip(), request.address().strip(),
                    isBlank(request.apartment()) ? null : request.apartment().strip(),
                    bill.serviceName(), bill.companyName());
        }
    }
}
