package io.github.vitaliyprogrammer.banking.support.configuration;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Bound from "banking.support.*". */
@Validated
@ConfigurationProperties(prefix = "banking.support")
public record SupportProperties(
        /* How long the client has to answer "is it resolved?" before the ticket closes by itself. */
        @NotNull
        Duration answerTime
) {
}
