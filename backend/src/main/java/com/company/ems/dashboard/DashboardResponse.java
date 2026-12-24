package com.company.ems.dashboard;

import java.util.List;

public record DashboardResponse(
        List<DepartmentHeadcount> employeesPerDepartment,
        long newHiresThisMonth,
        long activeCount,
        long inactiveCount) {

    public record DepartmentHeadcount(Long departmentId, String name, long count) {
    }
}
