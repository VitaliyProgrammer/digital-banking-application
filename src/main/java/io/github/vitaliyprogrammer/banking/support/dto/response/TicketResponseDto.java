package io.github.vitaliyprogrammer.banking.support.dto.response;

import io.github.vitaliyprogrammer.banking.support.entity.SupportTicket;
import io.github.vitaliyprogrammer.banking.support.entity.status.TicketStatus;
import java.time.Instant;
import java.util.UUID;

/** A ticket without its conversation: for lists and the queue. */
public record TicketResponseDto(
        UUID id,
        UUID clientId,
        String subject,
        TicketStatus status,
        /* The employee who took it; null while in the queue. */
        UUID assigneeId,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt,
        /* Set while the client is asked "is it resolved?": the ticket closes then without an answer. */
        Instant closesAt
) {

    public static TicketResponseDto from(SupportTicket ticket) {
        return new TicketResponseDto(
                ticket.getId(),
                ticket.getClientId(),
                ticket.getSubject(),
                ticket.getStatus(),
                ticket.getAssigneeId(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                ticket.getResolvedAt(),
                ticket.getClosesAt());
    }
}
