package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import com.durwankur.trainingcenter.user.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    Page<Enrollment> findByUserOrderByCreatedAtDesc(AppUser user, Pageable pageable);
    Page<Enrollment> findByCourseOrderByCreatedAtDesc(Course course, Pageable pageable);
    Page<Enrollment> findByBatchOrderByCreatedAtDesc(CourseBatch batch, Pageable pageable);
    Optional<Enrollment> findByUserAndCourse(AppUser user, Course course);
    Optional<Enrollment> findByUserAndBatch(AppUser user, CourseBatch batch);
    long countByStatus(EnrollmentStatus status);
    long countByCourseAndStatus(Course course, EnrollmentStatus status);
    long countByBatchAndStatus(CourseBatch batch, EnrollmentStatus status);

    @Query("""
        SELECT e FROM Enrollment e
        WHERE e.course = :course
          AND (:status IS NULL OR e.status = :status)
          AND (:kw IS NULL OR
              LOWER(CAST(e.enrollmentNumber AS string)) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(e.user.fullName) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(e.user.email) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(COALESCE(e.user.phone, '')) LIKE LOWER(CONCAT('%', :kw, '%')))
        ORDER BY e.createdAt DESC
        """)
    Page<Enrollment> searchByCourse(@Param("course") Course course,
                                    @Param("kw") String keyword,
                                    @Param("status") EnrollmentStatus status,
                                    Pageable pageable);

    @Query("""
        SELECT e FROM Enrollment e
        WHERE e.batch = :batch
          AND (:status IS NULL OR e.status = :status)
          AND (:kw IS NULL OR
              LOWER(CAST(e.enrollmentNumber AS string)) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(e.user.fullName) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(e.user.email) LIKE LOWER(CONCAT('%', :kw, '%')) OR
              LOWER(COALESCE(e.user.phone, '')) LIKE LOWER(CONCAT('%', :kw, '%')))
        ORDER BY e.createdAt DESC
        """)
    Page<Enrollment> searchByBatch(@Param("batch") CourseBatch batch,
                                   @Param("kw") String keyword,
                                   @Param("status") EnrollmentStatus status,
                                   Pageable pageable);

    default BigDecimal sumRevenueForDate(LocalDate date) {
        return sumRevenueBetween(startOf(date), startOf(date.plusDays(1)), EnrollmentStatus.PAID);
    }

    @Query("""
        SELECT COALESCE(SUM(e.amount), 0)
        FROM Enrollment e
        WHERE e.createdAt >= :start
          AND e.createdAt < :end
          AND e.status = :status
        """)
    BigDecimal sumRevenueBetween(@Param("start") Instant start, @Param("end") Instant end, @Param("status") EnrollmentStatus status);

    default long countActiveEnrollmentsByCourse(UUID courseId) {
        return countEnrollmentsByCourseAndStatuses(courseId, List.of(EnrollmentStatus.PAID, EnrollmentStatus.COMPLETED));
    }

    @Query("SELECT COUNT(e) FROM Enrollment e WHERE e.course.id = :courseId AND e.status IN :statuses")
    long countEnrollmentsByCourseAndStatuses(@Param("courseId") UUID courseId, @Param("statuses") List<EnrollmentStatus> statuses);

    @Query("""
        SELECT COUNT(e) > 0 FROM Enrollment e
        WHERE e.user = :user
          AND e.course = :course
          AND e.status IN :statuses
        """)
    boolean existsActiveCourseEnrollment(@Param("user") AppUser user, @Param("course") Course course, @Param("statuses") List<EnrollmentStatus> statuses);

    private static Instant startOf(LocalDate date) {
        return date.atStartOfDay().toInstant(ZoneOffset.UTC);
    }
}