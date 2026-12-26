package io.github.vitaliyprogrammer.banking.support.entity;

import io.github.vitaliyprogrammer.banking.support.entity.status.TicketStatus;
import io.github.vitaliyprogrammer.banking.support.exception.InvalidTicketStateException;
import io.github.vitaliyprogrammer.banking.support.exception.NotTicketAssigneeException;
import io.github.vitaliyprogrammer.banking.support.exception.OwnTicketException;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UuidGenerator;

/**
 * The state machine of a support request. Every transition checks who is asking and in which state the ticket is;
 * the caller holds a row lock, so two employees can never both take or both resolve the same ticket.
 */
@Entity
@Table(name = "support_tickets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SupportTicket {

    @Id
    @GeneratedValue
    @UuidGenerator(style = UuidGenerator.Style.VERSION_7)
    private UUID id;

    private UUID clientId;

    private String subject;

    @Enumerated(EnumType.STRING)
    private TicketStatus status;

    private UUID assigneeId;

    private Instant createdAt;

    private Instant updatedAt;

    private Instant resolvedAt;

    /** Set while the client is asked whether it is resolved: without an answer the ticket closes at this time. */
    private Instant closesAt;

    /** The time of the newest message the client has seen. */
    private Instant clientReadUpTo;

    /** The same for the employee who took the ticket. */
    private Instant staffReadUpTo;

    public static SupportTicket open(UUID clientId, String subject, Instant now) {
        SupportTicket ticket = new SupportTicket();
        ticket.clientId = clientId;
        ticket.subject = subject;
        ticket.status = TicketStatus.OPEN;
        ticket.createdAt = now;
        ticket.updatedAt = now;
        return ticket;
    }

    public void take(UUID staffId, Instant now) {
        if (clientId.equals(staffId)) {
            throw new OwnTicketException();
        }
        requireStatus(TicketStatus.OPEN, "ticket-already-taken", "already taken");
        assigneeId = staffId;
        status = TicketStatus.IN_PROGRESS;
        updatedAt = now;
    }

    /** Only the employee who took the ticket answers it. The talk goes on, so an unanswered question is withdrawn. */
    public void recordStaffReply(UUID staffId, Instant now) {
        requireAssignee(staffId);
        requireStatus(TicketStatus.IN_PROGRESS, "ticket-not-in-progress", "not in progress");
        closesAt = null;
        updatedAt = now;
    }

    /** Whatever the client writes instead of "yes" means it is not resolved yet. */
    public void recordClientReply(Instant now) {
        if (status == TicketStatus.RESOLVED) {
            throw new InvalidTicketStateException("ticket-resolved", "The ticket is resolved; open a new one");
        }
        closesAt = null;
        updatedAt = now;
    }

    public void resolve(UUID staffId, Instant now) {
        requireAssignee(staffId);
        requireStatus(TicketStatus.IN_PROGRESS, "ticket-not-in-progress", "not in progress");
        close(now);
    }

    /** Asks the client whether it is resolved. The question itself is a message, recorded as any other reply. */
    public void askIfResolved(UUID staffId, Instant now, Instant answerUntil) {

        recordStaffReply(staffId, now);
        closesAt = answerUntil;
    }

    /** The client says it is resolved; possible only when asked. */
    public void confirmResolved(Instant now) {

        if (closesAt == null) {
            throw new InvalidTicketStateException("resolution-not-asked", "The question is no longer open");
        }

        close(now);
    }

    /** The client did not answer in time. */
    public void closeUnanswered(Instant now) {

        close(now);
    }

    private void close(Instant now) {

        status = TicketStatus.RESOLVED;
        closesAt = null;
        resolvedAt = now;
        updatedAt = now;
    }

    /** Reading is not a change of the ticket: neither its status nor its last activity moves. */
    public void markReadByClient(TicketMessage newest) {

        clientReadUpTo = later(clientReadUpTo, newest.getCreatedAt());
    }

    /** Only the employee who handles the ticket: a colleague glancing at the queue has not answered for the bank. */
    public void markReadByStaff(UUID staffId, TicketMessage newest) {

        requireAssignee(staffId);
        staffReadUpTo = later(staffReadUpTo, newest.getCreatedAt());
    }

    /** Whether the other side has seen the message. */
    public boolean isRead(TicketMessage message) {

        Instant readUpTo = message.isFromStaff() ? clientReadUpTo : staffReadUpTo;
        return readUpTo != null && !message.getCreatedAt().isAfter(readUpTo);
    }

    /** A late request from another tab must not make read messages unread again. */
    private static Instant later(Instant current, Instant candidate) {

        return current == null || candidate.isAfter(current) ? candidate : current;
    }

    public void requireAssignee(UUID staffId) {
        if (!staffId.equals(assigneeId)) {
            throw new NotTicketAssigneeException();
        }
    }

    private void requireStatus(TicketStatus expected, String code, String problem) {
        if (status != expected) {
            throw new InvalidTicketStateException(code, "The ticket is " + problem + ": {0}", status);
        }
    }
}
