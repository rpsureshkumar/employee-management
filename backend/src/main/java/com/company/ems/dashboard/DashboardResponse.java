package com.company.ems.dashboard;

import java.util.List;

public record DashboardResponse(
        List<DepartmentHeadcount> employeesPerDepartment,
        long newHiresThisMonth,
        long activeCount,
        long inactiveCount,
        List<MonthlyHeadcount> headcountPerMonth) {

    public record DepartmentHeadcount(Long departmentId, String name, long count) {
    }

    /** One calendar month ("2026-03"): people hired in it and everyone hired up to its end. */
    public record MonthlyHeadcount(String month, long hires, long headcount) {
    }
}
