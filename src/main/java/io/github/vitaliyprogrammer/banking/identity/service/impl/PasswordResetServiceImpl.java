package io.github.vitaliyprogrammer.banking.identity.service.impl;

import io.github.vitaliyprogrammer.banking.common.attempt.AttemptCounter;
import io.github.vitaliyprogrammer.banking.identity.configuration.PasswordResetProperties;
import io.github.vitaliyprogrammer.banking.identity.dto.request.PasswordResetConfirmRequestDto;
import io.github.vitaliyprogrammer.banking.identity.entity.PasswordResetToken;
import io.github.vitaliyprogrammer.banking.identity.entity.User;
import io.github.vitaliyprogrammer.banking.identity.event.PasswordChangedEvent;
import io.github.vitaliyprogrammer.banking.identity.event.PasswordResetRequestedEvent;
import io.github.vitaliyprogrammer.banking.identity.exception.InvalidPasswordResetTokenException;
import io.github.vitaliyprogrammer.banking.identity.exception.TooManyPasswordResetRequestsException;
import io.github.vitaliyprogrammer.banking.identity.repository.PasswordResetTokenRepository;
import io.github.vitaliyprogrammer.banking.identity.repository.UserRepository;
import io.github.vitaliyprogrammer.banking.identity.service.PasswordResetService;
import io.github.vitaliyprogrammer.banking.identity.service.RefreshTokenService;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * "Forgot password", the way a bank must do it:
 * <ul>
 *   <li>the same answer for every address, so the form never reveals who has an account;</li>
 *   <li>256 random bits per link, only their SHA-256 in the database, 30 minutes, one use;</li>
 *   <li>a new request makes older links useless; a used link ends every session of the user;</li>
 *   <li>the email leaves after commit and on its own thread (see {@link PasswordResetMailer}).</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetServiceImpl implements PasswordResetService {

    private static final String REQUESTS_KEY_PREFIX = "password-reset:requests:";

    private static final String IP_REQUESTS_KEY_PREFIX = "password-reset:ip-requests:";

    private final UserRepository userRepository;

    private final PasswordResetTokenRepository passwordResetTokenRepository;

    private final RefreshTokenService refreshTokenService;

    private final PasswordEncoder passwordEncoder;

    private final AttemptCounter attemptCounter;

    private final ApplicationEventPublisher eventPublisher;

    private final PasswordResetProperties properties;

    private final Clock clock;

    /**
     * Every "no" is silent: an unknown address, a blocked client, too many requests. Saying which would turn
     * this form into a way to check who banks here. Only the limit per IP address is said aloud: it counts every
     * request alike, so it reveals nothing, and an honest client learns why no email comes.
     */
    @Override
    @Transactional
    public void requestReset(String email, String clientIp) {

        // First: a refused request must not use up the limit of the address it names.
        if (attemptCounter.increment(IP_REQUESTS_KEY_PREFIX + clientIp, properties.requestWindow())
                > properties.maxRequestsPerIp()) {
            throw new TooManyPasswordResetRequestsException();
        }

        String normalized = email.strip().toLowerCase(Locale.ROOT);

        if (attemptCounter.increment(REQUESTS_KEY_PREFIX + normalized, properties.requestWindow())
                > properties.maxRequests()) {
            log.warn("Password reset requests for one address over the limit; ignored");
            return;
        }

        User user = userRepository.findByEmail(normalized).filter(candidate -> !candidate.isBlocked()).orElse(null);
        if (user == null) {
            return;
        }

        Instant now = clock.instant();
        passwordResetTokenRepository.invalidateUnused(user.getId(), now);

        String rawToken = LinkTokens.generate();
        passwordResetTokenRepository.save(
                PasswordResetToken.issue(user.getId(), LinkTokens.hash(rawToken), now.plus(properties.tokenTtl()), now));

        eventPublisher.publishEvent(new PasswordResetRequestedEvent(user.getEmail(), user.getFirstName(), rawToken));
    }

    @Override
    @Transactional
    public void resetPassword(PasswordResetConfirmRequestDto request) {

        Instant now = clock.instant();
        PasswordResetToken token = passwordResetTokenRepository.findByTokenHashForUpdate(LinkTokens.hash(request.token()))
                .filter(candidate -> candidate.isUsable(now))
                .orElseThrow(InvalidPasswordResetTokenException::new);

        User user = userRepository.findById(token.getUserId()).orElseThrow(InvalidPasswordResetTokenException::new);

        token.use(now);
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        // The link came from this mailbox, so the mailbox is theirs. This is also how the real owner of an address
        // gets back an account that somebody else registered with it.
        user.confirmEmail(now);
        // Whoever might have been in the account with the old password is out now.
        refreshTokenService.revokeAllSessions(user.getId());

        log.info("Password of {} reset through an emailed link", user.getId());
        eventPublisher.publishEvent(new PasswordChangedEvent(user.getEmail(), user.getFirstName()));
    }
}
