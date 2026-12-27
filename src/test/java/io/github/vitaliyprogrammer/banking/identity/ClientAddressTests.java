package io.github.vitaliyprogrammer.banking.identity;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.tomcat.autoconfigure.servlet.TomcatServletWebServerAutoConfiguration;
import org.springframework.boot.webmvc.autoconfigure.DispatcherServletAutoConfiguration;
import org.springframework.boot.webmvc.autoconfigure.WebMvcAutoConfiguration;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Behind a hosting's proxy every connection comes from the proxy. If the bank took its address for the client's, all
 * clients would share one limit of password reset requests. A real Tomcat with the bank's own application.yml, and
 * nothing else of the bank: MockMvc has no server, so it would not notice.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        classes = ClientAddressTests.OnlyTheWebServer.class, properties = "ENV_FILE=no-such-file")
class ClientAddressTests {

    @LocalServerPort
    private int port;

    @Test
    void theAddressIsTheOneTheProxyHasSeen() throws Exception {
        assertThat(addressSeenByTheBank("203.0.113.7")).isEqualTo("203.0.113.7");
    }

    /** A proxy adds the address it sees at the end; whatever stands before it was written by the sender. */
    @Test
    void anAddressMadeUpByTheSenderIsNotBelieved() throws Exception {
        assertThat(addressSeenByTheBank("198.51.100.99, 203.0.113.7")).isEqualTo("203.0.113.7");
    }

    private String addressSeenByTheBank(String forwardedFor) throws IOException, InterruptedException {
        try (HttpClient client = HttpClient.newHttpClient()) {
            HttpRequest request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/address"))
                    .header("X-Forwarded-For", forwardedFor)
                    .build();
            return client.send(request, HttpResponse.BodyHandlers.ofString()).body();
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ImportAutoConfiguration({TomcatServletWebServerAutoConfiguration.class, DispatcherServletAutoConfiguration.class,
            WebMvcAutoConfiguration.class})
    @Import(AddressController.class)
    static class OnlyTheWebServer {
    }

    @RestController
    static class AddressController {

        @GetMapping("/address")
        String address(HttpServletRequest request) {
            return request.getRemoteAddr();
        }
    }
}
