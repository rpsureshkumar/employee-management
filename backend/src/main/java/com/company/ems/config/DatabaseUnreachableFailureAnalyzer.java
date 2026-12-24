package com.company.ems.config;

import com.zaxxer.hikari.pool.HikariPool.PoolInitializationException;
import java.net.ConnectException;
import java.sql.SQLException;
import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.boot.diagnostics.FailureAnalyzer;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.Ordered;
import org.springframework.core.env.Environment;

/**
 * Turns a failed database connection into a startup failure that names the DB URL,
 * so operators see which database the app tried instead of a bare stack trace.
 */
public class DatabaseUnreachableFailureAnalyzer implements FailureAnalyzer, EnvironmentAware, Ordered {

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public FailureAnalysis analyze(Throwable failure) {
        Throwable cause = findConnectionCause(failure);
        if (cause == null) {
            return null;
        }
        String databaseUrl = environment == null
                ? "unknown"
                : environment.getProperty("spring.datasource.url", "unknown");
        return new FailureAnalysis(
                "Could not connect to the database at " + databaseUrl + ": " + cause.getMessage(),
                "Check that the database is running (docker compose up -d) and that EMS_DB_URL, "
                        + "EMS_DB_USER and EMS_DB_PASSWORD are correct.",
                failure);
    }

    // Flyway opens its own connection before the pool starts, so the failure arrives wrapped
    // in a Flyway exception rather than as a pool initialization error.
    private Throwable findConnectionCause(Throwable failure) {
        for (Throwable current = failure; current != null; current = current.getCause()) {
            if (current instanceof ConnectException
                    || current instanceof SQLException
                    || current instanceof PoolInitializationException) {
                return current;
            }
            if (current.getCause() == current) {
                break;
            }
        }
        return null;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
