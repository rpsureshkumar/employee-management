package com.company.ems.dashboard;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DashboardApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private int employeeSequence;

    @BeforeEach
    @AfterEach
    // The in-memory database is shared with other test classes, so leave it empty.
    void emptyTables() {
        jdbcTemplate.update("delete from employees");
        jdbcTemplate.update("delete from departments");
    }

    private long createDepartment(String name) {
        jdbcTemplate.update("insert into departments (name, created_at, updated_at) values (?, now(), now())", name);
        return jdbcTemplate.queryForObject("select id from departments where name = ?", Long.class, name);
    }

    private void createEmployee(long departmentId, LocalDate hireDate, String status) {
        employeeSequence++;
        jdbcTemplate.update("""
                insert into employees (first_name, last_name, email, job_title, department_id, hire_date, salary,
                                       status, created_at, updated_at)
                values ('Ana', 'Silva', ?, 'Accountant', ?, ?, 1000, ?, now(), now())
                """, "person" + employeeSequence + "@example.com", departmentId, hireDate, status);
    }

    @Test
    void listsEveryDepartmentIncludingOneWithNoEmployees() throws Exception {
        long finance = createDepartment("Finance");
        createDepartment("Legal");
        createEmployee(finance, LocalDate.of(2020, 1, 15), "ACTIVE");

        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeesPerDepartment.length()").value(2))
                .andExpect(jsonPath("$.employeesPerDepartment[0].name").value("Finance"))
                .andExpect(jsonPath("$.employeesPerDepartment[0].departmentId").value(finance))
                .andExpect(jsonPath("$.employeesPerDepartment[0].count").value(1))
                .andExpect(jsonPath("$.employeesPerDepartment[1].name").value("Legal"))
                .andExpect(jsonPath("$.employeesPerDepartment[1].count").value(0));
    }

    @Test
    void doesNotCountInactiveEmployeesPerDepartment() throws Exception {
        long finance = createDepartment("Finance");
        createEmployee(finance, LocalDate.of(2020, 1, 15), "ACTIVE");
        createEmployee(finance, LocalDate.of(2020, 1, 15), "INACTIVE");

        mockMvc.perform(get("/api/dashboard"))
                .andExpect(jsonPath("$.employeesPerDepartment[0].count").value(1));
    }

    @Test
    void countsOnlyHiresFromTheFirstOfThisMonth() throws Exception {
        long finance = createDepartment("Finance");
        LocalDate firstOfMonth = LocalDate.now().withDayOfMonth(1);
        createEmployee(finance, firstOfMonth, "ACTIVE");
        createEmployee(finance, firstOfMonth.minusDays(1), "ACTIVE");

        mockMvc.perform(get("/api/dashboard"))
                .andExpect(jsonPath("$.newHiresThisMonth").value(1));
    }

    @Test
    void countsActiveAndInactiveEmployees() throws Exception {
        long finance = createDepartment("Finance");
        for (int index = 0; index < 8; index++) {
            createEmployee(finance, LocalDate.of(2020, 1, 15), "ACTIVE");
        }
        for (int index = 0; index < 2; index++) {
            createEmployee(finance, LocalDate.of(2020, 1, 15), "INACTIVE");
        }

        mockMvc.perform(get("/api/dashboard"))
                .andExpect(jsonPath("$.activeCount").value(8))
                .andExpect(jsonPath("$.inactiveCount").value(2));
    }

    @Test
    void returnsEmptyListAndZerosWhenNothingExists() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeesPerDepartment").isEmpty())
                .andExpect(jsonPath("$.newHiresThisMonth").value(0))
                .andExpect(jsonPath("$.activeCount").value(0))
                .andExpect(jsonPath("$.inactiveCount").value(0));
    }
}
