package io.github.vitaliyprogrammer.banking.identity.service;

import io.github.vitaliyprogrammer.banking.identity.entity.User;
import java.util.UUID;

public interface EmailConfirmationService {

    /** Emails the first link, as a part of the registration. */
    void sendLink(User user);

    /** Emails another link when the client asks for it. Does nothing if the email is already confirmed. */
    void resendLink(UUID userId);

    /** Confirms the email with the token from the link. Opening the link twice is not an error. */
    void confirm(String rawToken);
}
