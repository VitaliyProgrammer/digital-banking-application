package io.github.vitaliyprogrammer.banking.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.vitaliyprogrammer.banking.IntegrationTest;
import io.github.vitaliyprogrammer.banking.account.dto.request.OpenAccountRequestDto;
import io.github.vitaliyprogrammer.banking.account.entity.status.Currency;
import io.github.vitaliyprogrammer.banking.account.service.AccountService;
import io.github.vitaliyprogrammer.banking.card.dto.request.IssueCardRequestDto;
import io.github.vitaliyprogrammer.banking.card.dto.response.CardResponseDto;
import io.github.vitaliyprogrammer.banking.card.entity.status.CardType;
import io.github.vitaliyprogrammer.banking.card.exception.CardNotUsableException;
import io.github.vitaliyprogrammer.banking.card.service.CardService;
import io.github.vitaliyprogrammer.banking.payment.dto.request.CardTransferRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.TopUpRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.response.PaymentResponseDto;
import io.github.vitaliyprogrammer.banking.payment.service.PaymentService;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Proof test for phase 3: the card-to-card fee follows the sender's card type, and blocked cards cannot pay. */
class CardTransferIntegrationTests extends IntegrationTest {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private CardService cardService;

    @Autowired
    private AccountService accountService;

    @Test
    void feeDependsOnSenderCardTypeAndBlockedCardsCannotPay() {
        UUID senderId = createUser();
        CardResponseDto student = cardWithMoney(senderId, CardType.STUDENT);
        CardResponseDto virtual = cardWithMoney(senderId, CardType.VIRTUAL);
        CardResponseDto universal = cardWithMoney(senderId, CardType.UNIVERSAL);

        UUID recipientId = createUser();
        UUID recipientAccount = accountService.open(recipientId, new OpenAccountRequestDto(Currency.UAH)).id();
        UUID recipientCard = cardService.issue(recipientId,
                new IssueCardRequestDto(CardType.PAYROLL, Currency.UAH)).id();
        String recipientNumber = cardService.getCardDetails(recipientId, recipientCard).number();

        PaymentResponseDto fromStudent = paymentService.cardTransfer(senderId, newKey(),
                new CardTransferRequestDto(student.id(), recipientNumber, new BigDecimal("1000.00"), null));
        PaymentResponseDto fromVirtual = paymentService.cardTransfer(senderId, newKey(),
                new CardTransferRequestDto(virtual.id(), recipientNumber, new BigDecimal("1000.00"), null));
        PaymentResponseDto fromUniversal = paymentService.cardTransfer(senderId, newKey(),
                new CardTransferRequestDto(universal.id(), recipientNumber, new BigDecimal("1000.00"), null));

        assertThat(fromStudent.fee()).isEqualByComparingTo("0.00");     // STUDENT: free
        assertThat(fromVirtual.fee()).isEqualByComparingTo("10.00");    // VIRTUAL: 1% of 1000.00
        assertThat(fromUniversal.fee()).isEqualByComparingTo("5.00");   // UNIVERSAL: 0.5% of 1000.00
        // Each card pays with its own money only.
        assertThat(balanceOf(student.accountId())).isEqualByComparingTo("1000.00");
        assertThat(balanceOf(virtual.accountId())).isEqualByComparingTo("990.00");
        assertThat(balanceOf(universal.accountId())).isEqualByComparingTo("995.00");
        assertThat(balanceOf(recipientAccount)).isEqualByComparingTo("3000.00");

        cardService.block(senderId, virtual.id());

        assertThatThrownBy(() -> paymentService.cardTransfer(senderId, newKey(),
                new CardTransferRequestDto(virtual.id(), recipientNumber, new BigDecimal("1.00"), null)))
                .isInstanceOf(CardNotUsableException.class);
    }

    private CardResponseDto cardWithMoney(UUID ownerId, CardType type) {
        CardResponseDto card = cardService.issue(ownerId, new IssueCardRequestDto(type, Currency.UAH));
        paymentService.topUp(ownerId, newKey(), new TopUpRequestDto(card.accountId(), new BigDecimal("2000.00")));
        return card;
    }

    private static String newKey() {
        return UUID.randomUUID().toString();
    }
}
