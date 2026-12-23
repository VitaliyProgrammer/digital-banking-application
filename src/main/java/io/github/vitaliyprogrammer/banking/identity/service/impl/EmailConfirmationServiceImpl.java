package io.github.vitaliyprogrammer.banking.identity.service.impl;

import io.github.vitaliyprogrammer.banking.common.attempt.AttemptCounter;
import io.github.vitaliyprogrammer.banking.identity.configuration.EmailConfirmationProperties;
import io.github.vitaliyprogrammer.banking.identity.entity.EmailConfirmationToken;
import io.github.vitaliyprogrammer.banking.identity.entity.User;
import io.github.vitaliyprogrammer.banking.identity.event.EmailConfirmationRequestedEvent;
import io.github.vitaliyprogrammer.banking.identity.exception.InvalidEmailConfirmationTokenException;
import io.github.vitaliyprogrammer.banking.identity.exception.TooManyConfirmationEmailsException;
import io.github.vitaliyprogrammer.banking.identity.exception.UserNotFoundException;
import io.github.vitaliyprogrammer.banking.identity.repository.EmailConfirmationTokenRepository;
import io.github.vitaliyprogrammer.banking.identity.repository.UserRepository;
import io.github.vitaliyprogrammer.banking.identity.service.EmailConfirmationService;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailConfirmationServiceImpl implements EmailConfirmationService {

    private static final String REQUESTS_KEY_PREFIX = "email-confirmation:requests:";

    private final UserRepository userRepository;

    private final EmailConfirmationTokenRepository emailConfirmationTokenRepository;

    private final AttemptCounter attemptCounter;

    private final ApplicationEventPublisher eventPublisher;

    private final EmailConfirmationProperties properties;

    private final Clock clock;

    @Override
    @Transactional
    public void sendLink(User user) {

        Instant now = clock.instant();
        String rawToken = LinkTokens.generate();

        emailConfirmationTokenRepository.save(EmailConfirmationToken.issue(
                user.getId(), LinkTokens.hash(rawToken), now.plus(properties.tokenTtl()), now));

        eventPublisher.publishEvent(
                new EmailConfirmationRequestedEvent(user.getEmail(), user.getFirstName(), rawToken));
    }

    @Override
    @Transactional
    public void resendLink(UUID userId) {

        User user = userRepository.findById(userId).orElseThrow(UserNotFoundException::new);
        if (user.isEmailConfirmed()) {
            return;
        }

        // Unlike "forgot password", the client is logged in, so telling them about the limit reveals nothing.
        if (attemptCounter.increment(REQUESTS_KEY_PREFIX + userId, properties.requestWindow())
                > properties.maxRequests()) {
            throw new TooManyConfirmationEmailsException();
        }

        sendLink(user);
    }

    @Override
    @Transactional
    public void confirm(String rawToken) {

        Instant now = clock.instant();
        User user = emailConfirmationTokenRepository.findByTokenHash(LinkTokens.hash(rawToken))
                .filter(token -> !token.isExpired(now))
                .flatMap(token -> userRepository.findById(token.getUserId()))
                .orElseThrow(InvalidEmailConfirmationTokenException::new);

        user.confirmEmail(now);
        log.info("Email of {} confirmed", user.getId());
    }
}
