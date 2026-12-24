package io.github.vitaliyprogrammer.banking.payment.dto.response;

import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.payment.entity.Provider;
import io.github.vitaliyprogrammer.banking.payment.entity.status.ProviderCategory;
import java.util.UUID;

public record ProviderResponseDto(
        UUID id,
        String code,
        String name,
        ProviderCategory category,
        /* The card that pays must be in the same currency. */
        Currency currency,
        /* Pays any company: the bill carries its name in companyName. */
        boolean namedByClient
) {

    public static ProviderResponseDto from(Provider provider) {
        return new ProviderResponseDto(provider.getId(), provider.getCode(), provider.getName(), provider.getCategory(),
                provider.getCurrency(), provider.isNamedByClient());
    }
}
