package com.company.ems.employee;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EmployeeResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone,
        String jobTitle,
        DepartmentSummary department,
        ManagerSummary manager,
        LocalDate hireDate,
        BigDecimal salary,
        EmployeeStatus status) {

    public record DepartmentSummary(Long id, String name) {
    }

    public record ManagerSummary(Long id, String firstName, String lastName) {
    }
}
