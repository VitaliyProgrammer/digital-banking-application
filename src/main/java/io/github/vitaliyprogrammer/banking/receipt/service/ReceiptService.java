package io.github.vitaliyprogrammer.banking.receipt.service;

import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import io.github.vitaliyprogrammer.banking.receipt.dto.request.ReceiptKind;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptFileDto;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptSummaryDto;
import java.util.UUID;

public interface ReceiptService {

    /** PDF receipt of a completed payment of this user. Someone else's payment is 404. */
    ReceiptFileDto getReceipt(UUID userId, UUID paymentId);

    /** The history: every payment with a receipt, newest first. A null {@code kind} or {@code cardId} means any. */
    PageResponseDto<ReceiptSummaryDto> getReceipts(UUID userId, ReceiptKind kind, UUID cardId, int page, int size);

    /** Sends the same PDF to the user's email as an attachment. */
    void emailReceipt(UUID userId, UUID paymentId);
}
