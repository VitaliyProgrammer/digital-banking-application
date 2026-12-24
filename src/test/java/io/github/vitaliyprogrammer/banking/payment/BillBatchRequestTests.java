package io.github.vitaliyprogrammer.banking.payment;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.vitaliyprogrammer.banking.payment.dto.request.BillBatchRequestDto;
import io.github.vitaliyprogrammer.banking.payment.dto.request.BillBatchRequestDto.Bill;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class BillBatchRequestTests {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private final Bill water = new Bill(UUID.randomUUID(), "4410012345", new BigDecimal("120.00"), null, null);

    private final Bill gas = new Bill(UUID.randomUUID(), "4410012345", new BigDecimal("300.00"), null, null);

    @Test
    void theSameProviderTwiceIsRefused() {
        assertThat(invalidFields(water, gas)).isEmpty();
        assertThat(invalidFields(water, gas, water)).containsExactly("everyProviderOnce");
    }

    @Test
    void atLeastOneBillWithAValidAmountIsNeeded() {
        assertThat(invalidFields()).containsExactly("bills");
        assertThat(invalidFields(new Bill(UUID.randomUUID(), "4410012345", new BigDecimal("0.99"), null, null)))
                .containsExactly("bills[0].amount");
    }

    @Test
    void theFlatIsAddedToTheAddressOnlyWhenThereIsOne() {
        assertThat(addressWith("12")).isEqualTo("Львів, вул. Зелена, 5, кв. 12");
        assertThat(addressWith(" ")).isEqualTo("Львів, вул. Зелена, 5");
        assertThat(addressWith(null)).isEqualTo("Львів, вул. Зелена, 5");
    }

    private String addressWith(String apartment) {
        return new BillBatchRequestDto("Олена", "Коваль", "Львів", "вул. Зелена, 5", apartment, UUID.randomUUID(),
                List.of(water)).payerAddress();
    }

    private List<String> invalidFields(Bill... bills) {
        return validator.validate(new BillBatchRequestDto("Олена", "Коваль", "Львів", "вул. Зелена, 5", "12",
                        UUID.randomUUID(), List.of(bills))).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .toList();
    }
}
