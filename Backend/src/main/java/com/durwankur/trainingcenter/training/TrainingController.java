package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/courses")
@RequiredArgsConstructor
public class TrainingController {
    private final TrainingService trainingService;
    private final CurrentUser currentUser;

    @GetMapping
    ApiResponse<PageResponse<TrainingDtos.CourseResponse>> courses(Pageable pageable) {
        return ApiResponse.ok("Courses loaded", trainingService.publicCourses(pageable));
    }

    @PostMapping("/{courseId}/enroll")
    ApiResponse<TrainingDtos.EnrollmentResponse> enroll(@PathVariable UUID courseId) {
        return ApiResponse.ok("Enrollment reserved", trainingService.enroll(currentUser.get(), courseId));
    }

    @PostMapping("/{courseId}/batches/{batchId}/enroll")
    ApiResponse<TrainingDtos.EnrollmentResponse> enrollBatch(@PathVariable UUID courseId, @PathVariable UUID batchId) {
        return ApiResponse.ok("Enrollment reserved", trainingService.enrollBatch(currentUser.get(), batchId));
    }

    @GetMapping("/{courseId}/batches")
    ApiResponse<PageResponse<TrainingDtos.BatchResponse>> publicBatches(@PathVariable UUID courseId, Pageable pageable) {
        return ApiResponse.ok("Batches loaded", trainingService.publicBatches(courseId, pageable));
    }

    @GetMapping("/enrollments/me")
    ApiResponse<PageResponse<TrainingDtos.EnrollmentResponse>> myEnrollments(Pageable pageable) {
        return ApiResponse.ok("Enrollments loaded", trainingService.myEnrollments(currentUser.get(), pageable));
    }

    @PostMapping("/{courseId}/reviews")
    ApiResponse<TrainingDtos.ReviewResponse> review(@PathVariable UUID courseId, @Valid @RequestBody TrainingDtos.ReviewRequest request) {
        return ApiResponse.ok("Review saved", trainingService.review(currentUser.get(), courseId, request));
    }

    @GetMapping("/{courseId}/reviews")
    ApiResponse<PageResponse<TrainingDtos.ReviewResponse>> reviews(@PathVariable UUID courseId, Pageable pageable) {
        return ApiResponse.ok("Reviews loaded", trainingService.reviews(courseId, pageable));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','SUPER_ADMIN')")
    ApiResponse<PageResponse<TrainingDtos.CourseResponse>> adminCourses(Pageable pageable) {
        return ApiResponse.ok("Courses loaded", trainingService.adminCourses(pageable));
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.CourseResponse> create(@Valid @RequestBody TrainingDtos.CourseRequest request) {
        return ApiResponse.ok("Course created", trainingService.saveCourse(null, request, currentUser.get()));
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.CourseResponse> update(@PathVariable UUID id, @Valid @RequestBody TrainingDtos.CourseRequest request) {
        return ApiResponse.ok("Course updated", trainingService.saveCourse(id, request, currentUser.get()));
    }

    @PatchMapping("/admin/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.CourseResponse> updateStatus(@PathVariable UUID id, @Valid @RequestBody TrainingDtos.UpdateCourseStatusRequest request) {
        return ApiResponse.ok("Course status updated", trainingService.updateCourseStatus(id, request, currentUser.get()));
    }

    @GetMapping("/admin/{courseId}/batches")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PageResponse<TrainingDtos.BatchResponse>> adminBatches(@PathVariable UUID courseId, Pageable pageable) {
        return ApiResponse.ok("Batches loaded", trainingService.adminBatches(courseId, pageable));
    }

    @PostMapping("/admin/{courseId}/batches")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.BatchResponse> createBatch(@PathVariable UUID courseId, @Valid @RequestBody TrainingDtos.BatchRequest request) {
        return ApiResponse.ok("Batch created", trainingService.saveBatch(courseId, null, request, currentUser.get()));
    }

    @PutMapping("/admin/{courseId}/batches/{batchId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.BatchResponse> updateBatch(@PathVariable UUID courseId, @PathVariable UUID batchId, @Valid @RequestBody TrainingDtos.BatchRequest request) {
        return ApiResponse.ok("Batch updated", trainingService.saveBatch(courseId, batchId, request, currentUser.get()));
    }

    @PatchMapping("/admin/batches/{batchId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.BatchResponse> batchStatus(@PathVariable UUID batchId, @Valid @RequestBody TrainingDtos.BatchStatusRequest request) {
        return ApiResponse.ok("Batch status updated", trainingService.updateBatchStatus(batchId, request, currentUser.get()));
    }

    @GetMapping("/admin/enrollments")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PageResponse<TrainingDtos.EnrollmentResponse>> allEnrollments(Pageable pageable) {
        return ApiResponse.ok("Enrollments loaded", trainingService.allEnrollments(pageable));
    }

    @PatchMapping("/admin/enrollments/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.EnrollmentResponse> updateEnrollmentStatus(@PathVariable UUID id, @Valid @RequestBody TrainingDtos.UpdateEnrollmentStatusRequest request) {
        return ApiResponse.ok("Enrollment status updated", trainingService.updateEnrollmentStatus(id, request, currentUser.get()));
    }

    @PatchMapping("/admin/enrollments/{id}/batch")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.EnrollmentResponse> transferEnrollmentBatch(@PathVariable UUID id, @Valid @RequestBody TrainingDtos.TransferEnrollmentBatchRequest request) {
        return ApiResponse.ok("Enrollment batch updated", trainingService.transferEnrollmentBatch(id, request, currentUser.get()));
    }

    @GetMapping("/admin/{id}/batch")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF','SUPER_ADMIN')")
    ApiResponse<TrainingDtos.CourseBatchResponse> batch(
            @PathVariable UUID id,
            @RequestParam(required = false) UUID batchId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) EnrollmentStatus status,
            Pageable pageable
    ) {
        return ApiResponse.ok("Batch loaded", trainingService.batch(id, batchId, keyword, status, pageable));
    }

    /** Admin: offline / cash enrollment of a student */
    @PostMapping("/admin/enrollments/offline")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TrainingDtos.EnrollmentResponse> offlineEnroll(
            @Valid @RequestBody TrainingDtos.OfflineEnrollRequest request) {
        return ApiResponse.ok("Student enrolled (offline)", trainingService.offlineEnroll(request, currentUser.get()));
    }

    /** Public: fetch structured modules for a course */
    @GetMapping("/{courseId}/modules")
    ApiResponse<java.util.List<TrainingDtos.CourseModuleResponse>> courseModules(@PathVariable UUID courseId) {
        return ApiResponse.ok("Modules loaded", trainingService.getCourseModules(courseId));
    }
}
