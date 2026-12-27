package io.github.vitaliyprogrammer.banking;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcBuilderCustomizer;
import org.springframework.context.annotation.Bean;

/**
 * Every request of a test comes from an IP address of its own. From the single 127.0.0.1 of MockMvc, all test classes
 * together would run into the limits per address. A test of such a limit sets the address itself, and that one wins.
 */
@TestConfiguration(proxyBeanMethods = false)
class SeparateClientsConfiguration {

    @Bean
    MockMvcBuilderCustomizer separateClients() {
        AtomicInteger clients = new AtomicInteger();
        return builder -> builder.defaultRequest(get("/").with(request -> {
            int client = clients.incrementAndGet();
            request.setRemoteAddr("10.%d.%d.%d".formatted(client >> 16 & 255, client >> 8 & 255, client & 255));
            return request;
        }));
    }
}
