package com.company.ems.dashboard;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.company.ems.employee.EmployeeStatus;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final int MONTHS_SHOWN = 12;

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
                dashboardRepository.countByStatusName(EmployeeStatus.INACTIVE.name()),
                headcountPerMonth(today));
    }

    // The last 12 months ending with the current one, oldest first; months without hires show 0.
    private List<DashboardResponse.MonthlyHeadcount> headcountPerMonth(LocalDate today) {
        YearMonth current = YearMonth.from(today);
        LocalDate from = current.minusMonths(MONTHS_SHOWN - 1).atDay(1);
        LocalDate until = current.plusMonths(1).atDay(1);
        List<LocalDate> hireDates = dashboardRepository.findHireDatesBetween(from, until);
        long running = dashboardRepository.countHiredBefore(from);
        List<DashboardResponse.MonthlyHeadcount> months = new ArrayList<>();
        for (int i = MONTHS_SHOWN - 1; i >= 0; i--) {
            YearMonth month = current.minusMonths(i);
            long hires = hireDates.stream().filter(date -> YearMonth.from(date).equals(month)).count();
            running += hires;
            months.add(new DashboardResponse.MonthlyHeadcount(month.toString(), hires, running));
        }
        return months;
    }
}
