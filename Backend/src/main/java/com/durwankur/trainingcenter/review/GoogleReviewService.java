package com.durwankur.trainingcenter.review;

import com.durwankur.trainingcenter.config.AppProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * Pulls live rating + reviews from the shop's Google Business Profile (Google Places API)
 * and caches the response (see cache-names: google-reviews, ~10m TTL via Caffeine spec)
 * so we don't burn API quota on every home-page hit.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleReviewService {

    private final AppProperties properties;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Cacheable("google-reviews")
    public ReviewDtos.GoogleReviewSummary fetchSummary() {
        AppProperties.Google google = properties.google();
        if (google == null || google.placeId() == null || google.placeId().isBlank()
                || google.placesApiKey() == null || google.placesApiKey().isBlank()) {
            return new ReviewDtos.GoogleReviewSummary(false, null, 0, 0, null, null, List.of());
        }

        String placeId = google.placeId();
        String apiKey = google.placesApiKey();
        String mapsUrl = "https://www.google.com/maps/place/?q=place_id:" + placeId;
        String embedUrl = "https://www.google.com/maps/embed/v1/place?key=" + apiKey
                + "&q=place_id:" + placeId;

        try {
            String fields = "name,rating,user_ratings_total,reviews,url";
            URI uri = URI.create("https://maps.googleapis.com/maps/api/place/details/json"
                    + "?place_id=" + placeId
                    + "&fields=" + fields
                    + "&reviews_sort=newest"
                    + "&key=" + apiKey);

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(6))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            JsonNode root = objectMapper.readTree(response.body());

            if (!"OK".equals(root.path("status").asText())) {
                log.warn("Google Places API returned status={}", root.path("status").asText());
                return new ReviewDtos.GoogleReviewSummary(false, null, 0, 0, mapsUrl, embedUrl, List.of());
            }

            JsonNode result = root.path("result");
            String placeName = result.path("name").asText(null);
            double rating = result.path("rating").asDouble(0);
            int totalReviews = result.path("user_ratings_total").asInt(0);
            String googleUrl = result.path("url").asText(mapsUrl);

            List<ReviewDtos.GoogleReviewItem> reviews = new ArrayList<>();
            for (JsonNode r : result.path("reviews")) {
                reviews.add(new ReviewDtos.GoogleReviewItem(
                        r.path("author_name").asText("Google User"),
                        r.path("profile_photo_url").asText(null),
                        r.path("rating").asInt(5),
                        r.path("text").asText(""),
                        r.path("relative_time_description").asText(""),
                        r.path("time").asLong(0)
                ));
            }

            return new ReviewDtos.GoogleReviewSummary(true, placeName, rating, totalReviews, googleUrl, embedUrl, reviews);
        } catch (Exception e) {
            log.error("Failed to fetch Google reviews", e);
            return new ReviewDtos.GoogleReviewSummary(false, null, 0, 0, mapsUrl, embedUrl, List.of());
        }
    }
}
