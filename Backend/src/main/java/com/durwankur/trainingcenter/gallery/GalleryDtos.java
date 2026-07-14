package com.durwankur.trainingcenter.gallery;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.UUID;

public final class GalleryDtos {
    private GalleryDtos() {}

    public record CreateRequest(
        @NotNull  GalleryItem.MediaType mediaType,
        @NotBlank String url,
        String thumbnailUrl,
        @NotBlank String title,
        String description,
        @NotBlank String category,
        boolean featured,
        int sortOrder
    ) {}

    public record UpdateRequest(
        String url,
        String thumbnailUrl,
        String title,
        String description,
        String category,
        Boolean featured,
        Integer sortOrder,
        Boolean active
    ) {}

    public record GalleryResponse(
        UUID id,
        GalleryItem.MediaType mediaType,
        String url,
        String thumbnailUrl,
        String title,
        String description,
        String category,
        boolean featured,
        int sortOrder,
        boolean active,
        Instant createdAt
    ) {
        public static GalleryResponse from(GalleryItem g) {
            return new GalleryResponse(g.getId(), g.getMediaType(), g.getUrl(), g.getThumbnailUrl(),
                g.getTitle(), g.getDescription(), g.getCategory(), g.isFeatured(),
                g.getSortOrder(), g.isActive(), g.getCreatedAt());
        }
    }
}
