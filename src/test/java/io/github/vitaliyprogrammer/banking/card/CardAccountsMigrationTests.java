package io.github.vitaliyprogrammer.banking.card;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.vitaliyprogrammer.banking.IntegrationTest;
import java.math.BigInteger;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;

/** V36 moves real clients' cards, so it runs here on a database that already has some, in a schema of its own. */
class CardAccountsMigrationTests extends IntegrationTest {

    private static final String SCHEMA = "cards_sharing_an_account";

    @Autowired
    private DataSource dataSource;

    @AfterEach
    void dropSchema() {
        jdbcTemplate.execute("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE");
    }

    @Test
    void cardsThatSharedAnAccountPartAndTheMoneyStaysWithTheUniversalOne() throws Exception {
        migrateTo("35");

        try (var connection = dataSource.getConnection()) {
            connection.setSchema(SCHEMA);
            JdbcTemplate old = new JdbcTemplate(new SingleConnectionDataSource(connection, true));
            UUID owner = UUID.randomUUID();
            UUID account = UUID.randomUUID();
            old.update("""
                    INSERT INTO users (id, email, password_hash, first_name, last_name, role, status, created_at)
                    VALUES (?, 'old@example.com', 'not-used', 'Old', 'Client', 'CLIENT', 'ACTIVE', now())
                    """, owner);
            old.update("""
                    INSERT INTO accounts (id, owner_id, number, currency, type, status, balance, created_at)
                    VALUES (?, ?, 'UA-OLD', 'UAH', 'CLIENT', 'ACTIVE', 700, now())
                    """, account, owner);
            card(old, owner, account, "PAYROLL", "ACTIVE", 1);
            card(old, owner, account, "UNIVERSAL", "BLOCKED", 2);
            card(old, owner, account, "STUDENT", "ACTIVE", 3);
            card(old, owner, account, "VIRTUAL", "CLOSED", 0);

            migrateTo("36");

            List<Map<String, Object>> cards = old.queryForList("""
                    SELECT c.type, c.currency, a.balance::int AS balance, a.number, a.id = ? AS stayed
                    FROM cards c JOIN accounts a ON a.id = c.account_id AND a.owner_id = c.owner_id
                    ORDER BY c.type
                    """, account);
            assertThat(cards).extracting(card -> card.get("type") + " " + card.get("balance") + " " + card.get("stayed"))
                    .containsExactly("PAYROLL 0 false", "STUDENT 0 false", "UNIVERSAL 700 true", "VIRTUAL 700 true");
            assertThat(cards).extracting(card -> card.get("currency")).containsOnly("UAH");
            assertThat(cards).filteredOn(card -> !(boolean) card.get("stayed"))
                    .extracting(card -> (String) card.get("number"))
                    .doesNotHaveDuplicates()
                    .allSatisfy(CardAccountsMigrationTests::isValidIban);
            connection.setSchema("public");
        }
    }

    private void migrateTo(String version) {
        Flyway.configure().dataSource(dataSource).schemas(SCHEMA).target(version).load().migrate();
    }

    private static void card(JdbcTemplate db, UUID owner, UUID account, String type, String status, int day) {
        db.update("""
                INSERT INTO cards (id, account_id, owner_id, type, status, pan_encrypted, pan_lookup_hash, pan_last_four,
                                   expires_on, created_at)
                VALUES (gen_random_uuid(), ?, ?, ?, ?, 'encrypted', ?, '1234', DATE '2030-11-30',
                        TIMESTAMPTZ '2026-11-01' + make_interval(days => ?))
                """, account, owner, type, status, type, day);
    }

    /** ISO 13616: with the country and check digits moved to the end, the number mod 97 is 1. */
    private static void isValidIban(String iban) {
        assertThat(iban).matches("UA\\d{27}");
        assertThat(new BigInteger(iban.substring(4) + "3010" + iban.substring(2, 4)).mod(BigInteger.valueOf(97)))
                .isEqualTo(BigInteger.ONE);
    }
}
