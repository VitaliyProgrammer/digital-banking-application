package io.github.vitaliyprogrammer.banking.identity.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class InvalidEmailConfirmationTokenException extends ApplicationException {

    public InvalidEmailConfirmationTokenException() {
        super(HttpStatus.BAD_REQUEST, "invalid-email-confirmation-token",
                "This link is invalid or has expired. Log in and ask for a new one");
    }
}
