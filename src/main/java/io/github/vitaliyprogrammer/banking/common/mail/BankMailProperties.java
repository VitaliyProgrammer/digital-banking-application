package io.github.vitaliyprogrammer.banking.common.mail;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/** Bound from "banking.mail.*". The server itself is under "spring.mail.*". */
@Validated
@ConfigurationProperties(prefix = "banking.mail")
public record BankMailProperties(
        /* The sender of every email, e.g. "Taborovets Universal Bank <no-reply@digital-bank.local>". */
        @NotBlank
        String from,

        /* Addresses here are never written to: test clients whose mailboxes do not exist. */
        @DefaultValue
        List<String> skipDomains
) {
}
