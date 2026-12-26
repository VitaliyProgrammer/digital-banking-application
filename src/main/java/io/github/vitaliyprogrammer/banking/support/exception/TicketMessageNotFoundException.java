package io.github.vitaliyprogrammer.banking.support.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

/** Also for a message of another ticket: its existence is not revealed. */
public class TicketMessageNotFoundException extends ApplicationException {

    public TicketMessageNotFoundException() {
        super(HttpStatus.NOT_FOUND, "ticket-message-not-found", "There is no such message in this ticket");
    }
}
