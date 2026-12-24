package com.company.ems.department;

import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.company.ems.error.ConflictException;
import com.company.ems.error.NotFoundException;

@Service
public class DepartmentService {

    static final String NOT_FOUND_MESSAGE = "Department not found";
    static final String DUPLICATE_MESSAGE = "A department with that name already exists";

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> listDepartments() {
        return departmentRepository.findAllWithEmployeeCount().stream()
                .map(DepartmentService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getDepartment(Long id) {
        return departmentRepository.findSummaryById(id)
                .map(DepartmentService::toResponse)
                .orElseThrow(() -> new NotFoundException(NOT_FOUND_MESSAGE));
    }

    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String name = request.name().trim();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException(DUPLICATE_MESSAGE);
        }
        Department saved = saveOrConflict(new Department(name, normalizeDescription(request.description())));
        return new DepartmentResponse(saved.getId(), saved.getName(), saved.getDescription(), 0);
    }

    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException(NOT_FOUND_MESSAGE));
        String name = request.name().trim();
        if (departmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException(DUPLICATE_MESSAGE);
        }
        department.rename(name, normalizeDescription(request.description()));
        saveOrConflict(department);
        return getDepartment(id);
    }

    // The unique constraint is the backstop when two requests race past the check above.
    private Department saveOrConflict(Department department) {
        try {
            return departmentRepository.saveAndFlush(department);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException(DUPLICATE_MESSAGE);
        }
    }

    private static String normalizeDescription(String description) {
        return description == null || description.isBlank() ? null : description.trim();
    }

    private static DepartmentResponse toResponse(DepartmentRepository.DepartmentSummary summary) {
        return new DepartmentResponse(summary.getId(), summary.getName(), summary.getDescription(),
                summary.getEmployeeCount());
    }
}
