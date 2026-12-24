package io.github.vitaliyprogrammer.banking.payment.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

/** An OTHER bill has no company of its own in the bank's list, so the client says what is paid and to whom. */
public class ServiceNameRequiredException extends ApplicationException {

    public ServiceNameRequiredException() {
        super(HttpStatus.UNPROCESSABLE_CONTENT, "service-name-required", "Say what you are paying for and which company gets the money");
    }
}
