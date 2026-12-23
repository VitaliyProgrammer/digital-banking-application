package io.github.vitaliyprogrammer.banking.common.mail;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(BankMailProperties.class)
public class BankMailConfiguration {
}
