package io.github.vitaliyprogrammer.banking.payment.dto.response;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.payment.entity.Payment;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentStatus;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

/** {@code creditedAmount} and {@code exchangeRate} are set for exchanges only: what arrived in the other currency. */
public record PaymentResponseDto(
        UUID id,
        PaymentType type,
        PaymentStatus status,
        UUID fromAccountId,
        UUID toAccountId,
        UUID fromCardId,
        UUID toCardId,
        UUID providerId,
        String providerAccountNumber,
        /* Bills paid together share it, the payer and the receipt. */
        UUID batchId,
        String payerName,
        String payerAddress,
        /* In the words of the client: the service only for an OTHER bill, the company when it is not in the list. */
        String serviceName,
        String companyName,
        Currency currency,
        BigDecimal amount,
        BigDecimal fee,
        BigDecimal creditedAmount,
        BigDecimal exchangeRate,
        String description,
        String failureReason,
        /* The final ledger transaction: what support looks up when a client asks "where is my money". */
        UUID ledgerTransactionId,
        Instant createdAt,
        Instant completedAt
) {

    public static PaymentResponseDto from(Payment payment) {
        return new PaymentResponseDto(
                payment.getId(),
                payment.getType(),
                payment.getStatus(),
                payment.getFromAccountId(),
                payment.getToAccountId(),
                payment.getFromCardId(),
                payment.getToCardId(),
                payment.getProviderId(),
                payment.getProviderAccountNumber(),
                payment.getBatchId(),
                payment.getPayerName(),
                payment.getPayerAddress(),
                payment.getServiceName(),
                payment.getCompanyName(),
                payment.getCurrency(),
                money(payment.getAmount()),
                money(payment.getFee()),
                money(payment.getCreditedAmount()),
                payment.getExchangeRate(),
                payment.getDescription(),
                payment.getFailureReason(),
                payment.getLedgerTransactionId(),
                payment.getCreatedAt(),
                payment.getCompletedAt());
    }

    private static BigDecimal money(BigDecimal value) {
        return value != null ? value.setScale(2, RoundingMode.HALF_EVEN) : null;
    }
}
