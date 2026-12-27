package io.github.vitaliyprogrammer.banking.identity.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class TooManyRequestsFromIpException extends ApplicationException {

    public TooManyRequestsFromIpException() {
        super(HttpStatus.TOO_MANY_REQUESTS, "too-many-requests-from-network",
                "Too many requests from your network. Try again in an hour");
    }
}
