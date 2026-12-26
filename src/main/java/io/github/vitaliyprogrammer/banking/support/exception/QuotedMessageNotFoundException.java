package io.github.vitaliyprogrammer.banking.support.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

/** Also for a message of another ticket: its existence is not revealed. */
public class QuotedMessageNotFoundException extends ApplicationException {

    public QuotedMessageNotFoundException() {
        super(HttpStatus.NOT_FOUND, "quoted-message-not-found", "The message being answered is not in this ticket");
    }
}
