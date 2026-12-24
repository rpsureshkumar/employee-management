package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.TimeZone;
import org.junit.jupiter.api.Test;

class EmsApplicationTimeZoneTest {

    @Test
    void useUtcTimeZoneReplacesTheLegacyDefault() {
        TimeZone original = TimeZone.getDefault();
        try {
            TimeZone.setDefault(TimeZone.getTimeZone("Asia/Calcutta"));

            EmsApplication.useUtcTimeZone();

            assertThat(TimeZone.getDefault().getID()).isEqualTo("UTC");
        } finally {
            TimeZone.setDefault(original);
        }
    }
}
