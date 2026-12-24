package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class SampleDataNotLoadedTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void leavesTablesEmptyWithoutTheDevProfile() {
        assertThat(jdbc.queryForObject("select count(*) from departments", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from employees", Integer.class)).isZero();
    }
}
