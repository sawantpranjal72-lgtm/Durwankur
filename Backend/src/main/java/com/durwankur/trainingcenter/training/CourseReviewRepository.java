package com.durwankur.trainingcenter.training;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CourseReviewRepository extends JpaRepository<CourseReview, UUID> {
    Page<CourseReview> findByCourseIdOrderByCreatedAtDesc(UUID courseId, Pageable pageable);
}
