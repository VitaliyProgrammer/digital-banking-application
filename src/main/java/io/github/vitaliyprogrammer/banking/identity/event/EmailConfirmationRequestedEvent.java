package io.github.vitaliyprogrammer.banking.identity.event;

/** In-process only, like {@link PasswordResetRequestedEvent}: it carries the raw token. */
public record EmailConfirmationRequestedEvent(
        String email,
        String firstName,
        String rawToken
) {
}
