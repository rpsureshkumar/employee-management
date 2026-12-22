package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;

import com.company.ems.config.DatabaseUnreachableFailureAnalyzer;
import com.zaxxer.hikari.pool.HikariPool.PoolInitializationException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.mock.env.MockEnvironment;

class DatabaseUnreachableFailureAnalyzerTest {

    @Test
    void descriptionNamesTheDatabaseUrl() {
        DatabaseUnreachableFailureAnalyzer analyzer = new DatabaseUnreachableFailureAnalyzer();
        analyzer.setEnvironment(new MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:postgresql://nohost:5432/ems"));

        FailureAnalysis analysis = analyzer.analyze(new RuntimeException("wrapper",
                new PoolInitializationException(new RuntimeException("refused"))));

        assertThat(analysis).isNotNull();
        assertThat(analysis.getDescription()).contains("jdbc:postgresql://nohost:5432/ems");
    }
}
