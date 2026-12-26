package io.github.vitaliyprogrammer.banking.payment.repository;

import io.github.vitaliyprogrammer.banking.payment.dto.response.PaidCompanyDto;
import io.github.vitaliyprogrammer.banking.payment.entity.Payment;
import io.github.vitaliyprogrammer.banking.payment.entity.status.PaymentType;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    List<Payment> findAllByBatchIdAndInitiatorIdOrderByCreatedAtAscIdAsc(UUID batchId, UUID initiatorId);

    Optional<Payment> findByInitiatorIdAndIdempotencyKey(UUID initiatorId, String idempotencyKey);

    Optional<Payment> findByIdAndInitiatorId(UUID id, UUID initiatorId);

    boolean existsByQuoteId(UUID quoteId);

    /** A refused bill is left out: its personal account may have a mistake. */
    @Query("""
            select p from Payment p
            where p.initiatorId = :userId and p.payerCity is not null and p.status <> FAILED
            order by p.createdAt desc, p.id
            limit 1
            """)
    Optional<Payment> findLastPaidHome(UUID userId);

    /**
     * Due payments of one status, locked for the calling transaction. SKIP LOCKED: rows another worker is claiming
     * right now are skipped instead of waited for, so instances work in parallel. What stops a payment from being
     * sent twice is the lease the claim writes (next_attempt_at in the future), not SKIP LOCKED alone.
     * Native SQL because SKIP LOCKED is PostgreSQL syntax.
     */
    @Query(value = """
            SELECT * FROM payments
            WHERE status = :status AND next_attempt_at <= :now
            ORDER BY next_attempt_at
            LIMIT :limit
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<Payment> lockDue(String status, Instant now, int limit);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(UUID id);

    @Query("""
            select new io.github.vitaliyprogrammer.banking.payment.dto.response.PaidCompanyDto(
                provider.category, p.currency, p.serviceName, p.companyName)
            from Payment p join Provider provider on provider.id = p.providerId
            where p.initiatorId = :userId and p.companyName is not null and p.status <> FAILED
            group by provider.category, p.currency, p.serviceName, p.companyName
            order by max(p.createdAt) desc
            """)
    List<PaidCompanyDto> findPaidCompanies(UUID userId);

    /**
     * What a receipt is given for, newest first: the id of a payment, or of a batch for bills paid together. A batch
     * appears when all its providers have answered, exactly when its receipt does.
     * With a card: the payments made with it or to it, and those of its account made without any card, like a top-up.
     */
    @Query(value = """
            select coalesce(p.batchId, p.id) from Payment p
            where p.initiatorId = :userId and p.status = COMPLETED and p.type in :types
              and not exists (select 1 from Payment other where other.batchId = p.batchId and other.completedAt is null)
              and (:cardId is null or p.fromCardId = :cardId or p.toCardId = :cardId
                   or p.fromCardId is null and (p.fromAccountId = :cardAccountId or p.toAccountId = :cardAccountId))
            group by coalesce(p.batchId, p.id)
            order by max(p.completedAt) desc, coalesce(p.batchId, p.id)
            """,
            countQuery = """
            select count(distinct coalesce(p.batchId, p.id)) from Payment p
            where p.initiatorId = :userId and p.status = COMPLETED and p.type in :types
              and not exists (select 1 from Payment other where other.batchId = p.batchId and other.completedAt is null)
              and (:cardId is null or p.fromCardId = :cardId or p.toCardId = :cardId
                   or p.fromCardId is null and (p.fromAccountId = :cardAccountId or p.toAccountId = :cardAccountId))
            """)
    Page<UUID> findReceiptGroups(UUID userId, Collection<PaymentType> types, UUID cardId, UUID cardAccountId,
                                 Pageable pageable);

    @Query("""
            select p from Payment p
            where p.initiatorId = :userId and p.status = COMPLETED and (p.id in :groups or p.batchId in :groups)
            order by p.createdAt, p.id
            """)
    List<Payment> findCompletedOfGroups(UUID userId, Collection<UUID> groups);

    /**
     * Completed hryvnia payments of one client in [from, to), summed by kind: TRANSFER and CARD_TRANSFER only to
     * someone else's account, SAVINGS_DEPOSIT, and bills by their provider's category (a bill has no recipient
     * account: the money goes to the provider). Native SQL because it joins the providers and accounts tables,
     * which belong to other parts of the bank.
     */
    @Query(value = """
            SELECT CASE WHEN p.type = 'BILL_PAYMENT' THEN pr.category ELSE p.type END AS kind,
                   SUM(p.amount) AS amount
            FROM payments p
                     LEFT JOIN providers pr ON pr.id = p.provider_id
                     LEFT JOIN accounts recipient ON recipient.id = p.to_account_id
            WHERE p.initiator_id = :userId
              AND p.status = 'COMPLETED'
              AND p.currency = 'UAH'
              AND p.completed_at >= :from
              AND p.completed_at < :to
              AND (p.type IN ('SAVINGS_DEPOSIT', 'BILL_PAYMENT')
                OR (p.type IN ('TRANSFER', 'CARD_TRANSFER')
                    AND (recipient.owner_id IS NULL OR recipient.owner_id <> :userId)))
            GROUP BY kind
            """, nativeQuery = true)
    List<SpendingRow> sumSpending(UUID userId, Instant from, Instant to);

    /**
     * The same for one card, in the currency of its account. Only payments made with the card itself carry its id:
     * a transfer by IBAN leaves the account, and several cards may share one account.
     */
    @Query(value = """
            SELECT CASE WHEN p.type = 'BILL_PAYMENT' THEN pr.category ELSE p.type END AS kind,
                   SUM(p.amount) AS amount
            FROM payments p
                     LEFT JOIN providers pr ON pr.id = p.provider_id
                     LEFT JOIN accounts recipient ON recipient.id = p.to_account_id
            WHERE p.from_card_id = :cardId
              AND p.initiator_id = :userId
              AND p.status = 'COMPLETED'
              AND p.completed_at >= :from
              AND p.completed_at < :to
              AND recipient.owner_id IS DISTINCT FROM :userId
            GROUP BY kind
            """, nativeQuery = true)
    List<SpendingRow> sumCardSpending(UUID userId, UUID cardId, Instant from, Instant to);
}
