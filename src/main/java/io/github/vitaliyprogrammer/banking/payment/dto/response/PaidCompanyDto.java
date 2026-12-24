package io.github.vitaliyprogrammer.banking.payment.dto.response;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;

/** A company the client typed in an earlier bill, offered the next time. */
public record PaidCompanyDto(
        ProviderCategory category,
        Currency currency,
        /* Only for OTHER. */
        String serviceName,
        String companyName
) {
}
