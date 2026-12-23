package io.github.vitaliyprogrammer.banking.identity.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class EmailNotConfirmedException extends ApplicationException {

    public EmailNotConfirmedException() {
        super(HttpStatus.FORBIDDEN, "email-not-confirmed", "Confirm your email first: open the link we have sent you");
    }
}
