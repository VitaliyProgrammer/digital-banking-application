package io.github.vitaliyprogrammer.banking.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import io.github.vitaliyprogrammer.banking.IntegrationTest;
import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Proof tests for the email confirmation, end to end: a new client can top up at once, but money leaves only after
 * the link from the real email is opened.
 */
class EmailConfirmationIntegrationTests extends IntegrationTest {

    private static final String PASSWORD = "long-enough-password";

    private static final String LINK_SUBJECT = "Підтвердіть пошту";

    private static final Pattern LINK_TOKEN = Pattern.compile("[?&]token=([A-Za-z0-9_-]+)");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccountService accountService;

    private String email;

    private String accessToken;

    @BeforeEach
    void newClient() throws Exception {
        email = "confirm-" + UUID.randomUUID() + "@bank.local";
        send("/authentication/register", """
                {"email": "%s", "password": "%s", "firstName": "Olena", "lastName": "Demo"}
                """.formatted(email, PASSWORD))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.emailConfirmed").value(false));
        accessToken = JsonPath.read(bodyOf(send("/authentication/login", """
                {"email": "%s", "password": "%s"}
                """.formatted(email, PASSWORD))), "$.accessToken");
    }

    @Test
    void moneyLeavesOnlyAfterTheEmailedLinkIsOpened() throws Exception {
        String accountId = JsonPath.read(bodyOf(sendAuthorized("/accounts", "{\"currency\": \"UAH\"}")), "$.id");
        String recipientIban = recipientIban();

        sendAuthorized("/payments/top-up", "{\"accountId\": \"%s\", \"amount\": 500}".formatted(accountId))
                .andExpect(status().isCreated());
        transfer(accountId, recipientIban)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("email-not-confirmed"));

        String token = tokenFromEmail();
        confirm(token).andExpect(status().isNoContent());
        // A second click, or a page opened twice, is not an error.
        confirm(token).andExpect(status().isNoContent());

        mockMvc.perform(get("/users/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(jsonPath("$.emailConfirmed").value(true));
        transfer(accountId, recipientIban).andExpect(status().isCreated());
    }

    @Test
    void anExpiredOrInventedLinkConfirmsNothing() throws Exception {
        String token = tokenFromEmail();
        jdbcTemplate.update("UPDATE email_confirmation_tokens SET expires_at = now() - interval '1 minute' "
                + "WHERE user_id = (SELECT id FROM users WHERE email = ?)", email);

        confirm(token).andExpect(status().isBadRequest());
        confirm("invented").andExpect(status().isBadRequest());
        assertThat(isConfirmed()).isFalse();
    }

    @Test
    void theEmailCanBeAskedForAgainThreeTimesAnHour() throws Exception {
        for (int i = 0; i < 3; i++) {
            sendAuthorized("/users/me/email-confirmation", "").andExpect(status().isAccepted());
        }
        sendAuthorized("/users/me/email-confirmation", "").andExpect(status().isTooManyRequests());

        waitForEmails(4);
    }

    /** Whoever opens a reset link owns the mailbox, even if somebody else registered the account. */
    @Test
    void aPasswordResetConfirmsTheEmailToo() throws Exception {
        send("/authentication/password-reset", "{\"email\": \"%s\"}".formatted(email)).andExpect(status().isAccepted());
        for (int attempt = 0; attempt < 300 && mailServer.countTo(email, "Відновлення пароля") == 0; attempt++) {
            Thread.sleep(200);
        }

        send("/authentication/password-reset/confirm", "{\"token\": \"%s\", \"newPassword\": \"another-password-1\"}"
                .formatted(tokenIn(mailServer.latestTextTo(email, "Відновлення пароля"))))
                .andExpect(status().isNoContent());

        assertThat(isConfirmed()).isTrue();
    }

    private String recipientIban() {
        return accountService.open(createUser(), new OpenAccountRequestDto(Currency.UAH)).number();
    }

    private ResultActions transfer(String fromAccountId, String toIban) throws Exception {
        return sendAuthorized("/payments/transfers", """
                {"fromAccountId": "%s", "toAccountNumber": "%s", "amount": 100}
                """.formatted(fromAccountId, toIban));
    }

    private ResultActions confirm(String token) throws Exception {
        return send("/authentication/email-confirmation/confirm", "{\"token\": \"%s\"}".formatted(token));
    }

    private boolean isConfirmed() {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT email_confirmed_at IS NOT NULL FROM users WHERE email = ?", Boolean.class, email));
    }

    private String tokenFromEmail() throws InterruptedException {
        waitForEmails(1);
        return tokenIn(mailServer.latestTextTo(email, LINK_SUBJECT));
    }

    private static String tokenIn(String text) {
        Matcher link = LINK_TOKEN.matcher(text);
        assertThat(link.find()).as("a link in the email").isTrue();
        return link.group(1);
    }

    /** The email leaves on its own thread after commit, and a busy Docker may be slow to take it. */
    private void waitForEmails(int expected) throws InterruptedException {
        for (int attempt = 0; attempt < 300 && mailServer.countTo(email, LINK_SUBJECT) < expected; attempt++) {
            Thread.sleep(200);
        }
        assertThat(mailServer.countTo(email, LINK_SUBJECT)).isEqualTo(expected);
    }

    private ResultActions send(String path, String body) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions sendAuthorized(String path, String body) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body)
                .header("Authorization", "Bearer " + accessToken)
                .header("Idempotency-Key", UUID.randomUUID().toString()));
    }

    private static String bodyOf(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString();
    }
}
