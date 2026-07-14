package com.durwankur.trainingcenter.gallery;

import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "gallery_item", indexes = {
    @Index(name = "idx_gallery_category", columnList = "category"),
    @Index(name = "idx_gallery_featured",  columnList = "featured"),
    @Index(name = "idx_gallery_sort",      columnList = "sortOrder")
})
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class GalleryItem extends BaseEntity {

    public enum MediaType { IMAGE, VIDEO }

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MediaType mediaType;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String url;

    @Column(columnDefinition = "TEXT")
    private String thumbnailUrl;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false)
    @Builder.Default
    private boolean featured = false;

    @Column(nullable = false)
    @Builder.Default
    private int sortOrder = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;
}
