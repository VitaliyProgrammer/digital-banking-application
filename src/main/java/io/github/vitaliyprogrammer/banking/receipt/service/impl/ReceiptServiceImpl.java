package io.github.vitaliyprogrammer.banking.receipt.service.impl;

import io.github.vitaliyprogrammer.banking.account.dto.response.AccountReferenceDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.card.dto.response.CardReferenceDto;
import io.github.vitaliyprogrammer.banking.card.service.CardService;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import io.github.vitaliyprogrammer.banking.common.mail.BankMail;
import io.github.vitaliyprogrammer.banking.identity.dto.response.UserResponseDto;
import io.github.vitaliyprogrammer.banking.identity.service.UserService;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaymentResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.ProviderResponseDto;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentStatus;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import io.github.vitaliyprogrammer.banking.receipt.dto.request.ReceiptKind;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptDocumentDto.Row;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptDocumentDto;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptFileDto;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptSummaryDto;
import io.github.vitaliyprogrammer.banking.receipt.exception.ReceiptEmailFailedException;
import io.github.vitaliyprogrammer.banking.receipt.exception.ReceiptNotAvailableException;
import io.github.vitaliyprogrammer.banking.receipt.repository.ReceiptRepository;
import io.github.vitaliyprogrammer.banking.receipt.service.ReceiptService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.Clock;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Turns a payment into the text of its receipt: Ukrainian labels, "1 250,40 ₴" amounts, Kyiv time.
 * Layout and drawing are the job of {@link ReceiptPdfRenderer}; this class decides what is printed.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReceiptServiceImpl implements ReceiptService {

    /** Times are stored in UTC; a client in Ukraine expects to see the time on their own clock. */
    private static final ZoneId KYIV = ZoneId.of("Europe/Kyiv");

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd.MM.yyyy, HH:mm");

    /** A real minus sign, not a hyphen: "−505,00 ₴". */
    private static final String MINUS = "−";

    private static final String KYIV_TIME = "за Києвом";

    private final ReceiptRepository receiptRepository;

    private final PaymentService paymentService;

    private final AccountService accountService;

    private final CardService cardService;

    private final UserService userService;

    private final ReceiptPdfRenderer receiptPdfRenderer;

    private final BankMail bankMail;

    private final TransactionTemplate transactionTemplate;

    private final Clock clock;

    @Override
    public ReceiptFileDto getReceipt(UUID userId, UUID paymentId) {

        PaymentResponseDto payment = paymentService.getPayment(userId, paymentId);

        if (payment.status() != PaymentStatus.COMPLETED) {
            throw new ReceiptNotAvailableException();
        }

        ReceiptDocumentDto document = payment.batchId() != null
                ? billBatch(paymentService.getBatch(userId, payment.batchId()))
                : describe(userService.getById(userId), payment, issueNumber(payment));

        return new ReceiptFileDto(document.receiptNumber() + ".pdf", receiptPdfRenderer.render(document));
    }

    @Override
    public PageResponseDto<ReceiptSummaryDto> getReceipts(UUID userId, ReceiptKind kind, UUID cardId, int page,
                                                          int size) {

        Set<PaymentType> types = kind == null ? EnumSet.allOf(PaymentType.class) : kind.getPaymentTypes();
        PageResponseDto<List<PaymentResponseDto>> groups = paymentService.getReceiptGroups(userId, types, cardId,
                page, size);

        // One question about each provider of the page, however many bills went to it.
        Map<UUID, ProviderCategory> categories = new HashMap<>();
        groups.content().stream().flatMap(List::stream).map(PaymentResponseDto::providerId).filter(Objects::nonNull)
                .forEach(id -> categories.computeIfAbsent(id, it -> paymentService.getProvider(it).category()));

        return new PageResponseDto<>(groups.content().stream().map(group -> summary(group, categories)).toList(),
                groups.page(), groups.size(), groups.totalElements(), groups.totalPages());
    }

    private static ReceiptSummaryDto summary(List<PaymentResponseDto> group, Map<UUID, ProviderCategory> categories) {

        PaymentResponseDto first = group.getFirst();
        BigDecimal amount = switch (first.type()) {
            case TRANSFER, CARD_TRANSFER, BILL_PAYMENT, TAX_PAYMENT -> sum(group, bill -> bill.amount().add(bill.fee()));
            case TOP_UP, EXCHANGE, SAVINGS_DEPOSIT, SAVINGS_WITHDRAWAL -> sum(group, PaymentResponseDto::amount);
        };

        return new ReceiptSummaryDto(first.id(), first.type(), first.currency(), amount, first.description(),
                group.stream().map(PaymentResponseDto::providerId).filter(Objects::nonNull).map(categories::get).toList(),
                group.stream().map(PaymentResponseDto::completedAt).max(Comparator.naturalOrder()).orElseThrow());
    }

    /** Sent synchronously: the client sees at once whether it worked. No transaction is open while sending. */
    @Override
    public void emailReceipt(UUID userId, UUID paymentId) {

        ReceiptFileDto receipt = getReceipt(userId, paymentId);
        String receiptNumber = receipt.fileName().replace(".pdf", "");
        String email = userService.getById(userId).email();

        try {
            bankMail.sendWithPdf(email, "Квитанція " + receiptNumber,
                    "Добрий день!\n\nУ вкладенні квитанція " + receiptNumber
                            + " про вашу операцію в Taborovets Universal Bank.\n\nЦей лист надіслано автоматично, відповідати на нього не потрібно.",
                    receipt.fileName(), receipt.content());
        } catch (MailException e) {
            log.warn("Receipt {} was not sent: {}", receiptNumber, e.getMessage());
            throw new ReceiptEmailFailedException();
        }
    }

    /** The year in the number is the year of the operation (in Kyiv), not of the download. */
    private String issueNumber(PaymentResponseDto payment) {

        int year = payment.completedAt().atZone(KYIV).getYear();

        return Objects.requireNonNull(transactionTemplate.execute(_ -> {
            receiptRepository.insertIfAbsent(payment.id(), year, clock.instant());
            return receiptRepository.findById(payment.id()).orElseThrow().getNumber();
        }));
    }

    private ReceiptDocumentDto describe(UserResponseDto payer, PaymentResponseDto payment, String receiptNumber) {

        return switch (payment.type()) {
            case TOP_UP -> topUp(payer, payment, receiptNumber);
            case TRANSFER -> transfer(payer, payment, receiptNumber);
            case CARD_TRANSFER -> cardTransfer(payer, payment, receiptNumber);
            case BILL_PAYMENT -> billPayment(payment, receiptNumber);
            case EXCHANGE -> exchange(payment, receiptNumber);
            case SAVINGS_DEPOSIT, SAVINGS_WITHDRAWAL -> ownTransfer(payment, receiptNumber);
            case TAX_PAYMENT -> taxPayment(payer, payment, receiptNumber);
        };
    }

    /** Money moved between two accounts of the same client: no recipient, no sign on the amount. */
    private ReceiptDocumentDto ownTransfer(PaymentResponseDto payment, String receiptNumber) {

        AccountReferenceDto from = accountService.getAccountReference(payment.fromAccountId());
        AccountReferenceDto to = accountService.getAccountReference(payment.toAccountId());
        String fromKind = payment.type() == PaymentType.SAVINGS_WITHDRAWAL ? "банка накопичення" : "поточний рахунок";
        String toKind = payment.type() == PaymentType.SAVINGS_DEPOSIT ? "банка накопичення" : "поточний рахунок";

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Списано з", iban(from.number()), fromKind));
        rows.add(Row.of("Зараховано на", iban(to.number()), toKind));
        rows.add(Row.of("Сума", money(payment.amount(), payment.currency())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(dateRow(payment));

        return document(receiptNumber, "Квитанція про переказ", money(payment.amount(), payment.currency()), null,
                payment.description(), rows, payment);
    }

    private ReceiptDocumentDto topUp(UserResponseDto payer, PaymentResponseDto payment, String receiptNumber) {

        AccountReferenceDto to = accountService.getAccountReference(payment.toAccountId());

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Зараховано на", iban(to.number()), fullName(payer)));
        rows.add(Row.of("Сума", money(payment.amount(), payment.currency())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(dateRow(payment));

        return document(receiptNumber, "Квитанція про поповнення", "+" + money(payment.amount(), payment.currency()),
                null, "Поповнення рахунку", rows, payment);
    }

    private ReceiptDocumentDto transfer(UserResponseDto payer, PaymentResponseDto payment, String receiptNumber) {

        AccountReferenceDto from = accountService.getAccountReference(payment.fromAccountId());
        AccountReferenceDto to = accountService.getAccountReference(payment.toAccountId());

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Відправник", iban(from.number()), fullName(payer)));
        rows.add(Row.of("Отримувач", iban(to.number()), shortName(userService.getById(to.ownerId()))));
        rows.addAll(transferAmounts(payment, "Сума переказу"));

        return document(receiptNumber, "Квитанція про переказ", debited(payment), null,
                "Переказ на рахунок", rows, payment);
    }

    private ReceiptDocumentDto cardTransfer(UserResponseDto payer, PaymentResponseDto payment, String receiptNumber) {

        CardReferenceDto fromCard = cardService.getCardReference(payment.fromCardId());
        CardReferenceDto toCard = cardService.getCardReference(payment.toCardId());

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Відправник", "Картка " + fromCard.type() + " •••• " + fromCard.lastFour(), fullName(payer)));
        rows.add(Row.of("Отримувач", "Картка •••• " + toCard.lastFour(),
                shortName(userService.getById(toCard.ownerId()))));
        rows.addAll(transferAmounts(payment, "Сума переказу"));

        return document(receiptNumber, "Квитанція про переказ", debited(payment), null,
                "Переказ з картки на картку", rows, payment);
    }

    /** A mobile top-up is a bill payment too, but people expect a phone number on it, not "personal account". */
    private ReceiptDocumentDto billPayment(PaymentResponseDto payment, String receiptNumber) {

        ProviderResponseDto provider = paymentService.getProvider(payment.providerId());
        boolean mobile = provider.category() == ProviderCategory.MOBILE;

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of(mobile ? "Оператор" : "Отримувач", provider.name()));
        rows.add(Row.of(mobile ? "Номер телефону" : "Особовий рахунок", payment.providerAccountNumber()));
        rows.add(billSource(payment));
        rows.add(Row.of("Сума", money(payment.amount(), payment.currency())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(Row.total("Разом списано", money(payment.amount().add(payment.fee()), payment.currency())));
        rows.add(dateRow(payment));

        return document(receiptNumber,
                mobile ? "Квитанція про поповнення" : "Квитанція про оплату",
                debited(payment), null, operation(provider.category()), rows, payment);
    }

    /**
     * One receipt for bills paid together: only the services that were really paid. It waits until every provider
     * has answered, otherwise the same receipt number would show two services today and three tomorrow.
     */
    private ReceiptDocumentDto billBatch(List<PaymentResponseDto> batch) {

        if (batch.stream().anyMatch(bill -> bill.completedAt() == null)) {
            throw new ReceiptNotAvailableException();
        }

        List<PaymentResponseDto> paid = batch.stream()
                .filter(bill -> bill.status() == PaymentStatus.COMPLETED)
                .toList();
        // The number belongs to the first paid bill, so whichever of them is asked about, the number is the same.
        PaymentResponseDto first = paid.getFirst();
        PaymentResponseDto last = paid.stream().max(Comparator.comparing(PaymentResponseDto::completedAt)).orElseThrow();
        BigDecimal amount = sum(paid, PaymentResponseDto::amount);
        BigDecimal fee = sum(paid, PaymentResponseDto::fee);

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Платник", first.payerName()));
        rows.add(Row.of("Адреса", first.payerAddress()));
        rows.add(billSource(first));
        for (PaymentResponseDto bill : paid) {
            ProviderResponseDto provider = paymentService.getProvider(bill.providerId());
            rows.add(Row.of(service(provider.category()), money(bill.amount(), bill.currency()),
                    paidTo(bill, provider) + ", " + bill.providerAccountNumber()));
        }
        rows.add(Row.of("Сума", money(amount, first.currency())));
        rows.add(Row.of("Комісія", money(fee, first.currency())));
        rows.add(Row.total("Разом списано", money(amount.add(fee), first.currency())));
        rows.add(dateRow(last));

        return new ReceiptDocumentDto(issueNumber(first), "Квитанція про оплату",
                MINUS + money(amount.add(fee), first.currency()), null, "Оплачено послуг: " + paid.size(), rows,
                "ID групи платежів", first.batchId().toString());
    }

    /** What the client typed, when the bank's list did not have it: "ТОВ «Щит»", and for OTHER "Охорона, ТОВ «Щит»". */
    private static String paidTo(PaymentResponseDto bill, ProviderResponseDto provider) {

        String company = bill.companyName() == null ? provider.name() : bill.companyName();
        return bill.serviceName() == null ? company : bill.serviceName() + ", " + company;
    }

    /** Bills paid before the client could choose a card have only an account. */
    private Row billSource(PaymentResponseDto bill) {

        String iban = iban(accountService.getAccountReference(bill.fromAccountId()).number());

        return bill.fromCardId() == null
                ? Row.of("Рахунок списання", iban)
                : Row.of("Картка", "•••• " + cardService.getCardReference(bill.fromCardId()).lastFour(), iban);
    }

    private static BigDecimal sum(List<PaymentResponseDto> payments, Function<PaymentResponseDto, BigDecimal> part) {

        return payments.stream().map(part).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private ReceiptDocumentDto taxPayment(UserResponseDto payer, PaymentResponseDto payment, String receiptNumber) {

        AccountReferenceDto from = accountService.getAccountReference(payment.fromAccountId());

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Платник", fullName(payer), "фізична особа-підприємець"));
        rows.add(Row.of("Отримувач", "ДПС (demo)", "державний бюджет"));
        rows.add(Row.of("Призначення", payment.description()));
        rows.add(Row.of("Рахунок списання", iban(from.number()),
                from.type() == AccountType.TAX_RESERVE ? "банка «На податки»" : "рахунок ФОП"));
        rows.add(Row.of("Сума", money(payment.amount(), payment.currency())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(dateRow(payment));

        return document(receiptNumber, "Квитанція про сплату податку", debited(payment), null,
                "Єдиний податок", rows, payment);
    }

    private ReceiptDocumentDto exchange(PaymentResponseDto payment, String receiptNumber) {

        AccountReferenceDto from = accountService.getAccountReference(payment.fromAccountId());
        AccountReferenceDto to = accountService.getAccountReference(payment.toAccountId());

        List<Row> rows = new ArrayList<>();
        rows.add(Row.of("Списано з", iban(from.number()), accountKind(from.currency())));
        rows.add(Row.of("Зараховано на", iban(to.number()), accountKind(to.currency())));
        rows.add(Row.of("Курс банку", rate(from.currency(), to.currency(), payment.exchangeRate())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(Row.total("Разом списано", money(payment.amount(), payment.currency())));
        rows.add(dateRow(payment));

        return document(receiptNumber, "Квитанція про обмін", "+" + money(payment.creditedAmount(), to.currency()),
                MINUS + money(payment.amount(), payment.currency()),
                "Обмін валюти між власними рахунками", rows, payment);
    }

    private static List<Row> transferAmounts(PaymentResponseDto payment, String amountLabel) {

        List<Row> rows = new ArrayList<>();
        if (payment.description() != null) {
            rows.add(Row.of("Призначення", payment.description()));
        }
        rows.add(Row.of(amountLabel, money(payment.amount(), payment.currency())));
        rows.add(Row.of("Комісія", money(payment.fee(), payment.currency())));
        rows.add(Row.total("Разом списано", money(payment.amount().add(payment.fee()), payment.currency())));
        rows.add(dateRow(payment));

        return rows;
    }

    private static ReceiptDocumentDto document(String receiptNumber, String title, String amount, String secondAmount,
                                               String operation, List<Row> rows, PaymentResponseDto payment) {

        return new ReceiptDocumentDto(receiptNumber, title, amount, secondAmount, operation, rows,
                "ID транзакції", payment.ledgerTransactionId().toString());
    }

    private static Row dateRow(PaymentResponseDto payment) {

        return Row.of("Дата і час", DATE_TIME.format(payment.completedAt().atZone(KYIV)), KYIV_TIME);
    }

    private static String debited(PaymentResponseDto payment) {

        return MINUS + money(payment.amount().add(payment.fee()), payment.currency());
    }

    /** "1 250,40 ₴": a non-breaking space between thousands (never split across lines) and a decimal comma. */
    private static String money(BigDecimal amount, Currency currency) {

        DecimalFormatSymbols symbols = new DecimalFormatSymbols();
        symbols.setGroupingSeparator(' ');
        symbols.setDecimalSeparator(',');
        DecimalFormat format = new DecimalFormat("#,##0.00", symbols);

        return format.format(amount) + " " + symbol(currency);
    }

    /**
     * The rate the way people read it: always "1 unit of the foreign currency = X". For UAH → USD the stored rate
     * is "USD per 1 UAH" (0.0244), so it is turned around to "1 $ = 41,00 ₴". Two decimals, like the bank's rates.
     */
    private static String rate(Currency from, Currency to, BigDecimal rate) {

        if (from == Currency.UAH) {
            BigDecimal perUnit = BigDecimal.ONE.divide(rate, 2, RoundingMode.HALF_UP);
            return "1 " + symbol(to) + " = " + number(perUnit) + " " + symbol(from);
        }

        return "1 " + symbol(from) + " = " + number(rate.setScale(2, RoundingMode.HALF_UP)) + " " + symbol(to);
    }

    private static String number(BigDecimal value) {

        return value.toPlainString().replace('.', ',');
    }

    private static String symbol(Currency currency) {

        return switch (currency) {
            case UAH -> "₴";
            case USD -> "$";
            case EUR -> "€";
        };
    }

    private static String accountKind(Currency currency) {

        return switch (currency) {
            case UAH -> "гривневий рахунок";
            case USD -> "доларовий рахунок";
            case EUR -> "євровий рахунок";
        };
    }

    /** Short enough for the label column of the receipt. */
    private static String service(ProviderCategory category) {

        return switch (category) {
            case ELECTRICITY -> "Електроенергія";
            case WATER -> "Вода";
            case GAS -> "Газ";
            case HEATING -> "Опалення";
            case INTERNET -> "Інтернет";
            case TV -> "Телебачення";
            case WASTE -> "Вивіз сміття";
            case METERS -> "Лічильники";
            case OTHER -> "Інша послуга";
            case MOBILE -> "Мобільний";
        };
    }

    private static String operation(ProviderCategory category) {

        return switch (category) {
            case ELECTRICITY -> "Комунальні послуги: електроенергія";
            case WATER -> "Комунальні послуги: водопостачання";
            case GAS -> "Комунальні послуги: газопостачання";
            case HEATING -> "Комунальні послуги: опалення";
            case INTERNET -> "Оплата інтернету";
            case TV -> "Оплата телебачення";
            case WASTE -> "Комунальні послуги: вивіз сміття";
            case METERS -> "Комунальні послуги: обслуговування лічильників";
            case OTHER -> "Оплата послуг";
            case MOBILE -> "Поповнення мобільного";
        };
    }

    /** "UA04 3009 9977 ...": groups of four, as printed on bank statements. */
    private static String iban(String number) {

        return number.replaceAll("(.{4})(?!$)", "$1 ");
    }

    private static String fullName(UserResponseDto user) {

        return user.firstName() + " " + user.lastName();
    }

    /** "Леся У.": enough to recognise the recipient, without printing a stranger's full name on someone's receipt. */
    private static String shortName(UserResponseDto user) {

        return user.firstName() + " " + user.lastName().charAt(0) + ".";
    }
}
