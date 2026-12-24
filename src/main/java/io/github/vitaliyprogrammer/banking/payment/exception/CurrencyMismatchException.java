package io.github.vitaliyprogrammer.banking.payment.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

/** Money changes its currency only in an exchange: both sides of a transfer or a bill must share one. */
public class CurrencyMismatchException extends ApplicationException {

    public CurrencyMismatchException() {
        super(HttpStatus.UNPROCESSABLE_CONTENT, "currency-mismatch", "Both sides must be in the same currency");
    }
}
