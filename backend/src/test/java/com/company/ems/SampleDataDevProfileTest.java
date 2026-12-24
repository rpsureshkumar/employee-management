package com.company.ems;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:ems_dev;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1")
@ActiveProfiles({"test", "dev"})
class SampleDataDevProfileTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void loadsFiveDepartmentsAndFortyEmployees() {
        assertThat(count("select count(*) from departments")).isEqualTo(5);
        assertThat(count("select count(*) from employees")).isEqualTo(40);
    }

    @Test
    void includesInactiveManagedAndRecentlyHiredEmployees() {
        assertThat(count("select count(*) from employees where status = 'INACTIVE'")).isPositive();
        assertThat(count("select count(*) from employees where manager_id is not null")).isPositive();
        assertThat(count("select count(*) from employees where hire_date = current_date")).isPositive();
    }

    private int count(String sql) {
        return jdbc.queryForObject(sql, Integer.class);
    }
}
