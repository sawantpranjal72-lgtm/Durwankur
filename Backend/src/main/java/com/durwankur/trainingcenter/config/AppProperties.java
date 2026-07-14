package com.durwankur.trainingcenter.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String frontendUrl,
        String adminEmail,
        String corsOrigins,
        Jwt jwt,
        Razorpay razorpay,
        Payment payment,
        Storage storage,
        Upload upload,
        RateLimit rateLimit,
        Google google
) {
    public record Jwt(@NotBlank String secret, @Positive long expirationMinutes) {}

    public record Razorpay(String keyId, String keySecret, String webhookSecret) {}

    public record Payment(PaymentMode mode) {}

    public enum PaymentMode {
        DUMMY,
        RAZORPAY
    }

    public record Storage(@NotBlank String uploadDir) {}

    public record Upload(@Positive long maxSizeMb, List<String> allowedTypes) {}

    public record RateLimit(@Positive int capacity, @Positive int refillSeconds) {}

    public record Google(String placeId, String placesApiKey) {}
}
