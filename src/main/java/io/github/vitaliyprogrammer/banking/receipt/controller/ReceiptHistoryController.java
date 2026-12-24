package io.github.vitaliyprogrammer.banking.receipt.controller;

import io.github.vitaliyprogrammer.banking.common.configuration.OpenApiConfiguration;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import io.github.vitaliyprogrammer.banking.common.security.CurrentUserId;
import io.github.vitaliyprogrammer.banking.receipt.dto.request.ReceiptKind;
import io.github.vitaliyprogrammer.banking.receipt.dto.response.ReceiptSummaryDto;
import io.github.vitaliyprogrammer.banking.receipt.service.ReceiptService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/receipts")
@RequiredArgsConstructor
@Tag(name = "Receipts", description = "PDF receipts of completed payments")
@SecurityRequirement(name = OpenApiConfiguration.BEARER_AUTH)
public class ReceiptHistoryController {

    private final ReceiptService receiptService;

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Get my receipts",
            description = "Every payment that has a receipt, newest first. Bills paid together are one line, like "
                    + "their receipt. Without a kind: all of them. With a card, also a closed one: the payments made with it or to it, "
                    + "and the ones of its account")
    public PageResponseDto<ReceiptSummaryDto> getReceipts(@CurrentUserId UUID userId,
                                                          @RequestParam(required = false) ReceiptKind kind,
                                                          @RequestParam(required = false) UUID cardId,
                                                          @RequestParam(defaultValue = "0") @Min(0) int page,
                                                          @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

        return receiptService.getReceipts(userId, kind, cardId, page, size);
    }
}
