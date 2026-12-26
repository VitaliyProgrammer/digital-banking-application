package io.github.vitaliyprogrammer.banking.support.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record TicketReadRequestDto(
        /* The newest message on the reader's screen. One that arrived a moment later stays unread. */
        @NotNull
        UUID messageId
) {
}
