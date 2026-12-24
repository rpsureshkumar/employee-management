package com.company.ems.employee;

import java.util.List;

public record EmployeePageResponse(List<EmployeeResponse> items, int page, long totalItems, int totalPages) {
}
