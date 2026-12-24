package io.github.vitaliyprogrammer.banking.receipt.dto.response;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** One line of the receipt history. The PDF itself is GET /payments/{paymentId}/receipt. */
public record ReceiptSummaryDto(
        UUID paymentId,
        PaymentType type,
        Currency currency,
        /* The big amount of the receipt, without a sign: with the fee when the client paid one. */
        BigDecimal amount,
        String description,
        /* What was paid, for bills only: several when they were paid together. */
        List<ProviderCategory> services,
        Instant completedAt
) {
}
