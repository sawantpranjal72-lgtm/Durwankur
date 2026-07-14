package com.durwankur.trainingcenter.security;

import com.durwankur.trainingcenter.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private final AppProperties properties;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimitFilter(AppProperties properties) {
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String key = clientKey(request);
        int capacity = properties.rateLimit().capacity();
        long refillSeconds = properties.rateLimit().refillSeconds();
        long now = Instant.now().getEpochSecond();
        Window window = windows.compute(key, (ignored, existing) -> {
            if (existing == null || now >= existing.resetAt()) {
                return new Window(now + refillSeconds, capacity - 1);
            }
            return new Window(existing.resetAt(), existing.remaining() - 1);
        });

        if (window.remaining() < 0) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"success\":false,\"message\":\"Too many requests\",\"data\":null}");
            return;
        }
        response.setHeader("X-RateLimit-Remaining", Integer.toString(Math.max(0, window.remaining())));
        filterChain.doFilter(request, response);
    }

    private String clientKey(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private record Window(long resetAt, int remaining) {}
}
