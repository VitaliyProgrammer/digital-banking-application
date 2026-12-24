package io.github.vitaliyprogrammer.banking.card.dto.request;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.card.entity.status.CardType;
import jakarta.validation.constraints.NotNull;

/** The bank chooses the account itself: every card has its own. */
public record IssueCardRequestDto(
        @NotNull
        CardType type,

        @NotNull
        Currency currency
) {
}
