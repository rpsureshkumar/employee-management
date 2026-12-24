package com.company.ems.employee;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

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
class EmployeeApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private long departmentId;

    @BeforeEach
    void createDepartment() {
        emptyTables();
        jdbcTemplate.update("insert into departments (name, created_at, updated_at) values ('Finance', now(), now())");
        departmentId = jdbcTemplate.queryForObject("select id from departments", Long.class);
    }

    @AfterEach
    // The in-memory database is shared with other test classes, so leave it empty.
    void emptyTables() {
        jdbcTemplate.update("delete from employees");
        jdbcTemplate.update("delete from departments");
    }

    private String body(String email, String hireDate, String extraFields) {
        return """
                {"firstName": "Ana", "lastName": "Silva", "email": "%s", "jobTitle": "Accountant",
                 "departmentId": %d, "hireDate": "%s", "salary": 52000.50 %s}
                """.formatted(email, departmentId, hireDate, extraFields);
    }

    private ResultActions postEmployee(String json) throws Exception {
        return mockMvc.perform(post("/api/employees").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private long createEmployee(String email, String extraFields) throws Exception {
        String location = postEmployee(body(email, "2020-01-15", extraFields))
                .andExpect(status().isCreated()).andReturn().getResponse().getHeader("Location");
        return Long.parseLong(location.substring(location.lastIndexOf('/') + 1));
    }

    @Test
    void createsEmployeeAndReturnsSameValuesWithActiveStatus() throws Exception {
        long id = createEmployee("ana@example.com", ", \"phone\": \"+1 (555) 123-4567\"");

        mockMvc.perform(get("/api/employees/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.firstName").value("Ana"))
                .andExpect(jsonPath("$.lastName").value("Silva"))
                .andExpect(jsonPath("$.email").value("ana@example.com"))
                .andExpect(jsonPath("$.phone").value("+1 (555) 123-4567"))
                .andExpect(jsonPath("$.jobTitle").value("Accountant"))
                .andExpect(jsonPath("$.department.id").value(departmentId))
                .andExpect(jsonPath("$.department.name").value("Finance"))
                .andExpect(jsonPath("$.manager").doesNotExist())
                .andExpect(jsonPath("$.hireDate").value("2020-01-15"))
                .andExpect(jsonPath("$.salary").value(52000.50))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void returnsLocationAndManagerSummary() throws Exception {
        long managerId = createEmployee("boss@example.com", "");

        postEmployee(body("ana@example.com", "2021-03-01", ", \"managerId\": " + managerId))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.manager.id").value(managerId))
                .andExpect(jsonPath("$.manager.firstName").value("Ana"))
                .andExpect(jsonPath("$.manager.lastName").value("Silva"));
    }

    @Test
    void rejectsEmailUsedBeforeIgnoringCase() throws Exception {
        createEmployee("ana@example.com", "");

        postEmployee(body("Ana@Example.com", "2020-01-15", ""))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("That email is already used"));
    }

    @Test
    void rejectsHireDateInTheFuture() throws Exception {
        postEmployee(body("ana@example.com", LocalDate.now().plusDays(1).toString(), ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("hireDate"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("Hire date cannot be in the future"));
    }

    @Test
    void rejectsInactiveManager() throws Exception {
        long managerId = createEmployee("boss@example.com", "");
        jdbcTemplate.update("update employees set status = 'INACTIVE' where id = ?", managerId);

        postEmployee(body("ana@example.com", "2020-01-15", ", \"managerId\": " + managerId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Manager must be an active employee"));
    }

    @Test
    void rejectsUnknownManager() throws Exception {
        postEmployee(body("ana@example.com", "2020-01-15", ", \"managerId\": 999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Manager must be an active employee"));
    }

    @Test
    void rejectsUnknownDepartment() throws Exception {
        postEmployee(body("ana@example.com", "2020-01-15", "").replace("\"departmentId\": " + departmentId,
                "\"departmentId\": 999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Department not found"));
    }

    @Test
    void rejectsInvalidEmailSalaryAndPhone() throws Exception {
        String json = body("not-an-email", "2020-01-15", ", \"phone\": \"abc\"").replace("52000.50", "0");

        postEmployee(json)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[?(@.field=='email')].message")
                        .value("Please enter a valid email address"))
                .andExpect(jsonPath("$.fieldErrors[?(@.field=='salary')].message")
                        .value("Salary must be greater than 0"))
                .andExpect(jsonPath("$.fieldErrors[?(@.field=='phone')]").exists());
    }

    @Test
    void rejectsMissingRequiredFields() throws Exception {
        postEmployee("{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.length()").value(7));
    }

    private String updateBody(String email, String jobTitle, String status, String managerJson) {
        return """
                {"firstName": "Ana", "lastName": "Silva", "email": "%s", "jobTitle": "%s",
                 "departmentId": %d, "hireDate": "2020-01-15", "salary": 52000.50,
                 "status": "%s" %s}
                """.formatted(email, jobTitle, departmentId, status, managerJson);
    }

    private ResultActions putEmployee(long id, String json) throws Exception {
        return mockMvc.perform(put("/api/employees/" + id).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void updatesJobTitleAndShowsItOnGet() throws Exception {
        long id = createEmployee("ana@example.com", "");

        putEmployee(id, updateBody("ana@example.com", "Controller", "ACTIVE", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Controller"));

        mockMvc.perform(get("/api/employees/" + id))
                .andExpect(jsonPath("$.jobTitle").value("Controller"));
    }

    @Test
    void savesUnchangedOwnEmailWithoutEmailError() throws Exception {
        long id = createEmployee("ana@example.com", "");

        putEmployee(id, updateBody("Ana@Example.com", "Accountant", "ACTIVE", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana@example.com"));
    }

    @Test
    void rejectsEmailOfAnotherEmployeeOnUpdate() throws Exception {
        createEmployee("boss@example.com", "");
        long id = createEmployee("ana@example.com", "");

        putEmployee(id, updateBody("boss@example.com", "Accountant", "ACTIVE", ""))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("That email is already used"));
    }

    @Test
    void rejectsEmployeeAsOwnManager() throws Exception {
        long id = createEmployee("ana@example.com", "");

        putEmployee(id, updateBody("ana@example.com", "Accountant", "ACTIVE", ", \"managerId\": " + id))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("An employee cannot be their own manager"));
    }

    @Test
    void rejectsDirectReportAsManager() throws Exception {
        long bossId = createEmployee("boss@example.com", "");
        long reportId = createEmployee("ana@example.com", ", \"managerId\": " + bossId);

        putEmployee(bossId, updateBody("boss@example.com", "Accountant", "ACTIVE", ", \"managerId\": " + reportId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This manager change would create a reporting loop"));
    }

    @Test
    void rejectsIndirectReportAsManager() throws Exception {
        long bossId = createEmployee("boss@example.com", "");
        long middleId = createEmployee("mid@example.com", ", \"managerId\": " + bossId);
        long reportId = createEmployee("ana@example.com", ", \"managerId\": " + middleId);

        putEmployee(bossId, updateBody("boss@example.com", "Accountant", "ACTIVE", ", \"managerId\": " + reportId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This manager change would create a reporting loop"));
    }

    @Test
    void allowsSettingStatusBackToActive() throws Exception {
        long id = createEmployee("ana@example.com", "");
        jdbcTemplate.update("update employees set status = 'INACTIVE' where id = ?", id);

        putEmployee(id, updateBody("ana@example.com", "Accountant", "ACTIVE", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void rejectsUpdateWithoutStatus() throws Exception {
        long id = createEmployee("ana@example.com", "");

        putEmployee(id, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[?(@.field=='status')].message").value("Status is required"));
    }

    @Test
    void returnsNotFoundWhenUpdatingUnknownEmployee() throws Exception {
        putEmployee(999, updateBody("ana@example.com", "Accountant", "ACTIVE", ""))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Employee not found"));
    }

    @Test
    void deactivatesActiveEmployeeAndKeepsReportsWithManager() throws Exception {
        long managerId = createEmployee("boss@example.com", "");
        long reportId = createEmployee("ana@example.com", ", \"managerId\": " + managerId);

        mockMvc.perform(post("/api/employees/" + managerId + "/deactivate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(managerId))
                .andExpect(jsonPath("$.status").value("INACTIVE"));

        mockMvc.perform(get("/api/employees/" + reportId))
                .andExpect(jsonPath("$.manager.id").value(managerId));
    }

    @Test
    void rejectsDeactivatingAnInactiveEmployee() throws Exception {
        long id = createEmployee("ana@example.com", "");
        mockMvc.perform(post("/api/employees/" + id + "/deactivate")).andExpect(status().isOk());

        mockMvc.perform(post("/api/employees/" + id + "/deactivate"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Employee is already inactive"));
    }

    @Test
    void returnsNotFoundWhenDeactivatingUnknownEmployee() throws Exception {
        mockMvc.perform(post("/api/employees/999/deactivate"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Employee not found"));
    }

    @Test
    void returnsNotFoundForUnknownEmployee() throws Exception {
        mockMvc.perform(get("/api/employees/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Employee not found"));
    }

    private void insertEmployee(String lastName, String hireDate) {
        jdbcTemplate.update("""
                insert into employees (first_name, last_name, email, job_title, department_id, hire_date, salary,
                                       status, created_at, updated_at)
                values ('Ana', ?, ?, 'Accountant', ?, ?::date, 1000, 'ACTIVE', now(), now())
                """, lastName, lastName.toLowerCase() + "@example.com", departmentId, hireDate);
    }

    @Test
    void returnsRemainingFiveEmployeesOnThirdPageOfFortyFive() throws Exception {
        for (int number = 0; number < 45; number++) {
            insertEmployee("Last%02d".formatted(number), "2020-01-15");
        }

        mockMvc.perform(get("/api/employees").param("page", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(5))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.totalItems").value(45))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.items[0].lastName").value("Last40"));
    }

    @Test
    void sortsByHireDateNewestFirst() throws Exception {
        insertEmployee("Old", "2015-03-01");
        insertEmployee("New", "2024-06-10");
        insertEmployee("Middle", "2020-01-15");

        mockMvc.perform(get("/api/employees").param("sort", "hireDate,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].lastName").value("New"))
                .andExpect(jsonPath("$.items[2].lastName").value("Old"));
    }

    @Test
    void sortsByDepartmentName() throws Exception {
        insertEmployee("Silva", "2020-01-15");

        mockMvc.perform(get("/api/employees").param("sort", "departmentName,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].department.name").value("Finance"));
    }

    @Test
    void defaultsToLastNameAscending() throws Exception {
        insertEmployee("Zed", "2020-01-15");
        insertEmployee("Abel", "2020-01-15");

        mockMvc.perform(get("/api/employees"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].lastName").value("Abel"));
    }

    @Test
    void returnsEmptyPageWhenNoEmployees() throws Exception {
        mockMvc.perform(get("/api/employees"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.totalItems").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));
    }

    @Test
    void rejectsUnknownSortField() throws Exception {
        mockMvc.perform(get("/api/employees").param("sort", "foo,asc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown sort field: foo"));
    }

    @Test
    void rejectsNegativePage() throws Exception {
        mockMvc.perform(get("/api/employees").param("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Page must be 0 or more"));
    }

    private void insertPerson(String firstName, String lastName, String email, long department, String status) {
        jdbcTemplate.update("""
                insert into employees (first_name, last_name, email, job_title, department_id, hire_date, salary,
                                       status, created_at, updated_at)
                values (?, ?, ?, 'Accountant', ?, '2020-01-15', 1000, ?, now(), now())
                """, firstName, lastName, email, department, status);
    }

    @Test
    void findsEmployeeByPartOfFullNameIgnoringCase() throws Exception {
        insertPerson("Ana", "Silva", "ana.silva@example.com", departmentId, "ACTIVE");
        insertPerson("Bob", "Jones", "bob@example.com", departmentId, "ACTIVE");

        mockMvc.perform(get("/api/employees").param("search", " ANA s "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].lastName").value("Silva"));
    }

    @Test
    void findsEmployeeByEmailAndTreatsPercentLiterally() throws Exception {
        insertPerson("Ana", "Silva", "ana@corp.example.com", departmentId, "ACTIVE");

        mockMvc.perform(get("/api/employees").param("search", "CORP.example"))
                .andExpect(jsonPath("$.items.length()").value(1));
        mockMvc.perform(get("/api/employees").param("search", "%"))
                .andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void blankSearchReturnsEveryone() throws Exception {
        insertPerson("Ana", "Silva", "ana@example.com", departmentId, "ACTIVE");

        mockMvc.perform(get("/api/employees").param("search", "   "))
                .andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void filtersByDepartmentAndInactiveStatus() throws Exception {
        jdbcTemplate.update("insert into departments (name, created_at, updated_at) values ('Legal', now(), now())");
        long legalId = jdbcTemplate.queryForObject("select id from departments where name = 'Legal'", Long.class);
        for (int number = 0; number < 3; number++) {
            insertPerson("Active", "Person" + number, "a" + number + "@example.com", legalId, "ACTIVE");
        }
        for (int number = 0; number < 2; number++) {
            insertPerson("Gone", "Person" + number, "g" + number + "@example.com", legalId, "INACTIVE");
        }
        insertPerson("Other", "Dept", "other@example.com", departmentId, "INACTIVE");

        mockMvc.perform(get("/api/employees").param("departmentId", String.valueOf(legalId))
                        .param("status", "INACTIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.totalItems").value(2));
    }

    @Test
    void combinesSearchWithFiltersAndSort() throws Exception {
        insertPerson("Ana", "Zed", "zed@example.com", departmentId, "ACTIVE");
        insertPerson("Ana", "Abel", "abel@example.com", departmentId, "ACTIVE");
        insertPerson("Ana", "Gone", "gone@example.com", departmentId, "INACTIVE");

        mockMvc.perform(get("/api/employees").param("search", "ana").param("status", "active")
                        .param("sort", "lastName,desc"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].lastName").value("Zed"));
    }

    @Test
    void rejectsUnknownStatusFilter() throws Exception {
        mockMvc.perform(get("/api/employees").param("status", "PAUSED"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Status must be active or inactive"));
    }

    @Test
    void returnsEmptyListForUnknownDepartment() throws Exception {
        insertPerson("Ana", "Silva", "ana@example.com", departmentId, "ACTIVE");

        mockMvc.perform(get("/api/employees").param("departmentId", "999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void rejectsUnknownSortDirection() throws Exception {
        mockMvc.perform(get("/api/employees").param("sort", "lastName,sideways"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Sort direction must be asc or desc"));
    }
}
