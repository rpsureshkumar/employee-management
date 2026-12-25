package com.company.ems.dashboard;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.company.ems.employee.Employee;

public interface DashboardRepository extends JpaRepository<Employee, Long> {

    // The status filter sits in the join so departments without active staff still appear with 0.
    @Query(value = """
            select d.id as departmentId, d.name as name, count(e.id) as employeeCount
            from departments d
            left join employees e on e.department_id = d.id and e.status = 'ACTIVE'
            group by d.id, d.name
            order by lower(d.name), d.id
            """, nativeQuery = true)
    List<DepartmentHeadcountRow> countActiveEmployeesPerDepartment();

    @Query(value = "select count(*) from employees where status = :status", nativeQuery = true)
    long countByStatusName(@Param("status") String status);

    @Query(value = "select count(*) from employees where hire_date >= :from and hire_date < :until",
            nativeQuery = true)
    long countHiredBetween(@Param("from") LocalDate from, @Param("until") LocalDate until);

    @Query(value = "select count(*) from employees where hire_date < :until", nativeQuery = true)
    long countHiredBefore(@Param("until") LocalDate until);

    @Query("select e.hireDate from Employee e where e.hireDate >= :from and e.hireDate < :until")
    List<LocalDate> findHireDatesBetween(@Param("from") LocalDate from, @Param("until") LocalDate until);

    interface DepartmentHeadcountRow {
        Long getDepartmentId();

        String getName();

        Long getEmployeeCount();
    }
}
