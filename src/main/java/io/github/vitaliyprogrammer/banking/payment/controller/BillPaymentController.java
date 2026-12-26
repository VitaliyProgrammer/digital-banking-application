package io.github.vitaliyprogrammer.banking.payment.controller;

import io.github.vitaliyprogrammer.banking.common.configuration.OpenApiConfiguration;
import io.github.vitaliyprogrammer.banking.common.security.CurrentUserId;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillBatchRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillPaymentRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.FeeQuoteResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidCompanyDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidHomeDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaymentResponseDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.ProviderResponseDto;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/bill-payments")
@RequiredArgsConstructor
@Tag(name = "Bill payments", description = "Utilities, internet and mobile top-ups, paid to external providers")
@SecurityRequirement(name = OpenApiConfiguration.BEARER_AUTH)
public class BillPaymentController {

    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";

    private final PaymentService paymentService;

    @GetMapping("/providers")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Get providers",
            description = "Mobile operators, and for every service of a home an entry with namedByClient: any company, "
                    + "paid in a batch with companyName, and for OTHER with serviceName too. "
                    + "Each takes one currency, so pay it with a card in that currency")
    public List<ProviderResponseDto> getProviders() {

        return paymentService.getProviders();
    }

    @GetMapping("/companies")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Get my companies",
            description = "Companies you typed in earlier bills, the last one paid first, to offer them again. "
                    + "Those whose payments were all refused are left out: the name may have a mistake")
    public List<PaidCompanyDto> getPaidCompanies(@CurrentUserId UUID userId) {

        return paymentService.getPaidCompanies(userId);
    }

    @GetMapping("/last-home")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Get my last home",
            description = "The address and the personal account of your last bill, to start the next one from. "
                    + "Every field is null before the first bill. A refused bill does not count: the number may have a mistake")
    public PaidHomeDto getLastPaidHome(@CurrentUserId UUID userId) {

        return paymentService.getLastPaidHome(userId);
    }

    @GetMapping("/fee")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Fee of a bill payment",
            description = "What paying this provider will cost, before you pay. Moves no money")
    public FeeQuoteResponseDto quoteBillFee(@RequestParam UUID providerId,
                                            @RequestParam @DecimalMin("1.00") @DecimalMax("50000.00")
                                            @Digits(integer = 13, fraction = 2)
                                            BigDecimal amount) {

        return paymentService.quoteBillFee(providerId, amount);
    }

    /** 202 Accepted: the request is taken, but the result comes later. Poll GET /payments/{id} for the status. */
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Pay a bill",
            description = "Holds the money on the account of the card and answers at once with status PROCESSING. The bank then pays the "
                    + "provider in the background: COMPLETED, or FAILED with the money returned. "
                    + "Check the result with GET /payments/{paymentId}")
    public PaymentResponseDto payBill(@CurrentUserId UUID userId,
                                      @Parameter(description = "A new unique value (e.g. a UUID) for every payment")
                                      @RequestHeader(IDEMPOTENCY_KEY) @NotBlank @Size(max = 64) String idempotencyKey,
                                      @Valid @RequestBody BillPaymentRequestDto request) {

        return paymentService.payBill(userId, idempotencyKey, request);
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Pay several bills at once",
            description = "One card, payer and address for all of them. The money of every bill is held "
                    + "together: if it is not enough for all, none is paid. Then every bill is a payment of its own, "
                    + "with its own status. The receipt is one for the whole batch: ask for it with any completed payment")
    public List<PaymentResponseDto> payBills(@CurrentUserId UUID userId,
                                             @Parameter(description = "A new unique value (e.g. a UUID) for every batch")
                                             @RequestHeader(IDEMPOTENCY_KEY) @NotBlank @Size(max = 64)
                                             String idempotencyKey,
                                             @Valid @RequestBody BillBatchRequestDto request) {

        return paymentService.payBills(userId, idempotencyKey, request);
    }
}
