package io.github.vitaliyprogrammer.banking.payment.dto.response;

import io.github.vitaliyprogrammer.banking.payment.entity.Payment;

/** The home of the client's last bill, to start the next one from. All fields are null before the first bill. */
public record PaidHomeDto(
        String city,
        /* Street and house. */
        String address,
        /* Null for a private house too. */
        String apartment,
        String accountNumber
) {

    public static final PaidHomeDto NONE = new PaidHomeDto(null, null, null, null);

    public static PaidHomeDto from(Payment payment) {
        return new PaidHomeDto(payment.getPayerCity(), payment.getPayerStreet(), payment.getPayerApartment(),
                payment.getProviderAccountNumber());
    }
}
