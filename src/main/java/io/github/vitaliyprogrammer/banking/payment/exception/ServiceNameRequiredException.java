package io.github.vitaliyprogrammer.banking.payment.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

/** The company is not in the bank's list, so the client says who is paid, and for an OTHER bill also for what. */
public class ServiceNameRequiredException extends ApplicationException {

    public ServiceNameRequiredException() {
        super(HttpStatus.UNPROCESSABLE_CONTENT, "service-name-required", "Say what you are paying for and which company gets the money");
    }
}
