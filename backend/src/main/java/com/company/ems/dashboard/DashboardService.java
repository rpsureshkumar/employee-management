package com.company.ems.dashboard;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.company.ems.employee.EmployeeStatus;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final DashboardRepository dashboardRepository;

    public DashboardService(DashboardRepository dashboardRepository) {
        this.dashboardRepository = dashboardRepository;
    }

    public DashboardResponse loadDashboard() {
        return loadDashboard(LocalDate.now());
    }

    DashboardResponse loadDashboard(LocalDate today) {
        LocalDate firstOfMonth = today.withDayOfMonth(1);
        List<DashboardResponse.DepartmentHeadcount> perDepartment = dashboardRepository
                .countActiveEmployeesPerDepartment().stream()
                .map(row -> new DashboardResponse.DepartmentHeadcount(
                        row.getDepartmentId(), row.getName(), row.getEmployeeCount()))
                .toList();
        return new DashboardResponse(
                perDepartment,
                dashboardRepository.countHiredBetween(firstOfMonth, firstOfMonth.plusMonths(1)),
                dashboardRepository.countByStatusName(EmployeeStatus.ACTIVE.name()),
                dashboardRepository.countByStatusName(EmployeeStatus.INACTIVE.name()));
    }
}
