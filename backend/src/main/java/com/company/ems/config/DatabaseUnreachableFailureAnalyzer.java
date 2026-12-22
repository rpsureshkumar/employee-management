package com.company.ems.config;

import com.zaxxer.hikari.pool.HikariPool.PoolInitializationException;
import org.springframework.boot.diagnostics.AbstractFailureAnalyzer;
import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.Ordered;
import org.springframework.core.env.Environment;

/**
 * Turns a failed connection pool start into a startup failure that names the DB URL,
 * so operators see which database the app tried instead of a bare stack trace.
 */
public class DatabaseUnreachableFailureAnalyzer extends AbstractFailureAnalyzer<PoolInitializationException>
        implements EnvironmentAware, Ordered {

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    protected FailureAnalysis analyze(Throwable rootFailure, PoolInitializationException cause) {
        String databaseUrl = environment == null
                ? "unknown"
                : environment.getProperty("spring.datasource.url", "unknown");
        return new FailureAnalysis(
                "Could not connect to the database at " + databaseUrl + ": " + cause.getMessage(),
                "Check that the database is running (docker compose up -d) and that EMS_DB_URL, "
                        + "EMS_DB_USER and EMS_DB_PASSWORD are correct.",
                cause);
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
