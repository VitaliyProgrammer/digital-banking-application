package io.github.vitaliyprogrammer.banking.account.service;

import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountReferenceDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountResponseDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.StatementEntryResponseDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface AccountService {

    AccountResponseDto open(UUID ownerId, OpenAccountRequestDto request);

    AccountResponseDto openSavings(UUID ownerId, Currency currency);

    /** For the business module: the sole proprietor's UAH business account. */
    AccountResponseDto openBusinessAccount(UUID ownerId);

    /** For the business module: the sole proprietor's tax jar. */
    AccountResponseDto openTaxReserveAccount(UUID ownerId);

    /**
     * For the card module: the account a new card lives on. A free account of that type and currency (none of
     * {@code taken}) is used first, so money left by a closed card is not forgotten; otherwise a new current account
     * is opened. Empty only for a business account: those are opened with the sole proprietor, not with a card.
     */
    Optional<AccountReferenceDto> getAccountForCard(UUID ownerId, AccountType type, Currency currency, Set<UUID> taken);

    /** For the credit module: puts the approved limit on the client's UAH current account with the UNIVERSAL card. */
    AccountResponseDto grantCreditLimit(UUID ownerId, UUID accountId, BigDecimal creditLimit);

    List<AccountResponseDto> getAccounts(UUID ownerId);

    AccountResponseDto getAccount(UUID ownerId, UUID accountId);

    PageResponseDto<StatementEntryResponseDto> getStatement(UUID ownerId, UUID accountId, int page, int size);

    /**
     * For other modules: a CURRENT account of the given owner (personal or a sole proprietor's business account),
     * or 404. Savings accounts and the tax jar are deliberately not found here, so no transfer, card, bill payment
     * or exchange can ever take money straight out of them.
     */
    AccountReferenceDto getOwnedAccountReference(UUID ownerId, UUID accountId);

    /** For other modules: a savings account of the given owner, or 404. */
    AccountReferenceDto getOwnedSavingsReference(UUID ownerId, UUID accountId);

    /** For other modules: the owner's account that carries a credit limit, or 404 if they have no credit line. */
    AccountReferenceDto getCreditAccountReference(UUID ownerId);

    /** The owner's account with a credit limit, with its balance, or 404 if they have no credit line. */
    AccountResponseDto getCreditAccount(UUID ownerId);

    /** For other modules: a client account by its IBAN, e.g. the recipient of a transfer. */
    Optional<AccountReferenceDto> findClientAccountByNumber(String number);

    /** For other modules: any client-owned account (current or savings) by id, e.g. for a receipt. */
    AccountReferenceDto getAccountReference(UUID accountId);

    /** For the interest job: every active savings account of every client. */
    List<AccountReferenceDto> getActiveSavingsAccounts();

    /** For the statement job: every active credit line of every client. */
    List<AccountReferenceDto> getActiveCreditAccounts();

    /** Balance at a past moment, read from the ledger; zero if the account had no entries before it. */
    BigDecimal getBalanceAt(UUID accountId, Instant moment);

    /** Income of a client's account since a moment: money from outside and from other people, not their own. */
    BigDecimal getIncome(UUID ownerId, UUID accountId, Instant since);

    /** Everything credited to an account since a moment, e.g. what was paid back to a credit line. */
    BigDecimal getCreditedSince(UUID accountId, Instant since);

    /** Everything credited to an account in [from, to), e.g. what was repaid towards a statement before its due date. */
    BigDecimal getCreditedBetween(UUID accountId, Instant from, Instant to);
}
