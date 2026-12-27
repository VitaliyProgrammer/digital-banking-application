package io.github.vitaliyprogrammer.banking.identity.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class TooManyPasswordResetRequestsException extends ApplicationException {

    public TooManyPasswordResetRequestsException() {
        super(HttpStatus.TOO_MANY_REQUESTS, "too-many-password-reset-requests",
                "Too many requests from your network. Try again in an hour");
    }
}
