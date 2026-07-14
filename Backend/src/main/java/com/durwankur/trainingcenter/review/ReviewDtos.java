package com.durwankur.trainingcenter.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class ReviewDtos {

    public record CreateRequest(
            @NotNull ReviewType reviewType,
            @Size(max = 160) String targetName,
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(max = 2000) String comment
    ) {}

    public record ReviewResponse(
            UUID id,
            String reviewerName,
            String reviewerAvatarUrl,
            ReviewType reviewType,
            String targetName,
            int rating,
            String comment,
            String source,
            Instant createdAt
    ) {
        public static ReviewResponse fromEntity(Review r) {
            String name = r.getUser() != null ? r.getUser().getFullName() : "Anonymous";
            return new ReviewResponse(
                    r.getId(), name, null, r.getReviewType(), r.getTargetName(),
                    r.getRating(), r.getComment(), "SITE", r.getCreatedAt());
        }
    }

    public record GoogleReviewItem(
            String authorName,
            String authorPhotoUrl,
            int rating,
            String text,
            String relativeTime,
            long time
    ) {}

    public record GoogleReviewSummary(
            boolean configured,
            String placeName,
            double rating,
            int totalReviews,
            String googleMapsUrl,
            String mapsEmbedUrl,
            List<GoogleReviewItem> reviews
    ) {}

    public record RatingSummary(
            double siteAverage,
            long siteCount,
            double googleAverage,
            long googleCount,
            double combinedAverage,
            long combinedCount
    ) {}

    public record HomeReviewsResponse(
            RatingSummary summary,
            List<ReviewResponse> siteReviews,
            GoogleReviewSummary google
    ) {}
}
