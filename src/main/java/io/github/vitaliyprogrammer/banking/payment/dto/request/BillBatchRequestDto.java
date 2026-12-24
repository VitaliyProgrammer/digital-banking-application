package io.github.vitaliyprogrammer.banking.payment.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Several bills of one home: the payer and the address are given once for all of them. */
public record BillBatchRequestDto(
        @NotBlank
        @Size(max = 100)
        String firstName,

        @NotBlank
        @Size(max = 100)
        String lastName,

        @NotBlank
        @Size(max = 100)
        String city,

        /* Street and house. */
        @NotBlank
        @Size(max = 200)
        String address,

        /* Missing or empty for a private house. */
        @Size(max = 20)
        String apartment,

        @NotNull
        UUID fromCardId,

        @NotEmpty
        @Size(max = 10)
        List<@NotNull @Valid Bill> bills
) {

    public record Bill(
            @NotNull
            UUID providerId,

            /* Personal account at the provider, or a phone number for a mobile operator. */
            @NotBlank
            @Size(max = 40)
            @Pattern(regexp = "[+0-9A-Za-z-]+", message = "{validation.provider-account}")
            String accountNumber,

            @NotNull
            @DecimalMin("1.00")
            @DecimalMax("50000.00")
            @Digits(integer = 13, fraction = 2)
            BigDecimal amount,

            /* Needed when the provider is of the OTHER category, ignored for the rest: what is paid. */
            @Size(max = 60)
            String serviceName,

            /* Needed when the provider is named by the client, ignored for the rest: who is paid. */
            @Size(max = 100)
            String companyName
    ) {
    }

    /** The same provider twice is a mistake in the request: the client would pay one bill two times. */
    @AssertTrue(message = "{validation.repeated-provider}")
    public boolean isEveryProviderOnce() {

        return bills == null || bills.stream().map(bill -> bill == null ? null : bill.providerId()).distinct().count()
                == bills.size();
    }

    public String payerName() {
        return lastName.strip() + " " + firstName.strip();
    }

    public String payerAddress() {
        String house = city.strip() + ", " + address.strip();
        return apartment == null || apartment.isBlank() ? house : house + ", кв. " + apartment.strip();
    }
}
