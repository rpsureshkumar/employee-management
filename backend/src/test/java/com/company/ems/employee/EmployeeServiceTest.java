package com.company.ems.employee;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import com.company.ems.department.Department;
import com.company.ems.department.DepartmentRepository;
import com.company.ems.error.ConflictException;
import com.company.ems.error.InvalidRequestException;
import com.company.ems.error.NotFoundException;

class EmployeeServiceTest {

    private final EmployeeRepository employeeRepository = mock(EmployeeRepository.class);
    private final DepartmentRepository departmentRepository = mock(DepartmentRepository.class);
    private final EmployeeService employeeService = new EmployeeService(employeeRepository, departmentRepository);

    private EmployeeRequest request(String email, Long managerId) {
        return new EmployeeRequest("Ana", "Silva", email, null, "Accountant", 1L, managerId,
                LocalDate.of(2020, 1, 15), new BigDecimal("52000.50"));
    }

    private void givenDepartment() {
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(new Department("Finance", null)));
    }

    @Test
    void listsEmployeesWithTwentyPerPageSortedByDepartmentNameThenId() {
        when(employeeRepository.findAll(anySpecification(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        employeeService.listEmployees(2, "departmentName,desc", null, null, null);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(employeeRepository).findAll(anySpecification(), captor.capture());
        assertThat(captor.getValue().getPageNumber()).isEqualTo(2);
        assertThat(captor.getValue().getPageSize()).isEqualTo(20);
        assertThat(captor.getValue().getSort())
                .isEqualTo(Sort.by(Sort.Order.desc("department.name"), Sort.Order.asc("id")));
    }

    @SuppressWarnings("unchecked")
    private static Specification<Employee> anySpecification() {
        return any(Specification.class);
    }

    @Test
    void rejectsStatusThatIsNeitherActiveNorInactive() {
        assertThatThrownBy(() -> employeeService.listEmployees(0, "lastName,asc", null, null, "PAUSED"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Status must be active or inactive");
    }

    @Test
    void acceptsStatusInAnyLetterCaseAndBlankSearch() {
        when(employeeRepository.findAll(anySpecification(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        EmployeePageResponse response = employeeService.listEmployees(0, "lastName,asc", "   ", 2L, "inactive");

        assertThat(response.items()).isEmpty();
    }

    @Test
    void rejectsNegativePage() {
        assertThatThrownBy(() -> employeeService.listEmployees(-1, "lastName,asc", null, null, null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Page must be 0 or more");
    }

    @Test
    void rejectsUnknownSortField() {
        assertThatThrownBy(() -> employeeService.listEmployees(0, "foo,asc", null, null, null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Unknown sort field: foo");
    }

    @Test
    void storesEmailInLowerCaseAndActivatesEmployee() {
        givenDepartment();
        when(employeeRepository.saveAndFlush(any(Employee.class))).thenAnswer(call -> call.getArgument(0));

        EmployeeResponse response = employeeService.createEmployee(request(" Ana@Example.com ", null));

        assertThat(response.email()).isEqualTo("ana@example.com");
        assertThat(response.status()).isEqualTo(EmployeeStatus.ACTIVE);
        assertThat(response.manager()).isNull();
    }

    @Test
    void rejectsEmailAlreadyUsed() {
        when(employeeRepository.existsByEmail("ana@example.com")).thenReturn(true);

        assertThatThrownBy(() -> employeeService.createEmployee(request("Ana@Example.com", null)))
                .isInstanceOf(ConflictException.class)
                .hasMessage("That email is already used");
        verify(employeeRepository, never()).saveAndFlush(any());
    }

    @Test
    void reportsConflictWhenDatabaseRejectsDuplicateEmail() {
        givenDepartment();
        when(employeeRepository.saveAndFlush(any(Employee.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate"));

        assertThatThrownBy(() -> employeeService.createEmployee(request("ana@example.com", null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void rejectsUnknownDepartment() {
        when(departmentRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.createEmployee(request("ana@example.com", null)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Department not found");
    }

    @Test
    void rejectsMissingManager() {
        givenDepartment();
        when(employeeRepository.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.createEmployee(request("ana@example.com", 5L)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Manager must be an active employee");
    }

    private Employee employee() {
        return new Employee("Ana", "Silva", "ana@example.com", null, "Accountant",
                new Department("Finance", null), null, LocalDate.of(2020, 1, 15), new BigDecimal("52000.50"));
    }

    @Test
    void deactivatesActiveEmployee() {
        Employee employee = employee();
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(employeeRepository.saveAndFlush(employee)).thenReturn(employee);

        EmployeeResponse response = employeeService.deactivateEmployee(1L);

        assertThat(response.status()).isEqualTo(EmployeeStatus.INACTIVE);
    }

    @Test
    void rejectsDeactivatingInactiveEmployee() {
        Employee employee = employee();
        employee.deactivate();
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        assertThatThrownBy(() -> employeeService.deactivateEmployee(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Employee is already inactive");
        verify(employeeRepository, never()).saveAndFlush(any());
    }

    @Test
    void rejectsDeactivatingUnknownEmployee() {
        when(employeeRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.deactivateEmployee(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Employee not found");
    }

    private EmployeeUpdateRequest updateRequest(String email, Long managerId, EmployeeStatus status) {
        return new EmployeeUpdateRequest("Ana", "Silva", email, null, "Accountant", 1L, managerId,
                LocalDate.of(2020, 1, 15), new BigDecimal("52000.50"), status);
    }

    private Employee employeeWithId(long id, Employee manager) {
        Employee employee = new Employee("Ana", "Silva", "e" + id + "@example.com", null, "Accountant",
                new Department("Finance", null), manager, LocalDate.of(2020, 1, 15), BigDecimal.TEN);
        ReflectionTestUtils.setField(employee, "id", id);
        when(employeeRepository.findById(id)).thenReturn(Optional.of(employee));
        return employee;
    }

    @Test
    void updatesEmployeeAndAppliesStatus() {
        givenDepartment();
        employeeWithId(5L, null);
        when(employeeRepository.saveAndFlush(any(Employee.class))).thenAnswer(call -> call.getArgument(0));

        EmployeeResponse response = employeeService.updateEmployee(5L,
                updateRequest(" New@Example.com ", null, EmployeeStatus.INACTIVE));

        assertThat(response.email()).isEqualTo("new@example.com");
        assertThat(response.status()).isEqualTo(EmployeeStatus.INACTIVE);
    }

    @Test
    void rejectsUpdateWithEmailOfAnotherEmployee() {
        employeeWithId(5L, null);
        when(employeeRepository.existsByEmailAndIdNot("ana@example.com", 5L)).thenReturn(true);

        assertThatThrownBy(() -> employeeService.updateEmployee(5L,
                updateRequest("ana@example.com", null, EmployeeStatus.ACTIVE)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void rejectsOwnManagerOnUpdate() {
        givenDepartment();
        employeeWithId(5L, null);

        assertThatThrownBy(() -> employeeService.updateEmployee(5L,
                updateRequest("ana@example.com", 5L, EmployeeStatus.ACTIVE)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("An employee cannot be their own manager");
    }

    @Test
    void rejectsIndirectReportingLoop() {
        givenDepartment();
        Employee boss = employeeWithId(5L, null);
        Employee middle = employeeWithId(6L, boss);
        employeeWithId(7L, middle);

        assertThatThrownBy(() -> employeeService.updateEmployee(5L,
                updateRequest("ana@example.com", 7L, EmployeeStatus.ACTIVE)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("This manager change would create a reporting loop");
    }

    @Test
    void throwsNotFoundWhenUpdatingUnknownEmployee() {
        when(employeeRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.updateEmployee(999L,
                updateRequest("ana@example.com", null, EmployeeStatus.ACTIVE)))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void throwsNotFoundForUnknownEmployee() {
        when(employeeRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.getEmployee(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Employee not found");
    }
}
