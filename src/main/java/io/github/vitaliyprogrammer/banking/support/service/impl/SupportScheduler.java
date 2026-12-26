package io.github.vitaliyprogrammer.banking.support.service.impl;

import io.github.vitaliyprogrammer.banking.support.service.SupportTicketService;
import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Safe to repeat and to run on several instances: the tickets are locked, and a closed one is no longer due. */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "banking.support.jobs-enabled", havingValue = "true")
public class SupportScheduler {

    private final SupportTicketService supportTicketService;

    private final Clock clock;

    @Scheduled(cron = "${banking.support.closing-cron}", zone = "Europe/Kyiv")
    public void closeUnanswered() {

        supportTicketService.closeUnanswered(clock.instant());
    }
}
