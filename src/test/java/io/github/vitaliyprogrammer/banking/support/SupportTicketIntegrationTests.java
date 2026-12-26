package io.github.vitaliyprogrammer.banking.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.vitaliyprogrammer.banking.IntegrationTest;
import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.identity.repository.UserRepository;
import io.github.vitaliyprogrammer.banking.identity.service.AccessTokenService;
import io.github.vitaliyprogrammer.banking.support.dto.request.OpenTicketRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.request.TicketReadRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.request.TicketReplyRequestDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketDetailsResponseDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketMessageResponseDto;
import io.github.vitaliyprogrammer.banking.support.dto.response.TicketResponseDto;
import io.github.vitaliyprogrammer.banking.support.entity.status.TicketStatus;
import io.github.vitaliyprogrammer.banking.support.exception.InvalidTicketStateException;
import io.github.vitaliyprogrammer.banking.support.exception.NotTicketAssigneeException;
import io.github.vitaliyprogrammer.banking.support.exception.OwnTicketException;
import io.github.vitaliyprogrammer.banking.support.exception.TicketMessageNotFoundException;
import io.github.vitaliyprogrammer.banking.support.exception.TicketNotFoundException;
import io.github.vitaliyprogrammer.banking.support.service.SupportTicketService;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Proof tests for phase 9.3. A ticket goes OPEN → IN_PROGRESS → RESOLVED; exactly one of several employees
 * taking it at once wins; only that employee answers, resolves and sees the client's accounts;
 * a staff answer becomes an event for the client's notification; clients see only their own tickets.
 */
class SupportTicketIntegrationTests extends IntegrationTest {

    private static final TicketReplyRequestDto QUESTION =
            new TicketReplyRequestDto("Чи вирішено ваше питання?", null);

    @Autowired
    private SupportTicketService supportTicketService;

    @Autowired
    private AccountService accountService;

    @Autowired
    private AccessTokenService accessTokenService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MockMvc mockMvc;

    private UUID clientId;

    private UUID ticketId;

    @BeforeEach
    void clientAsksAQuestion() {
        clientId = createUser();
        ticketId = supportTicketService.open(clientId,
                new OpenTicketRequestDto("Не дійшов переказ", "Переказав 500 грн учора, отримувач не бачить")).ticket().id();
    }

    @Test
    void aTicketGoesThroughTheQueueToAnAnswerAndIsResolvedOnce() {
        assertThat(supportTicketService.getTickets(TicketStatus.OPEN, 0, 100).content())
                .extracting(TicketResponseDto::id).contains(ticketId);

        UUID support = createStaff("SUPPORT");
        supportTicketService.take(support, ticketId);
        supportTicketService.replyAsStaff(support, ticketId,
                new TicketReplyRequestDto("Переказ у дорозі, зарахування до 15:00", null));
        supportTicketService.replyAsClient(clientId, ticketId, new TicketReplyRequestDto("Дійшло, дякую!", null));
        supportTicketService.resolve(support, ticketId);

        TicketDetailsResponseDto ticket = supportTicketService.getMyTicket(clientId, ticketId);
        assertThat(ticket.ticket().status()).isEqualTo(TicketStatus.RESOLVED);
        assertThat(ticket.messages()).extracting(TicketMessageResponseDto::fromStaff)
                .containsExactly(false, true, false);

        // The staff answer and the resolution are events for the client's notifications.
        assertThat(jdbcTemplate.queryForList(
                "SELECT event_type FROM outbox_events WHERE aggregate_id = ? ORDER BY created_at", String.class, ticketId))
                .containsExactly("support.ticket.replied", "support.ticket.resolved");

        // Resolved is final: no more messages, no second resolution.
        assertThatThrownBy(() -> supportTicketService.replyAsClient(clientId, ticketId,
                new TicketReplyRequestDto("І ще одне питання", null)))
                .isInstanceOf(InvalidTicketStateException.class);
        assertThatThrownBy(() -> supportTicketService.resolve(support, ticketId))
                .isInstanceOf(InvalidTicketStateException.class);
    }

    @Test
    void ofSeveralEmployeesTakingTheSameTicketAtOnceExactlyOneWins() throws Exception {
        List<UUID> employees = List.of(createStaff("SUPPORT"), createStaff("SUPPORT"), createStaff("SUPPORT"),
                createStaff("ADMIN"), createStaff("SUPPORT"));

        List<Boolean> results = runConcurrently(employees.size(), i -> () -> {
            try {
                supportTicketService.take(employees.get(i), ticketId);
                return true;
            } catch (InvalidTicketStateException e) {
                return false;
            }
        });

        assertThat(results).filteredOn(Boolean::booleanValue).hasSize(1);
        UUID assignee = supportTicketService.getTicket(ticketId).ticket().assigneeId();
        assertThat(employees).contains(assignee);
    }

    @Test
    void onlyTheEmployeeWhoTookTheTicketAnswersItAndSeesTheClientsAccounts() {
        accountService.open(clientId, new OpenAccountRequestDto(Currency.UAH));
        UUID assignee = createStaff("SUPPORT");
        UUID colleague = createStaff("SUPPORT");
        supportTicketService.take(assignee, ticketId);

        assertThatThrownBy(() -> supportTicketService.replyAsStaff(colleague, ticketId,
                new TicketReplyRequestDto("Я теж допоможу", null)))
                .isInstanceOf(NotTicketAssigneeException.class);
        assertThatThrownBy(() -> supportTicketService.getClientView(colleague, ticketId))
                .isInstanceOf(NotTicketAssigneeException.class);

        assertThat(supportTicketService.getClientView(assignee, ticketId).accounts()).hasSize(1);
    }

    @Test
    void anEmployeeNeverHandlesTheirOwnTicketAndClientsSeeOnlyTheirOwn() {
        jdbcTemplate.update("UPDATE users SET role = 'SUPPORT' WHERE id = ?", clientId);
        assertThatThrownBy(() -> supportTicketService.take(clientId, ticketId))
                .isInstanceOf(OwnTicketException.class);

        UUID otherClient = createUser();
        assertThatThrownBy(() -> supportTicketService.getMyTicket(otherClient, ticketId))
                .isInstanceOf(TicketNotFoundException.class);
        assertThatThrownBy(() -> supportTicketService.replyAsClient(otherClient, ticketId,
                new TicketReplyRequestDto("Це не моє, але напишу", null)))
                .isInstanceOf(TicketNotFoundException.class);
    }

    @Test
    void aMessageAnswersACertainEarlierOneOfTheSameTicketOnly() {
        UUID question = supportTicketService.getMyTicket(clientId, ticketId).messages().getFirst().id();
        UUID support = createStaff("SUPPORT");
        supportTicketService.take(support, ticketId);
        supportTicketService.replyAsStaff(support, ticketId, new TicketReplyRequestDto("Перевіряємо", question));

        assertThat(supportTicketService.getMyTicket(clientId, ticketId).messages())
                .extracting(TicketMessageResponseDto::replyToId).containsExactly(null, question);

        UUID otherClient = createUser();
        UUID otherTicketId = supportTicketService.open(otherClient,
                new OpenTicketRequestDto("Інше питання", "Який курс?")).ticket().id();
        assertThatThrownBy(() -> supportTicketService.replyAsClient(otherClient, otherTicketId,
                new TicketReplyRequestDto("Чуже повідомлення", question)))
                .isInstanceOf(TicketMessageNotFoundException.class);
        assertThat(supportTicketService.getMyTicket(otherClient, otherTicketId).messages()).hasSize(1);
    }

    @Test
    void eachSideSeesHowFarTheOtherHasRead() {
        UUID question = supportTicketService.getMyTicket(clientId, ticketId).messages().getFirst().id();
        UUID support = createStaff("SUPPORT");
        supportTicketService.take(support, ticketId);

        // Neither a colleague nor taking the ticket marks anything: only reading it does.
        assertThatThrownBy(() -> supportTicketService.readAsStaff(createStaff("SUPPORT"), ticketId,
                new TicketReadRequestDto(question)))
                .isInstanceOf(NotTicketAssigneeException.class);
        assertThat(readMarks()).containsExactly(false);

        supportTicketService.readAsStaff(support, ticketId, new TicketReadRequestDto(question));
        supportTicketService.replyAsClient(clientId, ticketId, new TicketReplyRequestDto("І ще одне", null));
        UUID answer = supportTicketService.replyAsStaff(support, ticketId,
                new TicketReplyRequestDto("Перевіряємо", null)).messages().getLast().id();
        assertThat(readMarks()).containsExactly(true, false, false);

        supportTicketService.readAsClient(clientId, ticketId, new TicketReadRequestDto(answer));
        assertThat(readMarks()).containsExactly(true, false, true);

        // A late request about an older message takes nothing back.
        supportTicketService.readAsClient(clientId, ticketId, new TicketReadRequestDto(question));
        assertThat(readMarks()).containsExactly(true, false, true);

        assertThatThrownBy(() -> supportTicketService.readAsClient(createUser(), ticketId,
                new TicketReadRequestDto(answer)))
                .isInstanceOf(TicketNotFoundException.class);
    }

    @Test
    void theClientClosesTheTicketOnlyWhenAskedAndAnyOtherAnswerKeepsItOpen() {
        UUID support = createStaff("SUPPORT");
        supportTicketService.take(support, ticketId);
        assertThatThrownBy(() -> supportTicketService.confirmResolved(clientId, ticketId))
                .isInstanceOf(InvalidTicketStateException.class);

        supportTicketService.askIfResolved(support, ticketId, QUESTION);
        TicketResponseDto refused = supportTicketService.replyAsClient(clientId, ticketId,
                new TicketReplyRequestDto("Ні", null)).ticket();
        assertThat(refused.status()).isEqualTo(TicketStatus.IN_PROGRESS);
        assertThat(refused.closesAt()).isNull();
        assertThatThrownBy(() -> supportTicketService.confirmResolved(clientId, ticketId))
                .isInstanceOf(InvalidTicketStateException.class);

        supportTicketService.askIfResolved(support, ticketId, QUESTION);
        assertThatThrownBy(() -> supportTicketService.confirmResolved(createUser(), ticketId))
                .isInstanceOf(TicketNotFoundException.class);
        assertThat(supportTicketService.confirmResolved(clientId, ticketId).ticket().status())
                .isEqualTo(TicketStatus.RESOLVED);
        assertThat(supportTicketService.getTickets(TicketStatus.RESOLVED, 0, 1).content())
                .extracting(TicketResponseDto::id).containsExactly(ticketId);
    }

    @Test
    void aTicketClosesByItselfOnlyWhenTheClientDidNotAnswerInTime() {
        UUID support = createStaff("SUPPORT");
        supportTicketService.take(support, ticketId);
        Instant closesAt = supportTicketService.askIfResolved(support, ticketId, QUESTION).ticket().closesAt();
        assertThat(closesAt).isAfter(Instant.now().plus(Duration.ofDays(2)));

        supportTicketService.closeUnanswered(closesAt.minusSeconds(1));
        assertThat(supportTicketService.getTicket(ticketId).ticket().status()).isEqualTo(TicketStatus.IN_PROGRESS);

        supportTicketService.closeUnanswered(closesAt.plusSeconds(1));
        assertThat(supportTicketService.getTicket(ticketId).ticket().status()).isEqualTo(TicketStatus.RESOLVED);
        assertThat(jdbcTemplate.queryForList(
                "SELECT event_type FROM outbox_events WHERE aggregate_id = ? ORDER BY created_at", String.class, ticketId))
                .containsExactly("support.ticket.replied", "support.ticket.resolved");
    }

    @Test
    void onlySupportAndAdminSeeTheQueue() throws Exception {
        mockMvc.perform(get("/admin/support/tickets").header("Authorization", bearer(clientId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/admin/support/tickets").header("Authorization", bearer(createStaff("SUPPORT"))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/admin/support/tickets").header("Authorization", bearer(createStaff("ADMIN"))))
                .andExpect(status().isOk());
    }

    private List<Boolean> readMarks() {
        return supportTicketService.getMyTicket(clientId, ticketId).messages().stream()
                .map(TicketMessageResponseDto::read)
                .toList();
    }

    private UUID createStaff(String role) {
        UUID id = createUser();
        jdbcTemplate.update("UPDATE users SET role = ? WHERE id = ?", role, id);
        return id;
    }

    private String bearer(UUID userId) {
        return "Bearer " + accessTokenService.issue(userRepository.findById(userId).orElseThrow());
    }
}
