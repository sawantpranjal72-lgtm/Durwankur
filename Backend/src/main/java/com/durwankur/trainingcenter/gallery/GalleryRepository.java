package com.durwankur.trainingcenter.gallery;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface GalleryRepository extends JpaRepository<GalleryItem, UUID> {

    List<GalleryItem> findByFeaturedTrueAndActiveTrueOrderBySortOrderAscCreatedAtDesc();

    @Query("SELECT DISTINCT g.category FROM GalleryItem g WHERE g.active = true ORDER BY g.category ASC")
    List<String> findDistinctActiveCategories();

    @Query("SELECT g FROM GalleryItem g WHERE g.active = true " +
           "AND (:category IS NULL OR g.category = :category) " +
           "AND (:mediaType IS NULL OR g.mediaType = :mediaType) " +
           "ORDER BY g.sortOrder ASC, g.createdAt DESC")
    Page<GalleryItem> findPublic(
        @Param("category") String category,
        @Param("mediaType") GalleryItem.MediaType mediaType,
        Pageable pageable);
}
