package io.github.vitaliyprogrammer.banking.identity.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class TooManyConfirmationEmailsException extends ApplicationException {

    public TooManyConfirmationEmailsException() {
        super(HttpStatus.TOO_MANY_REQUESTS, "too-many-confirmation-emails",
                "We have already sent several emails. Check the spam folder or try again in an hour");
    }
}
