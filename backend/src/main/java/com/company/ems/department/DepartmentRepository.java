package com.company.ems.department;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    // One grouped query so the list never costs a lookup per department.
    @Query(value = """
            select d.id as id, d.name as name, d.description as description, count(e.id) as employeeCount
            from departments d
            left join employees e on e.department_id = d.id
            group by d.id, d.name, d.description
            order by lower(d.name), d.id
            """, nativeQuery = true)
    List<DepartmentSummary> findAllWithEmployeeCount();

    @Query(value = """
            select d.id as id, d.name as name, d.description as description, count(e.id) as employeeCount
            from departments d
            left join employees e on e.department_id = d.id
            where d.id = :id
            group by d.id, d.name, d.description
            """, nativeQuery = true)
    Optional<DepartmentSummary> findSummaryById(@Param("id") Long id);

    interface DepartmentSummary {
        Long getId();

        String getName();

        String getDescription();

        Long getEmployeeCount();
    }
}
