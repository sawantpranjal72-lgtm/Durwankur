package com.durwankur.trainingcenter.review;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final CurrentUser currentUser;

    // Public: list reviews for training / shop / repair pages
    @GetMapping
    public ApiResponse<PageResponse<ReviewDtos.ReviewResponse>> list(
            @RequestParam ReviewType type,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable) {
        return ApiResponse.ok("Reviews", reviewService.listByType(type, pageable));
    }

    // Authenticated: submit a review for training / shop / repair (shown immediately)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReviewDtos.ReviewResponse> create(@Valid @RequestBody ReviewDtos.CreateRequest req) {
        return ApiResponse.ok("Review submitted", reviewService.create(currentUser.get(), req));
    }

    // Public: live Google Business Profile rating + reviews
    @GetMapping("/google")
    public ApiResponse<ReviewDtos.GoogleReviewSummary> google() {
        return ApiResponse.ok("Google reviews", reviewService.googleSummary());
    }

    // Public: combined feed (site + Google) for the home page
    @GetMapping("/home")
    public ApiResponse<ReviewDtos.HomeReviewsResponse> home(@RequestParam(defaultValue = "9") int limit) {
        return ApiResponse.ok("Home reviews", reviewService.homeFeed(limit));
    }
}
