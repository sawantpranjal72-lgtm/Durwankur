package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.CourseBatchStatus;
import com.durwankur.trainingcenter.common.enums.CourseStatus;
import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class TrainingDtos {
    private TrainingDtos() {}

    // ── Course Module DTOs ──────────────────────────────────────
    public record CourseModuleRequest(
            @NotBlank String title,
            String description,
            List<String> descriptionPoints,
            int sortOrder,
            int durationHours,
            String iconName
    ) {}

    public record CourseModuleResponse(
            UUID id,
            String title,
            String description,
            List<String> descriptionPoints,
            int sortOrder,
            int durationHours,
            String iconName
    ) {
        public static CourseModuleResponse from(com.durwankur.trainingcenter.training.CourseModule m) {
            return new CourseModuleResponse(
                    m.getId(), m.getTitle(), m.getDescription(),
                    JsonLists.outcomes(m.getDescriptionPointsJson()),
                    m.getSortOrder(), m.getDurationHours(), m.getIconName());
        }
    }

    // ── Offline Enrollment (Admin adds student directly) ────────
    public enum PaymentMode { ONLINE, OFFLINE, WAIVED }

    public record OfflineEnrollRequest(
            @NotNull UUID courseId,
            UUID batchId,
            /** Existing user id OR null → create guest */
            UUID userId,
            /** If userId null, these are used to create/find user */
            String studentName,
            String studentEmail,
            String studentPhone,
            @NotNull @DecimalMin("0.00") BigDecimal amount,
            @NotNull PaymentMode paymentMode,
            String paymentReference,
            String note
    ) {}

    public record CourseRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 180) String slug,
            @NotBlank String summary,
            @NotNull @DecimalMin("0.00") BigDecimal price,
            @DecimalMin("0.00") BigDecimal bookingAmount,
            String durationLabel,
            String certification,
            String trainerName,
            String imageUrl,
            String location,
            String batchCode,
            List<String> outcomes,
            List<CourseModule> syllabus,
            @Min(1) int seatCapacity,
            LocalDate startDate,
            LocalDate endDate,
            CourseStatus status,
            /** New: structured course modules (replaces/supplements syllabusJson) */
            List<CourseModuleRequest> modules
    ) {}

    /** Legacy syllabus module DTO (JSON stored in syllabusJson column) */
    public record SyllabusItem(String name, List<String> topics) {}

    public record CourseModule(String name, List<String> topics) {}

    public record BatchRequest(
            @NotBlank @Size(max = 120) String batchCode,
            @Size(max = 180) String title,
            String trainerName,
            String location,
            String scheduleLabel,
            LocalDate startDate,
            LocalDate endDate,
            @Min(1) int seatCapacity,
            @DecimalMin("0.00") BigDecimal bookingAmount,
            CourseBatchStatus status,
            String notes
    ) {}

    public record BatchStatusRequest(@NotNull CourseBatchStatus status, String reason) {}

    public record BatchResponse(
            UUID id,
            UUID courseId,
            String courseTitle,
            String batchCode,
            String title,
            String trainerName,
            String location,
            String scheduleLabel,
            LocalDate startDate,
            LocalDate endDate,
            int seatCapacity,
            int seatsBooked,
            int seatsAvailable,
            int offlineSeatsBooked,
            int onlineSeatsBooked,
            BigDecimal bookingAmount,
            CourseBatchStatus status,
            String notes,
            Instant createdAt
    ) {
        public static BatchResponse from(CourseBatch batch) {
            int offline = batch.getOfflineSeatsBooked();
            int online  = Math.max(0, batch.getSeatsBooked() - offline);
            return new BatchResponse(
                    batch.getId(),
                    batch.getCourse().getId(),
                    batch.getCourse().getTitle(),
                    batch.getBatchCode(),
                    batch.getTitle(),
                    batch.getTrainerName(),
                    batch.getLocation(),
                    batch.getScheduleLabel(),
                    batch.getStartDate(),
                    batch.getEndDate(),
                    batch.getSeatCapacity(),
                    batch.getSeatsBooked(),
                    Math.max(0, batch.getSeatCapacity() - batch.getSeatsBooked()),
                    offline,
                    online,
                    batch.getBookingAmount(),
                    batch.getStatus(),
                    batch.getNotes(),
                    batch.getCreatedAt()
            );
        }
    }

    public record CourseResponse(
            UUID id,
            String title,
            String slug,
            String summary,
            BigDecimal price,
            BigDecimal bookingAmount,
            String durationLabel,
            String certification,
            String trainerName,
            String imageUrl,
            String location,
            String batchCode,
            List<String> outcomes,
            List<CourseModule> syllabus,
            int seatCapacity,
            int seatsBooked,
            int seatsAvailable,
            LocalDate startDate,
            LocalDate endDate,
            CourseStatus status,
            List<BatchResponse> batches,
            List<CourseModuleResponse> modules
    ) {
        public static CourseResponse from(Course course) {
            return from(course, false);
        }

        public static CourseResponse publicFrom(Course course) {
            return from(course, true);
        }

        private static CourseResponse from(com.durwankur.trainingcenter.training.Course course, boolean publicOnly) {
            List<BatchResponse> batches = course.getBatches() == null
                    ? List.of()
                    : course.getBatches().stream()
                    .filter(batch -> !publicOnly
                            || batch.getStatus() == CourseBatchStatus.OPEN
                            || batch.getStatus() == CourseBatchStatus.RUNNING)
                    .map(BatchResponse::from)
                    .toList();
            List<CourseModuleResponse> modules = course.getModules() == null
                    ? List.of()
                    : course.getModules().stream().map(CourseModuleResponse::from).toList();
            return new CourseResponse(
                    course.getId(),
                    course.getTitle(),
                    course.getSlug(),
                    course.getSummary(),
                    course.getPrice(),
                    course.getBookingAmount(),
                    course.getDurationLabel(),
                    course.getCertification(),
                    course.getTrainerName(),
                    course.getImageUrl(),
                    course.getLocation(),
                    course.getBatchCode(),
                    JsonLists.outcomes(course.getOutcomesJson()),
                    JsonLists.modules(course.getSyllabusJson()),
                    course.getSeatCapacity(),
                    course.getSeatsBooked(),
                    Math.max(0, course.getSeatCapacity() - course.getSeatsBooked()),
                    course.getStartDate(),
                    course.getEndDate(),
                    course.getStatus(),
                    batches,
                    modules
            );
        }
    }

    public record UpdateCourseStatusRequest(@NotNull CourseStatus status, String reason) {}

    public record UpdateEnrollmentStatusRequest(@NotNull EnrollmentStatus status, String note) {}

    public record TransferEnrollmentBatchRequest(@NotNull UUID batchId, String note) {}

    public record EnrollmentResponse(
            UUID id,
            String enrollmentNumber,
            UUID courseId,
            String courseTitle,
            UUID batchId,
            String batchCode,
            String batchTitle,
            CourseResponse course,
            BigDecimal amount,
            BigDecimal amountPaid,
            EnrollmentStatus status,
            String statusNote,
            Instant createdAt,
            Instant enrolledAt,
            Instant completedAt
    ) {
        public static EnrollmentResponse from(Enrollment enrollment) {
            return new EnrollmentResponse(
                    enrollment.getId(),
                    enrollment.getEnrollmentNumber(),
                    enrollment.getCourse().getId(),
                    enrollment.getCourse().getTitle(),
                    enrollment.getBatch() == null ? null : enrollment.getBatch().getId(),
                    enrollment.getBatch() == null ? null : enrollment.getBatch().getBatchCode(),
                    enrollment.getBatch() == null ? null : enrollment.getBatch().getTitle(),
                    CourseResponse.from(enrollment.getCourse()),
                    enrollment.getAmount(),
                    enrollment.getAmount(),
                    enrollment.getStatus(),
                    enrollment.getStatusNote(),
                    enrollment.getCreatedAt(),
                    enrollment.getCreatedAt(),
                    enrollment.getCompletedAt()
            );
        }
    }

    public record BatchStudentResponse(
            UUID enrollmentId,
            String enrollmentNumber,
            UUID studentId,
            String studentName,
            String email,
            String phone,
            UUID batchId,
            String batchCode,
            EnrollmentStatus status,
            BigDecimal amount,
            Instant enrolledAt,
            Instant completedAt
    ) {
        public static BatchStudentResponse from(Enrollment enrollment) {
            return new BatchStudentResponse(
                    enrollment.getId(),
                    enrollment.getEnrollmentNumber(),
                    enrollment.getUser().getId(),
                    enrollment.getUser().getFullName(),
                    enrollment.getUser().getEmail(),
                    enrollment.getUser().getPhone(),
                    enrollment.getBatch() == null ? null : enrollment.getBatch().getId(),
                    enrollment.getBatch() == null ? null : enrollment.getBatch().getBatchCode(),
                    enrollment.getStatus(),
                    enrollment.getAmount(),
                    enrollment.getCreatedAt(),
                    enrollment.getCompletedAt()
            );
        }
    }

    public record CourseBatchResponse(
            CourseResponse course,
            List<BatchResponse> batches,
            BatchResponse selectedBatch,
            long reserved,
            long paid,
            long completed,
            long cancelled,
            PageResponse<BatchStudentResponse> students
    ) {}

    public record ReviewRequest(@Min(1) @Max(5) int rating, @NotBlank String comment) {}

    public record ReviewResponse(UUID id, String userName, int rating, String comment, Instant createdAt) {
        public static ReviewResponse from(CourseReview review) {
            return new ReviewResponse(review.getId(), review.getUser().getFullName(), review.getRating(), review.getComment(), review.getCreatedAt());
        }
    }
}
