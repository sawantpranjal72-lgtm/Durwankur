package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.enums.CourseStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface CourseRepository extends JpaRepository<Course, UUID>, JpaSpecificationExecutor<Course> {
    Optional<Course> findBySlug(String slug);

    /** Both collections are now Set (not List/bag), so Hibernate can eager-fetch them together without MultipleBagFetchException. */
    @EntityGraph(attributePaths = {"batches", "modules"})
    @Query("select c from Course c where c.id = :id")
    Optional<Course> findByIdEager(UUID id);

    Page<Course> findByStatus(CourseStatus status, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Course c where c.id = :id")
    Optional<Course> findLockedById(UUID id);
}