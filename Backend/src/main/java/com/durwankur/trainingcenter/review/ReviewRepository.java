package com.durwankur.trainingcenter.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    Page<Review> findByReviewTypeAndApprovedTrueOrderByCreatedAtDesc(ReviewType reviewType, Pageable pageable);

    Page<Review> findByApprovedTrueOrderByCreatedAtDesc(Pageable pageable);

    long countByApprovedTrue();

    @Query("select coalesce(avg(r.rating), 0) from Review r where r.approved = true")
    double averageRating();

    @Query("select coalesce(avg(r.rating), 0) from Review r where r.approved = true and r.reviewType = :type")
    double averageRatingByType(ReviewType type);

    long countByReviewTypeAndApprovedTrue(ReviewType reviewType);
}
