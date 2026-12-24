package io.github.vitaliyprogrammer.banking.receipt.dto.request;

import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import java.util.Set;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** How a client looks for a receipt: "a transfer", without telling an IBAN transfer from a card one. */
@Getter
@RequiredArgsConstructor
public enum ReceiptKind {

    /** Home bills and mobile top-ups. */
    BILLS(Set.of(PaymentType.BILL_PAYMENT)),

    TRANSFERS(Set.of(PaymentType.TRANSFER, PaymentType.CARD_TRANSFER)),

    TOP_UPS(Set.of(PaymentType.TOP_UP)),

    EXCHANGE(Set.of(PaymentType.EXCHANGE)),

    SAVINGS(Set.of(PaymentType.SAVINGS_DEPOSIT, PaymentType.SAVINGS_WITHDRAWAL)),

    TAXES(Set.of(PaymentType.TAX_PAYMENT));

    private final Set<PaymentType> paymentTypes;
}
