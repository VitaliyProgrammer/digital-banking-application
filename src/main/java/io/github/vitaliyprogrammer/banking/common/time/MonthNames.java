package io.github.vitaliyprogrammer.banking.common.time;

import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import lombok.experimental.UtilityClass;

/** A month the way a client reads it in the statement. */
@UtilityClass
public class MonthNames {

    /** LLLL is the standalone form: "листопад", while MMMM would give "листопада". */
    private static final DateTimeFormatter MONTH_AND_YEAR = DateTimeFormatter.ofPattern("LLLL yyyy", Locale.of("uk"));

    /** "листопад 2026" */
    public static String monthAndYear(YearMonth month) {
        return MONTH_AND_YEAR.format(month);
    }
}
