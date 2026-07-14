package com.durwankur.trainingcenter.review;

import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final GoogleReviewService googleReviewService;

    @Transactional
    public ReviewDtos.ReviewResponse create(AppUser user, ReviewDtos.CreateRequest req) {
        if (req.rating() < 1 || req.rating() > 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }
        Review review = Review.builder()
                .user(user)
                .reviewType(req.reviewType())
                .targetName(req.targetName())
                .rating(req.rating())
                .comment(req.comment())
                .approved(true)
                .build();
        return ReviewDtos.ReviewResponse.fromEntity(reviewRepository.save(review));
    }

    public PageResponse<ReviewDtos.ReviewResponse> listByType(ReviewType type, Pageable pageable) {
        Page<ReviewDtos.ReviewResponse> page = reviewRepository
                .findByReviewTypeAndApprovedTrueOrderByCreatedAtDesc(type, pageable)
                .map(ReviewDtos.ReviewResponse::fromEntity);
        return PageResponse.from(page);
    }

    public ReviewDtos.GoogleReviewSummary googleSummary() {
        return googleReviewService.fetchSummary();
    }

    /** Combined feed for the home page: recent site reviews interleaved with Google reviews, plus a unified rating. */
    public ReviewDtos.HomeReviewsResponse homeFeed(int limit) {
        List<ReviewDtos.ReviewResponse> siteReviews = reviewRepository
                .findByApprovedTrueOrderByCreatedAtDesc(PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(ReviewDtos.ReviewResponse::fromEntity)
                .stream()
                .toList();

        ReviewDtos.GoogleReviewSummary google = googleReviewService.fetchSummary();

        double siteAvg = reviewRepository.averageRating();
        long siteCount = reviewRepository.countByApprovedTrue();
        double googleAvg = google.rating();
        long googleCount = google.totalReviews();

        long combinedCount = siteCount + googleCount;
        double combinedAvg = combinedCount == 0 ? 0
                : ((siteAvg * siteCount) + (googleAvg * googleCount)) / combinedCount;

        ReviewDtos.RatingSummary summary = new ReviewDtos.RatingSummary(
                round1(siteAvg), siteCount, round1(googleAvg), googleCount, round1(combinedAvg), combinedCount);

        return new ReviewDtos.HomeReviewsResponse(summary, siteReviews, google);
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
