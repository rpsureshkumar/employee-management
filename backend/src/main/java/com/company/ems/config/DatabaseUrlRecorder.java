package com.company.ems.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * Remembers the configured database URL because Spring Boot does not hand the Environment
 * to failure analyzers when startup fails, yet the failure report must name the URL.
 */
public class DatabaseUrlRecorder implements EnvironmentPostProcessor {

    static final String UNKNOWN_URL = "unknown";

    private static volatile String databaseUrl = UNKNOWN_URL;

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        databaseUrl = environment.getProperty("spring.datasource.url", UNKNOWN_URL);
    }

    static String recordedDatabaseUrl() {
        return databaseUrl;
    }
}
