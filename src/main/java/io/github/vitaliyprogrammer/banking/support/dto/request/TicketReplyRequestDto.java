package io.github.vitaliyprogrammer.banking.support.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record TicketReplyRequestDto(
        @NotBlank
        @Size(max = 2000)
        String message,

        /* The message of this ticket being answered; may be absent. */
        UUID replyToId
) {
}
