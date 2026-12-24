package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;

import com.company.ems.config.DatabaseUnreachableFailureAnalyzer;
import com.company.ems.config.DatabaseUrlRecorder;
import com.zaxxer.hikari.pool.HikariPool.PoolInitializationException;
import java.net.ConnectException;
import java.sql.SQLException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.mock.env.MockEnvironment;

class DatabaseUnreachableFailureAnalyzerTest {

    private static final String URL = "jdbc:postgresql://nohost:5432/ems";

    private DatabaseUnreachableFailureAnalyzer analyzerWithUrl() {
        new DatabaseUrlRecorder().postProcessEnvironment(
                new MockEnvironment().withProperty("spring.datasource.url", URL), null);
        return new DatabaseUnreachableFailureAnalyzer();
    }

    @Test
    void descriptionNamesTheDatabaseUrl() {
        FailureAnalysis analysis = analyzerWithUrl().analyze(new RuntimeException("wrapper",
                new PoolInitializationException(new RuntimeException("refused"))));

        assertThat(analysis).isNotNull();
        assertThat(analysis.getDescription()).contains(URL);
    }

    @Test
    void flywayStyleWrapperAroundConnectExceptionNamesTheUrl() {
        Throwable failure = new IllegalStateException("flyway failed",
                new RuntimeException("Unable to obtain connection", new ConnectException("Connection refused")));

        FailureAnalysis analysis = analyzerWithUrl().analyze(failure);

        assertThat(analysis).isNotNull();
        assertThat(analysis.getDescription()).contains(URL);
    }

    @Test
    void sqlExceptionInTheChainMatches() {
        Throwable failure = new RuntimeException("wrapper", new SQLException("bad"));

        assertThat(analyzerWithUrl().analyze(failure)).isNotNull();
    }

    @Test
    void unrelatedExceptionIsIgnored() {
        assertThat(analyzerWithUrl().analyze(new IllegalArgumentException("nope"))).isNull();
    }
}
