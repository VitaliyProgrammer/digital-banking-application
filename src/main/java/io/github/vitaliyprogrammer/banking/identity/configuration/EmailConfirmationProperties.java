package io.github.vitaliyprogrammer.banking.identity.configuration;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Bound from "banking.email-confirmation.*". */
@Validated
@ConfigurationProperties(prefix = "banking.email-confirmation")
public record EmailConfirmationProperties(
        /* How long a link in the email works. */
        @NotNull
        Duration tokenTtl,

        /* The page the link opens; the token is added as ?token=... */
        @NotBlank
        String linkBase,

        @NotBlank
        String mailFrom,

        /* How many times a client may ask for the email again in the window. */
        @Min(1)
        int maxRequests,

        @NotNull
        Duration requestWindow
) {
}
