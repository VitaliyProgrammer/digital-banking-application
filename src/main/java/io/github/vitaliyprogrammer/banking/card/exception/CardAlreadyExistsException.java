package io.github.vitaliyprogrammer.banking.card.exception;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.card.entity.status.CardType;
import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class CardAlreadyExistsException extends ApplicationException {

    public CardAlreadyExistsException(CardType type, Currency currency) {
        super(HttpStatus.CONFLICT, "card-already-exists", "You already have an open {0} card in {1}", type, currency);
    }
}
