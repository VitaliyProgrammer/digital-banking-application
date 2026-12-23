package io.github.vitaliyprogrammer.banking.common.mail;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.mail.MailException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

/**
 * Every email of the bank leaves from here: one sender address, one place that knows whom not to write to.
 * Makes one try and throws {@link MailException}; whether to try again is the caller's decision.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BankMail {

    private final JavaMailSender mailSender;

    private final BankMailProperties properties;

    public void send(String to, String subject, String text) throws MailException {

        send(to, subject, text, null, null);
    }

    public void sendWithPdf(String to, String subject, String text, String fileName, byte[] pdf) throws MailException {

        send(to, subject, text, fileName, pdf);
    }

    private void send(String to, String subject, String text, String fileName, byte[] pdf) {

        if (isSkipped(to)) {
            log.info("Email \"{}\" not sent: the address is in a skipped test domain", subject);
            return;
        }

        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, pdf != null, "UTF-8");
            helper.setFrom(properties.from());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text);
            if (pdf != null) {
                helper.addAttachment(fileName, new ByteArrayResource(pdf), MediaType.APPLICATION_PDF_VALUE);
            }
        } catch (MessagingException e) {
            throw new MailPreparationException(e);
        }

        mailSender.send(message);
    }

    /** A real mail server answers a letter to a mailbox that does not exist with a bounce, and blocks for many. */
    private boolean isSkipped(String address) {

        String domain = address.substring(address.lastIndexOf('@') + 1);
        return properties.skipDomains().stream().anyMatch(domain::equalsIgnoreCase);
    }
}
