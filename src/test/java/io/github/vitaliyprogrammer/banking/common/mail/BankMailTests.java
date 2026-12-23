package io.github.vitaliyprogrammer.banking.common.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.mail.Message.RecipientType;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;

@ExtendWith(MockitoExtension.class)
class BankMailTests {

    @Mock
    private JavaMailSender mailSender;

    private BankMail bankMail;

    @BeforeEach
    void setUp() {
        bankMail = new BankMail(mailSender,
                new BankMailProperties("Taborovets Universal Bank <bank@gmail.com>", List.of("bank.local", "bank.test")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"olena@gmail.com", "olena@ukr.net", "olena@notbank.local"})
    void writesToAnyRealMailbox(String address) throws Exception {
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage((Session) null));

        bankMail.send(address, "Відновлення пароля", "Посилання");

        ArgumentCaptor<MimeMessage> sent = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(sent.capture());
        assertThat(sent.getValue().getRecipients(RecipientType.TO)).containsExactly(new InternetAddress(address));
        assertThat(sent.getValue().getFrom()[0]).hasToString("Taborovets Universal Bank <bank@gmail.com>");
    }

    @ParameterizedTest
    @ValueSource(strings = {"client-1@bank.local", "test@BANK.TEST"})
    void neverWritesToMadeUpClients(String address) {
        bankMail.send(address, "Відновлення пароля", "Посилання");

        verify(mailSender, never()).send(any(MimeMessage.class));
    }
}
