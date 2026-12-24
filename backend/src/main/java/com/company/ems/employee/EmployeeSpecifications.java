package com.company.ems.employee;

import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;

final class EmployeeSpecifications {

    private static final char LIKE_ESCAPE = '\\';

    private EmployeeSpecifications() {
    }

    static Specification<Employee> matchesSearch(String searchText) {
        if (searchText == null || searchText.isBlank()) {
            return Specification.where(null);
        }
        String pattern = "%" + escapeLike(searchText.trim().toLowerCase(Locale.ROOT)) + "%";
        return (employee, query, builder) -> {
            var firstName = builder.lower(employee.<String>get("firstName"));
            var lastName = builder.lower(employee.<String>get("lastName"));
            var fullName = builder.concat(builder.concat(firstName, " "), lastName);
            return builder.or(
                    builder.like(firstName, pattern, LIKE_ESCAPE),
                    builder.like(lastName, pattern, LIKE_ESCAPE),
                    builder.like(fullName, pattern, LIKE_ESCAPE),
                    builder.like(builder.lower(employee.<String>get("email")), pattern, LIKE_ESCAPE));
        };
    }

    static Specification<Employee> inDepartment(Long departmentId) {
        if (departmentId == null) {
            return Specification.where(null);
        }
        return (employee, query, builder) -> builder.equal(employee.get("department").get("id"), departmentId);
    }

    static Specification<Employee> hasStatus(EmployeeStatus status) {
        if (status == null) {
            return Specification.where(null);
        }
        return (employee, query, builder) -> builder.equal(employee.get("status"), status);
    }

    // Typed % and _ must match themselves, not act as wildcards.
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
