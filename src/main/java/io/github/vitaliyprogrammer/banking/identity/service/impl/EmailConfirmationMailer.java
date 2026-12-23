package io.github.vitaliyprogrammer.banking.identity.service.impl;

import io.github.vitaliyprogrammer.banking.identity.configuration.EmailConfirmationProperties;
import io.github.vitaliyprogrammer.banking.identity.event.EmailConfirmationRequestedEvent;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** After commit and on its own thread: a slow mail server never holds up a registration. */
@Component
@RequiredArgsConstructor
public class EmailConfirmationMailer {

    private final AccountMailSender mailSender;

    private final EmailConfirmationProperties properties;

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendConfirmationLink(EmailConfirmationRequestedEvent event) {

        String link = properties.linkBase() + "?token=" + URLEncoder.encode(event.rawToken(), StandardCharsets.UTF_8);

        mailSender.send(properties.mailFrom(), event.email(), "Підтвердіть пошту",
                "Вітаємо, " + event.firstName() + "!\n\n"
                        + "Щоб підтвердити цю адресу, відкрийте посилання (діє "
                        + properties.tokenTtl().toHours() + " год):\n"
                        + link + "\n\n"
                        + "Після цього ви зможете переказувати гроші та оплачувати рахунки.\n\n"
                        + "Якщо ви не відкривали рахунок у Taborovets Universal Bank, просто проігноруйте цей лист.");
    }
}
