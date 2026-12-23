package io.github.vitaliyprogrammer.banking.account.dto.response;

import io.github.vitaliyprogrammer.banking.account.entity.Account;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountStatus;
import io.github.vitaliyprogrammer.banking.account.entity.status.AccountType;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

public record AccountResponseDto(
        UUID id,
        String number,
        Currency currency,
        /* CLIENT for a current account, SAVINGS for a savings jar, BUSINESS and TAX_RESERVE for a sole proprietor. */
        AccountType type,
        AccountStatus status,
        /* Below zero on a credit line: that is the debt. */
        BigDecimal balance,
        /* Only on a credit line, otherwise null. */
        BigDecimal creditLimit,
        Instant createdAt
) {

    /** The ledger keeps 4 decimal places for future interest calculations; clients see kopiyky/cents. */
    public static AccountResponseDto from(Account account) {
        return new AccountResponseDto(
                account.getId(),
                account.getNumber(),
                account.getCurrency(),
                account.getType(),
                account.getStatus(),
                account.getBalance().setScale(2, RoundingMode.HALF_EVEN),
                account.getCreditLimit() != null ? account.getCreditLimit().setScale(2, RoundingMode.HALF_EVEN) : null,
                account.getCreatedAt());
    }
}
