package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.CourseBatchStatus;
import com.durwankur.trainingcenter.common.enums.CourseStatus;
import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.NotificationService;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.user.UserRepository;

@Service
@RequiredArgsConstructor
public class TrainingService {
    private final CourseRepository courseRepository;
    private final CourseBatchRepository batchRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseReviewRepository reviewRepository;
    private final CourseModuleRepository moduleRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final UserRepository userRepository;
    private final com.durwankur.trainingcenter.payment.PaymentService paymentService;
    private final com.durwankur.trainingcenter.auth.AuthService authService;

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.CourseResponse> publicCourses(Pageable pageable) {
        return PageResponse.from(courseRepository.findByStatus(CourseStatus.PUBLISHED, pageable).map(TrainingDtos.CourseResponse::publicFrom));
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.CourseResponse> adminCourses(Pageable pageable) {
        return PageResponse.from(courseRepository.findAll(pageable).map(TrainingDtos.CourseResponse::from));
    }

    /** Loads Course with both batches and modules eagerly in a single query.
     *  Safe now that both collections are Set (not List/bag) — no MultipleBagFetchException. */
    private Course loadCourseEager(UUID id) {
        return courseRepository.findByIdEager(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    @Transactional
    public TrainingDtos.CourseResponse saveCourse(UUID id, TrainingDtos.CourseRequest request, AppUser actor) {
        Course course = id == null ? new Course() : loadCourseEager(id);
        validateCourseRequest(course, request);
        course.setTitle(request.title());
        course.setSlug(request.slug());
        course.setSummary(request.summary());
        course.setPrice(request.price());
        course.setBookingAmount(request.bookingAmount() == null ? BigDecimal.ZERO : request.bookingAmount());
        course.setDurationLabel(request.durationLabel());
        course.setCertification(request.certification());
        course.setTrainerName(request.trainerName());
        course.setImageUrl(request.imageUrl());
        course.setLocation(request.location());
        course.setBatchCode(request.batchCode());
        course.setOutcomesJson(JsonLists.stringify(request.outcomes()));
        course.setSyllabusJson(JsonLists.stringify(request.syllabus()));
        course.setSeatCapacity(request.seatCapacity());
        course.setStartDate(request.startDate());
        course.setEndDate(request.endDate());
        course.setStatus(request.status() == null ? CourseStatus.DRAFT : request.status());
        courseRepository.save(course);
        // ── Save structured modules ──────────────────────────────
        if (request.modules() != null) {
            // deleteByCourseId has flushAutomatically + clearAutomatically so the DELETEs
            // hit the DB immediately and Hibernate's first-level cache is evicted before
            // the new INSERTs — prevents OptimisticLockingFailureException on the version column.
            moduleRepository.deleteByCourseId(course.getId());
            course.getModules().clear(); // keep in-memory Set in sync

            List<CourseModule> modules = new java.util.ArrayList<>();
            for (int i = 0; i < request.modules().size(); i++) {
                TrainingDtos.CourseModuleRequest mr = request.modules().get(i);
                CourseModule mod = new CourseModule();
                mod.setCourse(course);
                mod.setTitle(mr.title());
                mod.setDescription(mr.description());
                mod.setDescriptionPointsJson(JsonLists.stringify(mr.descriptionPoints()));
                mod.setSortOrder(mr.sortOrder() > 0 ? mr.sortOrder() : i + 1);
                mod.setDurationHours(mr.durationHours());
                mod.setIconName(mr.iconName());
                modules.add(mod);
            }
            List<CourseModule> saved = moduleRepository.saveAll(modules);
            course.getModules().addAll(saved);
        }
        // Only create a default batch when creating a NEW course and batchCode is provided
        if (id == null && request.batchCode() != null && !request.batchCode().isBlank()) {
            CourseBatch batch = applyBatch(new CourseBatch(), course, new TrainingDtos.BatchRequest(
                    request.batchCode(),
                    request.batchCode(),
                    request.trainerName(),
                    request.location(),
                    request.durationLabel(),
                    request.startDate(),
                    request.endDate(),
                    request.seatCapacity(),
                    request.bookingAmount(),
                    request.status() == CourseStatus.PUBLISHED ? CourseBatchStatus.OPEN : CourseBatchStatus.DRAFT,
                    null
            ));
            course.getBatches().add(batch);
            batchRepository.save(batch);
        }
        syncCourseSeatTotals(course);
        auditService.log(actor.getEmail(), id == null ? "CREATE_COURSE" : "UPDATE_COURSE", "COURSE", course.getId().toString(), course.getSlug());
        return TrainingDtos.CourseResponse.from(course);
    }

    @Transactional
    public TrainingDtos.CourseResponse updateCourseStatus(UUID id, TrainingDtos.UpdateCourseStatusRequest request, AppUser actor) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        if (request.status() == CourseStatus.PUBLISHED) {
            validatePublishable(course);
        }
        CourseStatus previous = course.getStatus();
        course.setStatus(request.status());
        auditService.log(actor.getEmail(), "UPDATE_COURSE_STATUS", "COURSE", id.toString(), previous + " -> " + request.status());
        notifyCourseStudents(course, "Course status updated", statusMessage(course, previous, request.status(), request.reason()));
        return TrainingDtos.CourseResponse.from(course);
    }

    @Transactional
    public TrainingDtos.EnrollmentResponse enroll(AppUser user, UUID courseId) {
        Course course = courseRepository.findLockedById(courseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Course is not open for enrollment");
        }
        List<CourseBatch> openBatches = batchRepository.findByCourseAndStatusInOrderByStartDateAscCreatedAtAsc(
                course, List.of(CourseBatchStatus.OPEN, CourseBatchStatus.RUNNING));
        if (!openBatches.isEmpty()) {
            CourseBatch batch = batchRepository.findLockedById(openBatches.get(0).getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
            return reserveSeat(user, course, batch);
        }
        return reserveSeat(user, course, null);
    }

    @Transactional
    public TrainingDtos.EnrollmentResponse enrollBatch(AppUser user, UUID batchId) {
        CourseBatch batch = batchRepository.findLockedById(batchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
        Course course = batch.getCourse();
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Course is not open for enrollment");
        }
        return reserveSeat(user, course, batch);
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.EnrollmentResponse> myEnrollments(AppUser user, Pageable pageable) {
        return PageResponse.from(enrollmentRepository.findByUserOrderByCreatedAtDesc(user, pageable).map(TrainingDtos.EnrollmentResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.EnrollmentResponse> allEnrollments(Pageable pageable) {
        return PageResponse.from(enrollmentRepository.findAll(pageable).map(TrainingDtos.EnrollmentResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.BatchResponse> publicBatches(UUID courseId, Pageable pageable) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        return PageResponse.from(batchRepository.findByCourseAndStatusInOrderByStartDateAscCreatedAtAsc(
                        course, List.of(CourseBatchStatus.OPEN, CourseBatchStatus.RUNNING), pageable)
                .map(TrainingDtos.BatchResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.BatchResponse> adminBatches(UUID courseId, Pageable pageable) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        return PageResponse.from(batchRepository.findByCourseOrderByStartDateAscCreatedAtAsc(course, pageable)
                .map(TrainingDtos.BatchResponse::from));
    }

    @Transactional
    public TrainingDtos.BatchResponse saveBatch(UUID courseId, UUID batchId, TrainingDtos.BatchRequest request, AppUser actor) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        CourseBatch batch = batchId == null ? new CourseBatch() : batchRepository.findById(batchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
        if (batchId != null && !batch.getCourse().getId().equals(courseId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Batch does not belong to this course");
        }
        applyBatch(batch, course, request);
        batchRepository.save(batch);
        if (!course.getBatches().contains(batch)) {
            course.getBatches().add(batch);
        }
        syncCourseSeatTotals(course);
        auditService.log(actor.getEmail(), batchId == null ? "CREATE_COURSE_BATCH" : "UPDATE_COURSE_BATCH", "COURSE_BATCH", batch.getId().toString(), batch.getBatchCode());
        return TrainingDtos.BatchResponse.from(batch);
    }

    @Transactional
    public TrainingDtos.BatchResponse updateBatchStatus(UUID batchId, TrainingDtos.BatchStatusRequest request, AppUser actor) {
        CourseBatch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
        if (request.status() == CourseBatchStatus.OPEN && batch.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Publish the course before opening a batch");
        }
        CourseBatchStatus previous = batch.getStatus();
        batch.setStatus(request.status());
        syncCourseSeatTotals(batch.getCourse());
        auditService.log(actor.getEmail(), "UPDATE_BATCH_STATUS", "COURSE_BATCH", batchId.toString(), previous + " -> " + request.status());
        notifyBatchStudents(batch, "Batch status updated", batchStatusMessage(batch, previous, request.status(), request.reason()));
        return TrainingDtos.BatchResponse.from(batch);
    }

    @Transactional(readOnly = true)
    public TrainingDtos.CourseBatchResponse batch(UUID courseId, UUID batchId, String keyword, EnrollmentStatus status, Pageable pageable) {
        Course course = loadCourseEager(courseId);
        List<TrainingDtos.BatchResponse> batches = batchRepository.findByCourseOrderByStartDateAscCreatedAtAsc(course, Pageable.unpaged())
                .stream()
                .map(TrainingDtos.BatchResponse::from)
                .toList();
        CourseBatch selected = selectedBatch(course, batchId);
        Page<Enrollment> enrollments = selected == null
                ? enrollmentRepository.searchByCourse(course, blankToNull(keyword), status, pageable)
                : enrollmentRepository.searchByBatch(selected, blankToNull(keyword), status, pageable);
        return new TrainingDtos.CourseBatchResponse(
                TrainingDtos.CourseResponse.from(course),
                batches,
                selected == null ? null : TrainingDtos.BatchResponse.from(selected),
                selected == null ? enrollmentRepository.countByCourseAndStatus(course, EnrollmentStatus.RESERVED) : enrollmentRepository.countByBatchAndStatus(selected, EnrollmentStatus.RESERVED),
                selected == null ? enrollmentRepository.countByCourseAndStatus(course, EnrollmentStatus.PAID) : enrollmentRepository.countByBatchAndStatus(selected, EnrollmentStatus.PAID),
                selected == null ? enrollmentRepository.countByCourseAndStatus(course, EnrollmentStatus.COMPLETED) : enrollmentRepository.countByBatchAndStatus(selected, EnrollmentStatus.COMPLETED),
                selected == null ? enrollmentRepository.countByCourseAndStatus(course, EnrollmentStatus.CANCELLED) : enrollmentRepository.countByBatchAndStatus(selected, EnrollmentStatus.CANCELLED),
                PageResponse.from(enrollments.map(TrainingDtos.BatchStudentResponse::from))
        );
    }

    @Transactional
    public TrainingDtos.EnrollmentResponse transferEnrollmentBatch(UUID id, TrainingDtos.TransferEnrollmentBatchRequest request, AppUser actor) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Enrollment not found"));
        CourseBatch targetBatch = batchRepository.findLockedById(request.batchId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
        if (!targetBatch.getCourse().getId().equals(enrollment.getCourse().getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Target batch belongs to another course");
        }
        CourseBatch currentBatch = enrollment.getBatch();
        if (currentBatch != null && currentBatch.getId().equals(targetBatch.getId())) {
            enrollment.setStatusNote(blankToNull(request.note()));
            return TrainingDtos.EnrollmentResponse.from(enrollment);
        }
        enrollmentRepository.findByUserAndBatch(enrollment.getUser(), targetBatch).ifPresent(existing -> {
            if (!existing.getId().equals(enrollment.getId())) {
                throw new ApiException(HttpStatus.CONFLICT, "Student already has an enrollment in the selected batch");
            }
        });
        if (!List.of(CourseBatchStatus.DRAFT, CourseBatchStatus.OPEN, CourseBatchStatus.RUNNING).contains(targetBatch.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Target batch is not accepting students");
        }
        if (countsAsBooked(enrollment.getStatus())) {
            if (targetBatch.getSeatsBooked() >= targetBatch.getSeatCapacity()) {
                throw new ApiException(HttpStatus.CONFLICT, "No seats available in target batch");
            }
            if (currentBatch != null && currentBatch.getSeatsBooked() > 0) {
                currentBatch.setSeatsBooked(currentBatch.getSeatsBooked() - 1);
            }
            targetBatch.setSeatsBooked(targetBatch.getSeatsBooked() + 1);
        }
        enrollment.setBatch(targetBatch);
        enrollment.setStatusNote(blankToNull(request.note()));
        syncCourseSeatTotals(enrollment.getCourse());
        String note = isBlank(request.note())
                ? "Your enrollment has been moved to batch " + targetBatch.getBatchCode() + "."
                : request.note().trim();
        notificationService.notify(enrollment.getUser(), NotificationType.COURSE_ENROLLMENT,
                "Batch assignment updated", note, true);
        auditService.log(actor.getEmail(), "TRANSFER_ENROLLMENT_BATCH", "ENROLLMENT", id.toString(), targetBatch.getBatchCode());
        return TrainingDtos.EnrollmentResponse.from(enrollment);
    }

    @Transactional
    public TrainingDtos.EnrollmentResponse updateEnrollmentStatus(UUID id, TrainingDtos.UpdateEnrollmentStatusRequest request, AppUser actor) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Enrollment not found"));
        EnrollmentStatus previous = enrollment.getStatus();
        if (previous == request.status()) {
            enrollment.setStatusNote(blankToNull(request.note()));
            return TrainingDtos.EnrollmentResponse.from(enrollment);
        }
        adjustSeatCount(enrollment, previous, request.status());
        enrollment.setStatus(request.status());
        enrollment.setStatusNote(blankToNull(request.note()));
        if (request.status() == EnrollmentStatus.COMPLETED) {
            enrollment.setCompletedAt(Instant.now());
        }
        String note = isBlank(request.note())
                ? "Your enrollment for " + enrollment.getCourse().getTitle() + " is now " + request.status() + "."
                : request.note().trim();
        notificationService.notify(enrollment.getUser(), NotificationType.COURSE_ENROLLMENT,
                "Course enrollment update", note, true);
        auditService.log(actor.getEmail(), "UPDATE_ENROLLMENT_STATUS", "ENROLLMENT", id.toString(), previous + " -> " + request.status());
        return TrainingDtos.EnrollmentResponse.from(enrollment);
    }

    @Transactional
    public TrainingDtos.ReviewResponse review(AppUser user, UUID courseId, TrainingDtos.ReviewRequest request) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        boolean completedOrPaid = enrollmentRepository.findByUserAndCourse(user, course)
                .map(e -> e.getStatus() == EnrollmentStatus.PAID || e.getStatus() == EnrollmentStatus.COMPLETED)
                .orElse(false);
        if (!completedOrPaid) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only enrolled students can review");
        }
        CourseReview review = reviewRepository.save(CourseReview.builder()
                .user(user)
                .course(course)
                .rating(request.rating())
                .comment(request.comment())
                .build());
        return TrainingDtos.ReviewResponse.from(review);
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingDtos.ReviewResponse> reviews(UUID courseId, Pageable pageable) {
        return PageResponse.from(reviewRepository.findByCourseIdOrderByCreatedAtDesc(courseId, pageable).map(TrainingDtos.ReviewResponse::from));
    }

    @Transactional
    public TrainingDtos.EnrollmentResponse offlineEnroll(TrainingDtos.OfflineEnrollRequest request, AppUser actor) {
        Course course = courseRepository.findLockedById(request.courseId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Course not found"));
        CourseBatch batch = request.batchId() == null ? null
                : batchRepository.findLockedById(request.batchId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
        // Resolve or create student user
        AppUser student;
        if (request.userId() != null) {
            student = userRepository.findById(request.userId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        } else {
            // find by email or create guest
            boolean[] isNewGuest = { false };
            student = userRepository.findByEmailIgnoreCase(request.studentEmail().toLowerCase().trim())
                    .orElseGet(() -> {
                        AppUser guest = new AppUser();
                        guest.setFullName(request.studentName());
                        guest.setEmail(request.studentEmail().toLowerCase().trim());
                        guest.setPhone(request.studentPhone());
                        guest.setPasswordHash(""); // no-login guest until they verify + set a password
                        guest.setRole(Role.USER);
                        guest.setStatus(com.durwankur.trainingcenter.common.enums.UserStatus.ACTIVE);
                        guest.setEmailVerified(false);
                        isNewGuest[0] = true;
                        return userRepository.save(guest);
                    });
            if (isNewGuest[0]) {
                authService.sendSetPasswordEmail(student,
                        "Welcome to Durwankur — verify your account",
                        "Verify Your Email & Set a Password",
                        "You've been enrolled in a course at Durwankur Mobile Training Center by our team. Click below to verify your email and set your own password so you can log in and track your enrollment. Please also confirm your mobile number (" + (request.studentPhone() != null ? request.studentPhone() : "on file") + ") on first login.",
                        "Verify & Set Password",
                        "If you weren't expecting this, please contact us and ignore this email.",
                        "verify");
            }
        }
        // Reserve seat — track offline vs online
        if (batch != null) {
            if (batch.getSeatsBooked() < batch.getSeatCapacity()) {
                batch.setSeatsBooked(batch.getSeatsBooked() + 1);
                batch.setOfflineSeatsBooked(batch.getOfflineSeatsBooked() + 1);
            } else {
                throw new ApiException(HttpStatus.CONFLICT, "No seats available in the selected batch");
            }
        }
        course.setSeatsBooked(course.getSeatsBooked() + 1);
        EnrollmentStatus initStatus = request.paymentMode() == TrainingDtos.PaymentMode.OFFLINE
                || request.paymentMode() == TrainingDtos.PaymentMode.WAIVED
                ? EnrollmentStatus.PAID : EnrollmentStatus.RESERVED;
        Enrollment enrollment = enrollmentRepository.save(Enrollment.builder()
                .enrollmentNumber(nextEnrollmentNumber())
                .user(student)
                .course(course)
                .batch(batch)
                .amount(request.amount())
                .status(initStatus)
                .statusNote("Offline enrollment by admin. Payment: " + request.paymentMode()
                        + (isBlank(request.paymentReference()) ? "" : " | Ref: " + request.paymentReference())
                        + (isBlank(request.note()) ? "" : " | Note: " + request.note()))
                .build());
        auditService.log(actor.getEmail(), "OFFLINE_ENROLL", "ENROLLMENT", enrollment.getId().toString(),
                student.getEmail() + " -> " + course.getTitle());
        // Record this offline/cash payment in the Payment Transactions ledger too
        if (request.paymentMode() != TrainingDtos.PaymentMode.WAIVED) {
            paymentService.recordOfflinePayment(student, enrollment, request.paymentMode().name(), request.paymentReference());
        }
        return TrainingDtos.EnrollmentResponse.from(enrollment);
    }

    @Transactional(readOnly = true)
    public List<TrainingDtos.CourseModuleResponse> getCourseModules(UUID courseId) {
        return moduleRepository.findByCourseIdOrderBySortOrderAsc(courseId)
                .stream().map(TrainingDtos.CourseModuleResponse::from).toList();
    }

    private void validateCourseRequest(Course course, TrainingDtos.CourseRequest request) {
        if (request.bookingAmount() != null && request.bookingAmount().compareTo(request.price()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Booking amount cannot be greater than course price");
        }
        validateDateRange(request.startDate(), request.endDate());
        if (course.getSeatsBooked() > request.seatCapacity()) {
            throw new ApiException(HttpStatus.CONFLICT, "Seat capacity cannot be lower than already booked seats");
        }
    }

    private TrainingDtos.EnrollmentResponse reserveSeat(AppUser user, Course course, CourseBatch batch) {
        List<EnrollmentStatus> activeStatuses = List.of(EnrollmentStatus.RESERVED, EnrollmentStatus.PAID, EnrollmentStatus.COMPLETED);
        if (enrollmentRepository.existsActiveCourseEnrollment(user, course, activeStatuses)) {
            throw new ApiException(HttpStatus.CONFLICT, "Already enrolled in this course");
        }
        if (batch != null) {
            if (batch.getStatus() != CourseBatchStatus.OPEN && batch.getStatus() != CourseBatchStatus.RUNNING) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Batch is not open for enrollment");
            }
            if (batch.getSeatsBooked() >= batch.getSeatCapacity()) {
                throw new ApiException(HttpStatus.CONFLICT, "No seats available in selected batch");
            }
            batch.setSeatsBooked(batch.getSeatsBooked() + 1);
        } else if (course.getSeatsBooked() >= course.getSeatCapacity()) {
            throw new ApiException(HttpStatus.CONFLICT, "No seats available");
        }
        course.setSeatsBooked(course.getSeatsBooked() + 1);
        Enrollment enrollment = enrollmentRepository.save(Enrollment.builder()
                .enrollmentNumber(nextEnrollmentNumber())
                .user(user)
                .course(course)
                .batch(batch)
                .amount(enrollmentAmount(course, batch))
                .status(EnrollmentStatus.RESERVED)
                .build());
        String target = batch == null ? course.getTitle() : course.getTitle() + " - " + batch.getBatchCode();
        notificationService.notify(user, NotificationType.COURSE_ENROLLMENT, "Seat reserved", "Your seat is reserved for " + target + ". Complete payment to confirm.", true);
        notificationService.notifyAdmin("New course enrollment", user.getFullName() + " reserved a seat for " + target + ".");
        auditService.log(user.getEmail(), "COURSE_ENROLLED", "ENROLLMENT", enrollment.getId().toString(), target);
        return TrainingDtos.EnrollmentResponse.from(enrollment);
    }

    private BigDecimal enrollmentAmount(Course course, CourseBatch batch) {
        BigDecimal batchAmount = batch == null ? null : batch.getBookingAmount();
        if (batchAmount != null && batchAmount.compareTo(BigDecimal.ZERO) > 0) {
            return batchAmount;
        }
        return course.getBookingAmount() != null && course.getBookingAmount().compareTo(BigDecimal.ZERO) > 0
                ? course.getBookingAmount()
                : course.getPrice();
    }

    private CourseBatch applyBatch(CourseBatch batch, Course course, TrainingDtos.BatchRequest request) {
        validateDateRange(request.startDate(), request.endDate());
        if (request.bookingAmount() != null && request.bookingAmount().compareTo(course.getPrice()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Batch booking amount cannot be greater than course price");
        }
        if (batch.getSeatsBooked() > request.seatCapacity()) {
            throw new ApiException(HttpStatus.CONFLICT, "Seat capacity cannot be lower than already booked seats");
        }
        batchRepository.findByCourseAndBatchCodeIgnoreCase(course, request.batchCode()).ifPresent(existing -> {
            if (batch.getId() == null || !existing.getId().equals(batch.getId())) {
                throw new ApiException(HttpStatus.CONFLICT, "Batch code already exists for this course");
            }
        });
        batch.setCourse(course);
        batch.setBatchCode(request.batchCode().trim());
        batch.setTitle(blankToNull(request.title()));
        batch.setTrainerName(blankToNull(request.trainerName()));
        batch.setLocation(blankToNull(request.location()));
        batch.setScheduleLabel(blankToNull(request.scheduleLabel()));
        batch.setStartDate(request.startDate());
        batch.setEndDate(request.endDate());
        batch.setSeatCapacity(request.seatCapacity());
        batch.setBookingAmount(request.bookingAmount());
        batch.setStatus(request.status() == null ? CourseBatchStatus.DRAFT : request.status());
        batch.setNotes(blankToNull(request.notes()));
        if (batch.getStatus() == CourseBatchStatus.OPEN && course.getStatus() != CourseStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Publish the course before opening a batch");
        }
        return batch;
    }

    private CourseBatch selectedBatch(Course course, UUID batchId) {
        if (batchId != null) {
            CourseBatch batch = batchRepository.findById(batchId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Batch not found"));
            if (!batch.getCourse().getId().equals(course.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Batch does not belong to this course");
            }
            return batch;
        }
        List<CourseBatch> active = batchRepository.findByCourseAndStatusInOrderByStartDateAscCreatedAtAsc(
                course, List.of(CourseBatchStatus.OPEN, CourseBatchStatus.RUNNING));
        if (!active.isEmpty()) {
            return active.get(0);
        }
        return course.getBatches().isEmpty() ? null : course.getBatches().stream().findFirst().orElse(null);
    }

    private void syncCourseSeatTotals(Course course) {
        List<CourseBatch> batches = batchRepository.findByCourseOrderByStartDateAscCreatedAtAsc(course, Pageable.unpaged()).getContent();
        if (batches.isEmpty()) {
            return;
        }
        course.setSeatCapacity(batches.stream().mapToInt(CourseBatch::getSeatCapacity).sum());
        course.setSeatsBooked(batches.stream().mapToInt(CourseBatch::getSeatsBooked).sum());
    }

    private void notifyBatchStudents(CourseBatch batch, String title, String message) {
        enrollmentRepository.findByBatchOrderByCreatedAtDesc(batch, Pageable.unpaged())
                .forEach(enrollment -> notificationService.notify(enrollment.getUser(), NotificationType.COURSE_ENROLLMENT, title, message, true));
    }

    private String batchStatusMessage(CourseBatch batch, CourseBatchStatus previous, CourseBatchStatus current, String reason) {
        if (!isBlank(reason)) {
            return reason.trim();
        }
        return "Batch " + batch.getBatchCode() + " for \"" + batch.getCourse().getTitle() + "\" moved from " + previous + " to " + current + ".";
    }

    private void validatePublishable(Course course) {
        if (isBlank(course.getTitle()) || isBlank(course.getSlug()) || isBlank(course.getSummary())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Course title, slug and summary are required before publishing");
        }
        if (course.getPrice() == null || course.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Course price is required before publishing");
        }
        if (course.getSeatCapacity() < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Seat capacity is required before publishing");
        }
        validateDateRange(course.getStartDate(), course.getEndDate());
    }

    private void validateDateRange(LocalDate start, LocalDate end) {
        if (start != null && end != null && end.isBefore(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Course end date cannot be before start date");
        }
    }

    private void notifyCourseStudents(Course course, String title, String message) {
        enrollmentRepository.findByCourseOrderByCreatedAtDesc(course, Pageable.unpaged())
                .forEach(enrollment -> notificationService.notify(enrollment.getUser(), NotificationType.COURSE_ENROLLMENT, title, message, true));
    }

    private String statusMessage(Course course, CourseStatus previous, CourseStatus current, String reason) {
        if (!isBlank(reason)) {
            return reason.trim();
        }
        return "Course \"" + course.getTitle() + "\" moved from " + previous + " to " + current + ".";
    }

    private void adjustSeatCount(Enrollment enrollment, EnrollmentStatus previous, EnrollmentStatus next) {
        boolean previousCounted = countsAsBooked(previous);
        boolean nextCounted = countsAsBooked(next);
        Course course = enrollment.getCourse();
        CourseBatch batch = enrollment.getBatch();
        if (!previousCounted && nextCounted) {
            if (batch != null) {
                if (batch.getSeatsBooked() >= batch.getSeatCapacity()) {
                    throw new ApiException(HttpStatus.CONFLICT, "No seats available for this batch");
                }
                batch.setSeatsBooked(batch.getSeatsBooked() + 1);
            } else if (course.getSeatsBooked() >= course.getSeatCapacity()) {
                throw new ApiException(HttpStatus.CONFLICT, "No seats available");
            }
            course.setSeatsBooked(course.getSeatsBooked() + 1);
        } else if (previousCounted && !nextCounted) {
            if (batch != null && batch.getSeatsBooked() > 0) {
                batch.setSeatsBooked(batch.getSeatsBooked() - 1);
            }
            if (course.getSeatsBooked() > 0) {
                course.setSeatsBooked(course.getSeatsBooked() - 1);
            }
        }
        syncCourseSeatTotals(course);
    }

    private boolean countsAsBooked(EnrollmentStatus status) {
        return List.of(EnrollmentStatus.RESERVED, EnrollmentStatus.PAID, EnrollmentStatus.COMPLETED).contains(status);
    }

    private String blankToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String nextEnrollmentNumber() {
        return "ENR-" + DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneOffset.UTC).format(Instant.now()) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}