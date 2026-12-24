package com.company.ems;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class EmsApplication {

    public static void main(String[] args) {
        useUtcTimeZone();
        SpringApplication.run(EmsApplication.class, args);
    }

    // Windows reports legacy zone names such as Asia/Calcutta, which PostgreSQL rejects.
    static void useUtcTimeZone() {
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    }
}
