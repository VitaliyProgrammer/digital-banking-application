package io.github.vitaliyprogrammer.banking.identity.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UuidGenerator;

/** A "confirm your email" link, valid until it expires. Holds the token's hash, never the token. */
@Entity
@Table(name = "email_confirmation_tokens")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EmailConfirmationToken {

    @Id
    @GeneratedValue
    @UuidGenerator(style = UuidGenerator.Style.VERSION_7)
    private UUID id;

    private UUID userId;

    private String tokenHash;

    private Instant expiresAt;

    private Instant createdAt;

    public static EmailConfirmationToken issue(UUID userId, String tokenHash, Instant expiresAt, Instant now) {
        EmailConfirmationToken token = new EmailConfirmationToken();
        token.userId = userId;
        token.tokenHash = tokenHash;
        token.expiresAt = expiresAt;
        token.createdAt = now;
        return token;
    }

    public boolean isExpired(Instant now) {
        return !now.isBefore(expiresAt);
    }
}
