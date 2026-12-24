package com.company.ems.department;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import com.company.ems.error.ConflictException;
import com.company.ems.error.NotFoundException;

class DepartmentServiceTest {

    private final DepartmentRepository repository = mock(DepartmentRepository.class);
    private final DepartmentService service = new DepartmentService(repository);

    @Test
    void createTrimsNameBeforeChecking() {
        when(repository.existsByNameIgnoreCase("Finance")).thenReturn(false);
        when(repository.saveAndFlush(any(Department.class))).thenAnswer(call -> call.getArgument(0));

        DepartmentResponse created = service.createDepartment(new DepartmentRequest("  Finance ", " "));

        assertThat(created.name()).isEqualTo("Finance");
        assertThat(created.description()).isNull();
        assertThat(created.employeeCount()).isZero();
    }

    @Test
    void createReportsConflictWhenNameExists() {
        when(repository.existsByNameIgnoreCase("finance")).thenReturn(true);

        assertThatThrownBy(() -> service.createDepartment(new DepartmentRequest(" finance ", null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void createMapsUniqueConstraintViolationToConflict() {
        when(repository.saveAndFlush(any(Department.class))).thenThrow(new DataIntegrityViolationException("dup"));

        assertThatThrownBy(() -> service.createDepartment(new DepartmentRequest("Finance", null)))
                .isInstanceOf(ConflictException.class)
                .hasMessage("A department with that name already exists");
    }

    @Test
    void getReportsNotFoundForUnknownId() {
        when(repository.findSummaryById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getDepartment(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Department not found");
    }

    @Test
    void updateReportsNotFoundForUnknownId() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateDepartment(999L, new DepartmentRequest("Ops", null)))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void updateReportsConflictWhenAnotherDepartmentHasName() {
        when(repository.findById(1L)).thenReturn(Optional.of(new Department("Legal", null)));
        when(repository.existsByNameIgnoreCaseAndIdNot("Finance", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.updateDepartment(1L, new DepartmentRequest("Finance", null)))
                .isInstanceOf(ConflictException.class);
    }

    private DepartmentRepository.DepartmentSummary summaryWithEmployees(long employeeCount) {
        DepartmentRepository.DepartmentSummary summary = mock(DepartmentRepository.DepartmentSummary.class);
        when(summary.getEmployeeCount()).thenReturn(employeeCount);
        return summary;
    }

    @Test
    void deleteRemovesDepartmentWithoutEmployees() {
        DepartmentRepository.DepartmentSummary summary = summaryWithEmployees(0);
        when(repository.findSummaryById(1L)).thenReturn(Optional.of(summary));

        service.deleteDepartment(1L);

        verify(repository).deleteById(1L);
    }

    @Test
    void deleteReportsConflictWhenDepartmentHasEmployees() {
        DepartmentRepository.DepartmentSummary summary = summaryWithEmployees(3);
        when(repository.findSummaryById(1L)).thenReturn(Optional.of(summary));

        assertThatThrownBy(() -> service.deleteDepartment(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessage("This department still has employees and cannot be deleted");
        verify(repository, never()).deleteById(any());
    }

    @Test
    void deleteReportsNotFoundForUnknownId() {
        when(repository.findSummaryById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.deleteDepartment(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Department not found");
    }

    @Test
    void deleteMapsForeignKeyViolationToConflict() {
        DepartmentRepository.DepartmentSummary summary = summaryWithEmployees(0);
        when(repository.findSummaryById(1L)).thenReturn(Optional.of(summary));
        doThrow(new DataIntegrityViolationException("fk")).when(repository).flush();

        assertThatThrownBy(() -> service.deleteDepartment(1L)).isInstanceOf(ConflictException.class);
    }

    @Test
    void listAsksRepositoryForCountedDepartments() {
        service.listDepartments();

        verify(repository).findAllWithEmployeeCount();
    }
}
