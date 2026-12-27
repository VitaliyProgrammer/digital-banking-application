package io.github.vitaliyprogrammer.banking.identity.configuration;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Bound from "banking.registration.*". */
@Validated
@ConfigurationProperties(prefix = "banking.registration")
public record RegistrationProperties(
        /* From one IP address in the window. Every registration sends an email to an address nobody has checked yet. */
        @Min(1)
        int maxRequestsPerIp,

        @NotNull
        Duration requestWindow
) {
}
