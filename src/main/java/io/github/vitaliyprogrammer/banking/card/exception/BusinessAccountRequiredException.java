package io.github.vitaliyprogrammer.banking.card.exception;

import io.github.vitaliyprogrammer.banking.common.exception.ApplicationException;
import org.springframework.http.HttpStatus;

public class BusinessAccountRequiredException extends ApplicationException {

    public BusinessAccountRequiredException() {
        super(HttpStatus.UNPROCESSABLE_CONTENT, "business-card-needs-business-account",
                "A BUSINESS card goes on a sole proprietor''s business account");
    }
}
