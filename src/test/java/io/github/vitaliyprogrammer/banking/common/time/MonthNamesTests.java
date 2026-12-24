package io.github.vitaliyprogrammer.banking.common.time;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.YearMonth;
import org.junit.jupiter.api.Test;

class MonthNamesTests {

    @Test
    void theMonthIsNamedInTheNominativeCase() {
        assertThat(MonthNames.monthAndYear(YearMonth.of(2026, 11))).isEqualTo("листопад 2026");
        assertThat(MonthNames.monthAndYear(YearMonth.of(2027, 1))).isEqualTo("січень 2027");
    }
}
