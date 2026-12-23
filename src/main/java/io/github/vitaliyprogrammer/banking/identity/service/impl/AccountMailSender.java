package io.github.vitaliyprogrammer.banking.identity.service.impl;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

/**
 * Sends the emails about the client's account. A mail server that fails for a moment (a timeout, a dropped
 * connection) gets two more tries. "Пароль змінено" is a security warning: losing it to one slow answer would be
 * wrong. After that the email is only logged: a link can simply be asked for again.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AccountMailSender {

    private static final int MAX_ATTEMPTS = 3;

    /** Grows with each try: 0.5 s, then 1 s. Short, because this runs on the shared async pool. */
    private static final Duration RETRY_PAUSE = Duration.ofMillis(500);

    private final JavaMailSender mailSender;

    public void send(String from, String to, String subject, String text) {

        MimeMessage message;
        try {
            message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text);
        } catch (MessagingException e) {
            log.warn("Account email \"{}\" could not be built: {}", subject, e.getMessage());
            return;
        }

        for (int attempt = 1; ; attempt++) {
            try {
                mailSender.send(message);
                log.info("Account email \"{}\" sent", subject);
                return;
            } catch (MailException e) {
                if (attempt == MAX_ATTEMPTS) {
                    log.warn("Account email \"{}\" was not sent after {} attempts: {}", subject, attempt,
                            e.getMessage());
                    return;
                }
                log.info("Account email \"{}\" failed (attempt {}), trying again: {}", subject, attempt,
                        e.getMessage());
                if (!pause(RETRY_PAUSE.multipliedBy(attempt))) {
                    return;
                }
            }
        }
    }

    /** False when the application is shutting down: then stop trying and let the thread end. */
    private static boolean pause(Duration duration) {

        try {
            Thread.sleep(duration);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
