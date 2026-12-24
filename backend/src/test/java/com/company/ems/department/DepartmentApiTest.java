package com.company.ems.department;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DepartmentApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    @AfterEach
    // The in-memory database is shared with other test classes, so leave it empty.
    void emptyTables() {
        jdbcTemplate.update("delete from employees");
        jdbcTemplate.update("delete from departments");
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder builder,
            String body) throws Exception {
        return mockMvc.perform(builder.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long createDepartment(String json) throws Exception {
        String location = send(post("/api/departments"), json).andExpect(status().isCreated())
                .andReturn().getResponse().getHeader("Location");
        return Long.parseLong(location.substring(location.lastIndexOf('/') + 1));
    }

    @Test
    void createsDepartmentAndListsIt() throws Exception {
        send(post("/api/departments"), "{\"name\": \"Finance\"}")
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Finance"));

        mockMvc.perform(get("/api/departments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Finance"))
                .andExpect(jsonPath("$[0].employeeCount").value(0));
    }

    @Test
    void rejectsDuplicateNameIgnoringCaseAndOuterSpaces() throws Exception {
        createDepartment("{\"name\": \"Finance\"}");

        send(post("/api/departments"), "{\"name\": \" finance \"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A department with that name already exists"));
    }

    @Test
    void rejectsBlankName() throws Exception {
        send(post("/api/departments"), "{\"name\": \"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("name"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("Department name is required"));
    }

    @Test
    void rejectsTooLongNameAndDescription() throws Exception {
        send(post("/api/departments"),
                "{\"name\": \"" + "a".repeat(101) + "\", \"description\": \"" + "b".repeat(501) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.length()").value(2));
    }

    @Test
    void returnsNotFoundForMissingDepartment() throws Exception {
        mockMvc.perform(get("/api/departments/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Department not found"));
        send(put("/api/departments/999"), "{\"name\": \"Ops\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Department not found"));
    }

    @Test
    void getsDepartmentById() throws Exception {
        long id = createDepartment("{\"name\": \"Legal\", \"description\": \"Contracts\"}");

        mockMvc.perform(get("/api/departments/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Legal"))
                .andExpect(jsonPath("$.description").value("Contracts"));
    }

    @Test
    void renamesDepartmentAndAllowsKeepingOwnName() throws Exception {
        long id = createDepartment("{\"name\": \"Legal\"}");

        send(put("/api/departments/" + id), "{\"name\": \" LEGAL \", \"description\": \"Contracts\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("LEGAL"))
                .andExpect(jsonPath("$.description").value("Contracts"));
    }

    @Test
    void rejectsRenameToAnotherDepartmentsName() throws Exception {
        createDepartment("{\"name\": \"Finance\"}");
        long legalId = createDepartment("{\"name\": \"Legal\"}");

        send(put("/api/departments/" + legalId), "{\"name\": \"finance\"}")
                .andExpect(status().isConflict());
    }

    private void insertEmployee(long departmentId, String email, String status) {
        jdbcTemplate.update("""
                insert into employees (first_name, last_name, email, job_title, department_id, hire_date, salary, status)
                values ('Test', 'Person', ?, 'Engineer', ?, date '2024-01-01', 1000, ?)
                """, email, departmentId, status);
    }

    @Test
    void deletesEmptyDepartmentAndRemovesItFromList() throws Exception {
        long id = createDepartment("{\"name\": \"Old Team\"}");

        mockMvc.perform(delete("/api/departments/" + id)).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/departments"))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void refusesToDeleteDepartmentWithEmployees() throws Exception {
        long id = createDepartment("{\"name\": \"Engineering\"}");
        insertEmployee(id, "a@example.com", "ACTIVE");
        insertEmployee(id, "b@example.com", "ACTIVE");
        insertEmployee(id, "c@example.com", "INACTIVE");

        mockMvc.perform(delete("/api/departments/" + id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("This department still has employees and cannot be deleted"));

        mockMvc.perform(get("/api/departments/" + id)).andExpect(status().isOk());
    }

    @Test
    void refusesToDeleteDepartmentWithOnlyInactiveEmployees() throws Exception {
        long id = createDepartment("{\"name\": \"Archive\"}");
        insertEmployee(id, "gone@example.com", "INACTIVE");

        mockMvc.perform(delete("/api/departments/" + id)).andExpect(status().isConflict());
    }

    @Test
    void deleteReportsNotFoundForMissingDepartment() throws Exception {
        mockMvc.perform(delete("/api/departments/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Department not found"));
    }

    @Test
    void listsSortedByNameWithEmployeeCount() throws Exception {
        createDepartment("{\"name\": \"Sales\"}");
        long engineeringId = createDepartment("{\"name\": \"engineering\"}");
        jdbcTemplate.update("""
                insert into employees (first_name, last_name, email, job_title, department_id, hire_date, salary)
                values ('Ada', 'Lovelace', 'ada@example.com', 'Engineer', ?, date '2024-01-01', 1000)
                """, engineeringId);

        mockMvc.perform(get("/api/departments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("engineering"))
                .andExpect(jsonPath("$[0].employeeCount").value(1))
                .andExpect(jsonPath("$[1].name").value("Sales"))
                .andExpect(jsonPath("$[1].employeeCount").value(0));
    }
}
