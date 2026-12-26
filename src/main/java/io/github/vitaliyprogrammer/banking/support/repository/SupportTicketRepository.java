package io.github.vitaliyprogrammer.banking.support.repository;

import io.github.vitaliyprogrammer.banking.support.entity.SupportTicket;
import io.github.vitaliyprogrammer.banking.support.entity.status.TicketStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, UUID> {

    List<SupportTicket> findAllByClientIdOrderByCreatedAtDesc(UUID clientId);

    Optional<SupportTicket> findByIdAndClientId(UUID id, UUID clientId);

    /** The queue (OPEN) oldest first, and the tickets in progress. */
    Page<SupportTicket> findAllByStatusOrderByCreatedAt(TicketStatus status, Pageable pageable);

    /** The archive: what was resolved last comes first. */
    Page<SupportTicket> findAllByStatusOrderByResolvedAtDesc(TicketStatus status, Pageable pageable);

    /** Locked: a client answering at this very moment waits, and an answered ticket is no longer in the list. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from SupportTicket t where t.closesAt <= :now")
    List<SupportTicket> findAllUnansweredForUpdate(Instant now);

    /** Every change of a ticket goes through this lock: a second employee waits, then sees the new state. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from SupportTicket t where t.id = :id")
    Optional<SupportTicket> findByIdForUpdate(UUID id);
}
