package io.github.vitaliyprogrammer.banking.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmailConfirmationRequestDto(
        /* From the link in the email. */
        @NotBlank
        @Size(max = 100)
        String token
) {
}
