package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.net.ServerSocket;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class ClosedPortStartupTest {

    @Test
    void startupWithClosedDatabasePortPrintsReportWithoutStackTrace(CapturedOutput output) throws IOException {
        int closedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            closedPort = socket.getLocalPort();
        }
        String url = "jdbc:postgresql://localhost:" + closedPort + "/ems";

        assertThatThrownBy(() -> new SpringApplicationBuilder(EmsApplication.class)
                .web(WebApplicationType.NONE)
                .properties("EMS_DB_URL=" + url, "spring.main.banner-mode=off")
                .run())
                .isNotNull();

        assertThat(output.getAll())
                .contains("Could not connect to the database at " + url)
                .doesNotContainPattern("(?m)^\\s+at [a-z]");
    }
}
