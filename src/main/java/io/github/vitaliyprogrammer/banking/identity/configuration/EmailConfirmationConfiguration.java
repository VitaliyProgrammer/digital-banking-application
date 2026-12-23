package io.github.vitaliyprogrammer.banking.identity.configuration;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(EmailConfirmationProperties.class)
public class EmailConfirmationConfiguration {
}
