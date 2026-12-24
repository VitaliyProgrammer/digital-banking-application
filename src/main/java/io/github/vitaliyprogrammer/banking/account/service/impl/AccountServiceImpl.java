package io.github.vitaliyprogrammer.banking.account.service.impl;

import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountReferenceDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.AccountResponseDto;
import io.github.vitaliyprogrammer.banking.account.dto.response.StatementEntryResponseDto;
import io.github.vitaliyprogrammer.banking.account.entity.Account;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountStatus;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.exception.AccountAlreadyExistsException;
import io.github.vitaliyprogrammer.banking.account.exception.AccountNotFoundException;
import io.github.vitaliyprogrammer.banking.account.exception.CreditLineAlreadyExistsException;
import io.github.vitaliyprogrammer.banking.account.exception.CreditLineNotFoundException;
import io.github.vitaliyprogrammer.banking.account.repository.AccountRepository;
import io.github.vitaliyprogrammer.banking.account.repository.LedgerEntryRepository;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.common.dto.PageResponseDto;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountServiceImpl implements AccountService {

    /** Current accounts: money is paid from them and to them, personal or a sole proprietor's. */
    private static final List<AccountType> CURRENT_TYPES = List.of(AccountType.CLIENT, AccountType.BUSINESS);

    private final AccountRepository accountRepository;

    private final LedgerEntryRepository ledgerEntryRepository;

    private final IbanGenerator ibanGenerator;

    private final Clock clock;

    @Override
    @Transactional
    public AccountResponseDto open(UUID ownerId, OpenAccountRequestDto request) {

        // No unique index guards this any more (every card has an account of its own), so requests take turns.
        accountRepository.lockAccountsOf(ownerId);

        return openOnce(ownerId, request.currency(), AccountType.CLIENT,
                Account.openClientAccount(ownerId, ibanGenerator.generate(), request.currency(), clock.instant()));
    }

    @Override
    @Transactional
    public AccountResponseDto openSavings(UUID ownerId, Currency currency) {

        return openOnce(ownerId, currency, AccountType.SAVINGS,
                Account.openSavingsAccount(ownerId, ibanGenerator.generate(), currency, clock.instant()));
    }

    @Override
    @Transactional
    public AccountResponseDto openBusinessAccount(UUID ownerId) {

        return openOnce(ownerId, Currency.UAH, AccountType.BUSINESS,
                Account.openBusinessAccount(ownerId, ibanGenerator.generate(), clock.instant()));
    }

    @Override
    @Transactional
    public AccountResponseDto openTaxReserveAccount(UUID ownerId) {

        return openOnce(ownerId, Currency.UAH, AccountType.TAX_RESERVE,
                Account.openTaxReserveAccount(ownerId, ibanGenerator.generate(), clock.instant()));
    }

    @Override
    @Transactional
    public Optional<AccountReferenceDto> getAccountForCard(UUID ownerId, AccountType type, Currency currency,
                                                           Set<UUID> taken) {

        accountRepository.lockAccountsOf(ownerId);

        return accountRepository.findAllByOwnerIdOrderByCreatedAt(ownerId).stream()
                .filter(account -> account.getType() == type && account.getCurrency() == currency)
                .filter(account -> account.getStatus() == AccountStatus.ACTIVE && !taken.contains(account.getId()))
                .findFirst()
                .or(() -> type == AccountType.CLIENT
                        ? Optional.of(accountRepository.saveAndFlush(Account.openClientAccount(
                                ownerId, ibanGenerator.generate(), currency, clock.instant())))
                        : Optional.empty())
                .map(AccountReferenceDto::from);
    }

    @Override
    @Transactional
    public AccountResponseDto grantCreditLimit(UUID ownerId, UUID accountId, BigDecimal creditLimit) {

        if (accountRepository.findByOwnerIdAndCreditLimitIsNotNull(ownerId).isPresent()) {
            throw new CreditLineAlreadyExistsException();
        }

        Account account = accountRepository.findByIdAndOwnerIdAndType(accountId, ownerId, AccountType.CLIENT)
                .orElseThrow(AccountNotFoundException::new);
        account.grantCreditLimit(creditLimit);
        return AccountResponseDto.from(account);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccountResponseDto> getAccounts(UUID ownerId) {

        return accountRepository.findAllByOwnerIdOrderByCreatedAt(ownerId).stream()
                .map(AccountResponseDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AccountResponseDto getAccount(UUID ownerId, UUID accountId) {

        return AccountResponseDto.from(findOwnedAccount(ownerId, accountId));
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<StatementEntryResponseDto> getStatement(UUID ownerId, UUID accountId, int page, int size) {

        Account account = findOwnedAccount(ownerId, accountId);

        return PageResponseDto.from(
                ledgerEntryRepository.findStatement(account.getId(), PageRequest.of(page, size)),
                StatementEntryResponseDto::from);
    }

    @Override
    @Transactional(readOnly = true)
    public AccountReferenceDto getOwnedAccountReference(UUID ownerId, UUID accountId) {

        return accountRepository.findByIdAndOwnerIdAndTypeIn(accountId, ownerId, CURRENT_TYPES)
                .map(AccountReferenceDto::from)
                .orElseThrow(AccountNotFoundException::new);
    }

    @Override
    @Transactional(readOnly = true)
    public AccountReferenceDto getOwnedSavingsReference(UUID ownerId, UUID accountId) {

        return findOwnedAccount(ownerId, accountId, AccountType.SAVINGS);
    }

    @Override
    @Transactional(readOnly = true)
    public AccountReferenceDto getCreditAccountReference(UUID ownerId) {

        return AccountReferenceDto.from(findCreditAccount(ownerId));
    }

    @Override
    @Transactional(readOnly = true)
    public AccountResponseDto getCreditAccount(UUID ownerId) {

        return AccountResponseDto.from(findCreditAccount(ownerId));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AccountReferenceDto> findClientAccountByNumber(String number) {

        return accountRepository.findByNumberAndTypeIn(number, CURRENT_TYPES)
                .map(AccountReferenceDto::from);
    }

    @Override
    @Transactional(readOnly = true)
    public AccountReferenceDto getAccountReference(UUID accountId) {

        return accountRepository.findById(accountId)
                .filter(Account::isClientOwned)
                .map(AccountReferenceDto::from)
                .orElseThrow(AccountNotFoundException::new);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccountReferenceDto> getActiveSavingsAccounts() {

        return accountRepository.findAllByTypeAndStatus(AccountType.SAVINGS, AccountStatus.ACTIVE).stream()
                .map(AccountReferenceDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccountReferenceDto> getActiveCreditAccounts() {

        return accountRepository.findAllByCreditLimitIsNotNullAndStatus(AccountStatus.ACTIVE).stream()
                .map(AccountReferenceDto::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getBalanceAt(UUID accountId, Instant moment) {

        return ledgerEntryRepository.findBalanceAt(accountId, moment).orElse(BigDecimal.ZERO);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getIncome(UUID ownerId, UUID accountId, Instant since) {

        return ledgerEntryRepository.sumIncome(accountId, ownerId, since);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getCreditedSince(UUID accountId, Instant since) {

        return ledgerEntryRepository.sumCreditedSince(accountId, since);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getCreditedBetween(UUID accountId, Instant from, Instant to) {

        return ledgerEntryRepository.sumCreditedBetween(accountId, from, to);
    }

    private Account findCreditAccount(UUID ownerId) {

        return accountRepository.findByOwnerIdAndCreditLimitIsNotNull(ownerId)
                .orElseThrow(CreditLineNotFoundException::new);
    }

    /**
     * One account of each type per currency: a current UAH account and a UAH savings jar can live side by side.
     * More current accounts come only with cards, see {@link #getAccountForCard}.
     */
    private AccountResponseDto openOnce(UUID ownerId, Currency currency, AccountType type, Account account) {

        if (accountRepository.existsByOwnerIdAndCurrencyAndType(ownerId, currency, type)) {
            throw new AccountAlreadyExistsException(currency);
        }

        try {
            return AccountResponseDto.from(accountRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException e) {
            // Two parallel requests for the same currency: the partial unique index lets only one in.
            throw new AccountAlreadyExistsException(currency);
        }
    }

    /** Ownership is part of the query: someone else's account is simply "not found". */
    private Account findOwnedAccount(UUID ownerId, UUID accountId) {

        return accountRepository.findByIdAndOwnerId(accountId, ownerId)
                .orElseThrow(AccountNotFoundException::new);
    }

    private AccountReferenceDto findOwnedAccount(UUID ownerId, UUID accountId, AccountType type) {

        return accountRepository.findByIdAndOwnerIdAndType(accountId, ownerId, type)
                .map(AccountReferenceDto::from)
                .orElseThrow(AccountNotFoundException::new);
    }
}
