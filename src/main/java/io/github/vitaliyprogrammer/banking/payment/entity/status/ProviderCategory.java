package io.github.vitaliyprogrammer.banking.payment.entity.status;

public enum ProviderCategory {
    ELECTRICITY,
    WATER,
    GAS,
    HEATING,
    INTERNET,
    TV,
    WASTE,

    /** Installing, checking and servicing the meters, not the water or the power they count. */
    METERS,

    /** Any other service of a home. The client names the service and the company, see Payment.serviceName. */
    OTHER,

    MOBILE
}
