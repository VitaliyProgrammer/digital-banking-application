package io.github.vitaliyprogrammer.banking.support.service.impl;

import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.audit.entity.status.AuditAction;
import io.github.vitaliyprogrammer.banking.audit.entity.status.AuditTarget;
import io.github.vitaliyprogrammer.banking.audit.service.AuditService;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import io.github.vitaliyprogrammer.banking.identity.service.UserService;
import io.github.vitaliyprogrammer.banking.outbox.event.OutboxEventType;
import io.github.vitaliyprogrammer.banking.outbox.service.OutboxService;
import io.github.vitaliyprogrammer.banking.support.configuration.SupportProperties;
import io.github.vitaliyprogrammer.banking.support.dto.request.OpenTicketRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.request.TicketReadRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.request.TicketReplyRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.SupportClientViewDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketDetailsResponseDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketMessageResponseDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketResponseDto;
import io.github.vitaliyprogrammer.banking.support.entity.SupportTicket;
import io.github.vitaliyprogrammer.banking.support.entity.TicketMessage;
import io.github.vitaliyprogrammer.banking.support.entity.status.TicketStatus;
import io.github.vitaliyprogrammer.banking.support.event.SupportTicketMessage;
import io.github.vitaliyprogrammer.banking.support.exception.TicketMessageNotFoundException;
import io.github.vitaliyprogrammer.banking.support.exception.TicketNotFoundException;
import io.github.vitaliyprogrammer.banking.support.repository.SupportTicketRepository;
import io.github.vitaliyprogrammer.banking.support.repository.TicketMessageRepository;
import io.github.vitaliyprogrammer.banking.support.service.SupportTicketService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class SupportTicketServiceImpl implements SupportTicketService {

    private final SupportTicketRepository supportTicketRepository;

    private final TicketMessageRepository ticketMessageRepository;

    private final UserService userService;

    private final AccountService accountService;

    private final OutboxService outboxService;

    private final AuditService auditService;

    private final SupportMetrics supportMetrics;

    private final SupportProperties supportProperties;

    private final Clock clock;

    @Override
    @Transactional
    public TicketDetailsResponseDto open(UUID clientId, OpenTicketRequestDto request) {

        Instant now = clock.instant();
        SupportTicket ticket = supportTicketRepository.save(
                SupportTicket.open(clientId, request.subject().strip(), now));
        ticketMessageRepository.save(
                TicketMessage.of(ticket.getId(), clientId, false, request.message().strip(), null, now));
        supportMetrics.ticketOpened();

        return details(ticket);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TicketResponseDto> getMyTickets(UUID clientId) {

        return supportTicketRepository.findAllByClientIdOrderByCreatedAtDesc(clientId).stream()
                .map(TicketResponseDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TicketDetailsResponseDto getMyTicket(UUID clientId, UUID ticketId) {

        return details(supportTicketRepository.findByIdAndClientId(ticketId, clientId)
                .orElseThrow(TicketNotFoundException::new));
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto replyAsClient(UUID clientId, UUID ticketId, TicketReplyRequestDto request) {

        SupportTicket ticket = lockOwn(clientId, ticketId);
        Instant now = clock.instant();
        ticket.recordClientReply(now);
        saveReply(ticketId, clientId, false, request, now);

        return details(ticket);
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto readAsClient(UUID clientId, UUID ticketId, TicketReadRequestDto request) {

        SupportTicket ticket = lockOwn(clientId, ticketId);
        ticket.markReadByClient(getMessage(request.messageId(), ticketId));

        return details(ticket);
    }

    /** No notification: the client has just closed it themselves. */
    @Override
    @Transactional
    public TicketDetailsResponseDto confirmResolved(UUID clientId, UUID ticketId) {

        SupportTicket ticket = lockOwn(clientId, ticketId);
        ticket.confirmResolved(clock.instant());
        supportMetrics.ticketResolved();

        log.info("Ticket {} confirmed as resolved by its client", ticketId);
        return details(ticket);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<TicketResponseDto> getTickets(TicketStatus status, int page, int size) {

        PageRequest pageRequest = PageRequest.of(page, size);
        Page<SupportTicket> tickets = status == TicketStatus.RESOLVED
                ? supportTicketRepository.findAllByStatusOrderByResolvedAtDesc(status, pageRequest)
                : supportTicketRepository.findAllByStatusOrderByCreatedAt(status, pageRequest);

        return PageResponseDto.from(tickets, TicketResponseDto::from);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketDetailsResponseDto getTicket(UUID ticketId) {

        return details(supportTicketRepository.findById(ticketId).orElseThrow(TicketNotFoundException::new));
    }

    /** Two employees clicking "take" at once: the second waits for the lock, then finds it taken and gets 409. */
    @Override
    @Transactional
    public TicketDetailsResponseDto take(UUID staffId, UUID ticketId) {

        SupportTicket ticket = lock(ticketId);
        ticket.take(staffId, clock.instant());
        audit(staffId, AuditAction.TICKET_TAKEN, ticket, Map.of("from", "OPEN", "to", "IN_PROGRESS"));

        log.info("Ticket {} taken by {}", ticketId, staffId);
        return details(ticket);
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto replyAsStaff(UUID staffId, UUID ticketId, TicketReplyRequestDto request) {

        SupportTicket ticket = lock(ticketId);
        Instant now = clock.instant();
        ticket.recordStaffReply(staffId, now);

        return sendToClient(staffId, ticket, request, now);
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto askIfResolved(UUID staffId, UUID ticketId, TicketReplyRequestDto question) {

        SupportTicket ticket = lock(ticketId);
        Instant now = clock.instant();
        ticket.askIfResolved(staffId, now, now.plus(supportProperties.answerTime()));

        return sendToClient(staffId, ticket, question, now);
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto readAsStaff(UUID staffId, UUID ticketId, TicketReadRequestDto request) {

        SupportTicket ticket = lock(ticketId);
        ticket.markReadByStaff(staffId, getMessage(request.messageId(), ticketId));

        return details(ticket);
    }

    @Override
    @Transactional
    public TicketDetailsResponseDto resolve(UUID staffId, UUID ticketId) {

        SupportTicket ticket = lock(ticketId);
        ticket.resolve(staffId, clock.instant());
        audit(staffId, AuditAction.TICKET_RESOLVED, ticket, Map.of("from", "IN_PROGRESS", "to", "RESOLVED"));
        supportMetrics.ticketResolved();

        outboxService.record(OutboxEventType.SUPPORT_TICKET_RESOLVED, ticketId, SupportTicketMessage.from(ticket));
        log.info("Ticket {} resolved by {}", ticketId, staffId);
        return details(ticket);
    }

    /**
     * Least privilege: support has no general "show me any client's money" screen. An employee sees a client's
     * accounts because they are working on that client's ticket, and only while it is theirs.
     * Not read-only: looking at a client's money is itself written to the audit log.
     */
    @Override
    @Transactional
    public SupportClientViewDto getClientView(UUID staffId, UUID ticketId) {

        SupportTicket ticket = supportTicketRepository.findById(ticketId).orElseThrow(TicketNotFoundException::new);
        ticket.requireAssignee(staffId);

        auditService.record(staffId, AuditAction.CLIENT_ACCOUNTS_VIEWED, AuditTarget.CLIENT, ticket.getClientId(),
                Map.of("ticketId", ticketId));
        return new SupportClientViewDto(
                userService.getById(ticket.getClientId()),
                accountService.getAccounts(ticket.getClientId()));
    }

    @Override
    @Transactional
    public void closeUnanswered(Instant now) {

        List<SupportTicket> tickets = supportTicketRepository.findAllUnansweredForUpdate(now);
        for (SupportTicket ticket : tickets) {
            ticket.closeUnanswered(now);
            supportMetrics.ticketResolved();
            outboxService.record(OutboxEventType.SUPPORT_TICKET_RESOLVED, ticket.getId(),
                    SupportTicketMessage.from(ticket));
            log.info("Ticket {} closed: its client did not answer in time", ticket.getId());
        }
    }

    private TicketDetailsResponseDto sendToClient(UUID staffId, SupportTicket ticket, TicketReplyRequestDto request,
                                                  Instant now) {

        TicketMessage answer = saveReply(ticket.getId(), staffId, true, request, now);
        audit(staffId, AuditAction.TICKET_ANSWERED, ticket, Map.of("messageId", answer.getId()));

        outboxService.record(OutboxEventType.SUPPORT_TICKET_REPLIED, ticket.getId(), SupportTicketMessage.from(ticket));
        return details(ticket);
    }

    private TicketMessage saveReply(UUID ticketId, UUID authorId, boolean fromStaff, TicketReplyRequestDto request,
                                    Instant now) {

        UUID replyToId = request.replyToId();
        if (replyToId != null) {
            getMessage(replyToId, ticketId);
        }

        return ticketMessageRepository.save(
                TicketMessage.of(ticketId, authorId, fromStaff, request.message().strip(), replyToId, now));
    }

    private void audit(UUID staffId, AuditAction action, SupportTicket ticket, Map<String, ?> details) {

        auditService.record(staffId, action, AuditTarget.SUPPORT_TICKET, ticket.getId(), details);
    }

    private SupportTicket lock(UUID ticketId) {

        return supportTicketRepository.findByIdForUpdate(ticketId).orElseThrow(TicketNotFoundException::new);
    }

    private SupportTicket lockOwn(UUID clientId, UUID ticketId) {

        SupportTicket ticket = lock(ticketId);
        if (!ticket.getClientId().equals(clientId)) {
            throw new TicketNotFoundException();
        }

        return ticket;
    }

    private TicketMessage getMessage(UUID messageId, UUID ticketId) {

        return ticketMessageRepository.findByIdAndTicketId(messageId, ticketId)
                .orElseThrow(TicketMessageNotFoundException::new);
    }

    private TicketDetailsResponseDto details(SupportTicket ticket) {

        return new TicketDetailsResponseDto(
                TicketResponseDto.from(ticket),
                ticketMessageRepository.findAllByTicketIdOrderByCreatedAt(ticket.getId()).stream()
                        .map(message -> TicketMessageResponseDto.from(message, ticket.isRead(message)))
                        .toList());
    }
}
