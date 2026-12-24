package com.company.ems.employee;

import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.company.ems.department.Department;
import com.company.ems.department.DepartmentRepository;
import com.company.ems.error.ConflictException;
import com.company.ems.error.InvalidRequestException;
import com.company.ems.error.NotFoundException;

@Service
public class EmployeeService {

    static final String NOT_FOUND_MESSAGE = "Employee not found";
    static final String ALREADY_INACTIVE_MESSAGE = "Employee is already inactive";
    static final String DUPLICATE_EMAIL_MESSAGE = "That email is already used";
    static final String DEPARTMENT_NOT_FOUND_MESSAGE = "Department not found";
    static final String INVALID_MANAGER_MESSAGE = "Manager must be an active employee";

    static final String OWN_MANAGER_MESSAGE = "An employee cannot be their own manager";
    static final String REPORTING_LOOP_MESSAGE = "This manager change would create a reporting loop";

    static final String DEFAULT_SORT = "lastName,asc";
    static final int PAGE_SIZE = 20;
    static final String NEGATIVE_PAGE_MESSAGE = "Page must be 0 or more";
    static final String UNKNOWN_SORT_FIELD_MESSAGE = "Unknown sort field: ";
    static final String INVALID_SORT_DIRECTION_MESSAGE = "Sort direction must be asc or desc";
    static final String INVALID_STATUS_MESSAGE = "Status must be active or inactive";

    // Public sort names mapped to entity properties, so clients never see the entity layout.
    private static final Map<String, String> SORT_PROPERTIES = Map.of(
            "firstName", "firstName",
            "lastName", "lastName",
            "email", "email",
            "jobTitle", "jobTitle",
            "departmentName", "department.name",
            "hireDate", "hireDate",
            "status", "status");

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    public EmployeeService(EmployeeRepository employeeRepository, DepartmentRepository departmentRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
    }

    @Transactional(readOnly = true)
    public EmployeePageResponse listEmployees(int page, String sort, String search, Long departmentId,
            String status) {
        if (page < 0) {
            throw new InvalidRequestException("page", NEGATIVE_PAGE_MESSAGE);
        }
        Specification<Employee> filters = EmployeeSpecifications.matchesSearch(search)
                .and(EmployeeSpecifications.inDepartment(departmentId))
                .and(EmployeeSpecifications.hasStatus(parseStatus(status)));
        Page<Employee> result = employeeRepository.findAll(filters,
                PageRequest.of(page, PAGE_SIZE, parseSort(sort)));
        return new EmployeePageResponse(result.getContent().stream().map(EmployeeService::toResponse).toList(),
                page, result.getTotalElements(), result.getTotalPages());
    }

    private static EmployeeStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }
        try {
            return EmployeeStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new InvalidRequestException("status", INVALID_STATUS_MESSAGE);
        }
    }

    private static Sort parseSort(String sort) {
        String[] parts = sort.split(",", -1);
        String fieldName = parts[0].trim();
        String property = SORT_PROPERTIES.get(fieldName);
        if (property == null || parts.length > 2) {
            throw new InvalidRequestException("sort", UNKNOWN_SORT_FIELD_MESSAGE + fieldName);
        }
        String direction = parts.length == 2 ? parts[1].trim().toLowerCase(Locale.ROOT) : "asc";
        if (!direction.equals("asc") && !direction.equals("desc")) {
            throw new InvalidRequestException("sort", INVALID_SORT_DIRECTION_MESSAGE);
        }
        // The id tie-break keeps pages stable when many rows share the sorted value.
        return Sort.by(Sort.Direction.fromString(direction), property).and(Sort.by(Sort.Direction.ASC, "id"));
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployee(Long id) {
        return employeeRepository.findById(id)
                .map(EmployeeService::toResponse)
                .orElseThrow(() -> new NotFoundException(NOT_FOUND_MESSAGE));
    }

    @Transactional
    public EmployeeResponse createEmployee(EmployeeRequest request) {
        // Stored lower case so the unique constraint treats Ana@ and ana@ as one address.
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (employeeRepository.existsByEmail(email)) {
            throw new ConflictException(DUPLICATE_EMAIL_MESSAGE);
        }
        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new InvalidRequestException("departmentId", DEPARTMENT_NOT_FOUND_MESSAGE));
        Employee manager = findActiveManager(request.managerId());

        Employee employee = new Employee(request.firstName().trim(), request.lastName().trim(), email,
                normalizePhone(request.phone()), request.jobTitle().trim(), department, manager,
                request.hireDate(), request.salary());
        return toResponse(saveOrConflict(employee));
    }

    // Reports keep their manager on purpose: only this row changes, nothing is deleted.
    @Transactional
    public EmployeeResponse deactivateEmployee(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new NotFoundException(NOT_FOUND_MESSAGE));
        if (employee.getStatus() == EmployeeStatus.INACTIVE) {
            throw new ConflictException(ALREADY_INACTIVE_MESSAGE);
        }
        employee.deactivate();
        return toResponse(employeeRepository.saveAndFlush(employee));
    }

    @Transactional
    public EmployeeResponse updateEmployee(Long id, EmployeeUpdateRequest request) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new NotFoundException(NOT_FOUND_MESSAGE));
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        // The employee's own record is excluded so resending an unchanged email is not a duplicate.
        if (employeeRepository.existsByEmailAndIdNot(email, id)) {
            throw new ConflictException(DUPLICATE_EMAIL_MESSAGE);
        }
        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new InvalidRequestException("departmentId", DEPARTMENT_NOT_FOUND_MESSAGE));
        Employee manager = resolveManagerForUpdate(employee, request.managerId());

        employee.update(request.firstName().trim(), request.lastName().trim(), email,
                normalizePhone(request.phone()), request.jobTitle().trim(), department, manager,
                request.hireDate(), request.salary(), request.status());
        return toResponse(saveOrConflict(employee));
    }

    private Employee resolveManagerForUpdate(Employee employee, Long managerId) {
        if (managerId == null) {
            return null;
        }
        if (managerId.equals(employee.getId())) {
            throw new InvalidRequestException("managerId", OWN_MANAGER_MESSAGE);
        }
        Employee current = employee.getManager();
        // Keeping the existing manager stays allowed even if that manager has since become inactive.
        Employee manager = current != null && managerId.equals(current.getId())
                ? current : findActiveManager(managerId);
        rejectReportingLoop(employee, manager);
        return manager;
    }

    private void rejectReportingLoop(Employee employee, Employee newManager) {
        Set<Long> visited = new HashSet<>();
        for (Employee ancestor = newManager; ancestor != null; ancestor = ancestor.getManager()) {
            if (ancestor.getId().equals(employee.getId())) {
                throw new InvalidRequestException("managerId", REPORTING_LOOP_MESSAGE);
            }
            // Guards against an already-corrupt chain looping forever.
            if (!visited.add(ancestor.getId())) {
                return;
            }
        }
    }

    private Employee findActiveManager(Long managerId) {
        if (managerId == null) {
            return null;
        }
        return employeeRepository.findById(managerId)
                .filter(candidate -> candidate.getStatus() == EmployeeStatus.ACTIVE)
                .orElseThrow(() -> new InvalidRequestException("managerId", INVALID_MANAGER_MESSAGE));
    }

    // The unique constraint is the backstop when two requests race past the check above.
    private Employee saveOrConflict(Employee employee) {
        try {
            return employeeRepository.saveAndFlush(employee);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException(DUPLICATE_EMAIL_MESSAGE);
        }
    }

    private static String normalizePhone(String phone) {
        return phone == null ? null : phone.trim();
    }

    private static EmployeeResponse toResponse(Employee employee) {
        Department department = employee.getDepartment();
        Employee manager = employee.getManager();
        EmployeeResponse.ManagerSummary managerSummary = manager == null ? null
                : new EmployeeResponse.ManagerSummary(manager.getId(), manager.getFirstName(),
                        manager.getLastName());
        return new EmployeeResponse(employee.getId(), employee.getFirstName(), employee.getLastName(),
                employee.getEmail(), employee.getPhone(), employee.getJobTitle(),
                new EmployeeResponse.DepartmentSummary(department.getId(), department.getName()),
                managerSummary, employee.getHireDate(), employee.getSalary(), employee.getStatus());
    }
}
