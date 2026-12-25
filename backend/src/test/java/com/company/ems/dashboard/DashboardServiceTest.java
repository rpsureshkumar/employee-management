package com.company.ems.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

class DashboardServiceTest {

    private final DashboardRepository dashboardRepository = mock(DashboardRepository.class);
    private final DashboardService dashboardService = new DashboardService(dashboardRepository);

    @Test
    void asksForHiresFromFirstOfMonthUpToFirstOfNextMonth() {
        LocalDate first = LocalDate.of(2026, 12, 1);
        when(dashboardRepository.countHiredBetween(first, LocalDate.of(2027, 1, 1))).thenReturn(3L);
        when(dashboardRepository.countByStatusName("ACTIVE")).thenReturn(8L);
        when(dashboardRepository.countByStatusName("INACTIVE")).thenReturn(2L);
        when(dashboardRepository.countActiveEmployeesPerDepartment()).thenReturn(List.of());

        DashboardResponse response = dashboardService.loadDashboard(LocalDate.of(2026, 12, 24));

        assertThat(response.newHiresThisMonth()).isEqualTo(3);
        assertThat(response.activeCount()).isEqualTo(8);
        assertThat(response.inactiveCount()).isEqualTo(2);
        assertThat(response.employeesPerDepartment()).isEmpty();
    }

    @Test
    void listsTwelveMonthsOldestFirstWithRunningHeadcount() {
        when(dashboardRepository.countHiredBefore(LocalDate.of(2026, 1, 1))).thenReturn(10L);
        when(dashboardRepository.findHireDatesBetween(LocalDate.of(2026, 1, 1), LocalDate.of(2027, 1, 1)))
                .thenReturn(List.of(LocalDate.of(2026, 3, 5), LocalDate.of(2026, 3, 20), LocalDate.of(2026, 12, 1)));
        when(dashboardRepository.countActiveEmployeesPerDepartment()).thenReturn(List.of());

        List<DashboardResponse.MonthlyHeadcount> months =
                dashboardService.loadDashboard(LocalDate.of(2026, 12, 24)).headcountPerMonth();

        assertThat(months).hasSize(12);
        assertThat(months.get(0)).isEqualTo(new DashboardResponse.MonthlyHeadcount("2026-01", 0, 10));
        assertThat(months.get(2)).isEqualTo(new DashboardResponse.MonthlyHeadcount("2026-03", 2, 12));
        assertThat(months.get(11)).isEqualTo(new DashboardResponse.MonthlyHeadcount("2026-12", 1, 13));
    }
}
