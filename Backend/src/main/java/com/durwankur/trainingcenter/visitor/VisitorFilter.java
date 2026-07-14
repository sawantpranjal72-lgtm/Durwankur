package com.durwankur.trainingcenter.visitor;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Set;

@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class VisitorFilter implements Filter {

    private static final String SALT = "durwankur-v1";

    private static final Set<String> SKIP = Set.of(
        "/api/", "/actuator/", "/swagger", "/v3/api-docs", "/files/"
    );

    private final VisitorRepository visitorRepository;

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest http = (HttpServletRequest) req;
        String path = http.getRequestURI();
        boolean skip = SKIP.stream().anyMatch(path::startsWith);
        if (!skip) {
            try {
                record(http);
            } catch (Exception e) {
                log.debug("Visitor tracking error (non-fatal): {}", e.getMessage());
            }
        }
        chain.doFilter(req, res);
    }

    @Transactional
    void record(HttpServletRequest req) {
        String ip = extractIp(req);
        String hash = hashIp(ip);
        String ua = req.getHeader("User-Agent");
        boolean ret = visitorRepository.existsByIpHash(hash);

        VisitorEvent ev = VisitorEvent.builder()
            .ipHash(hash)
            .sessionId(req.getSession(true).getId().substring(0, Math.min(64, req.getSession().getId().length())))
            .page(truncate(req.getRequestURI(), 500))
            .referrer(truncate(req.getHeader("Referer"), 300))
            .browser(parseBrowser(ua))
            .os(parseOs(ua))
            .deviceType(parseDevice(ua))
            .returningVisitor(ret)
            .createdAt(Instant.now())
            .build();
        visitorRepository.save(ev);
    }

    private String extractIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        return (xff != null && !xff.isBlank()) ? xff.split(",")[0].trim() : req.getRemoteAddr();
    }

    private String hashIp(String ip) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest((ip + SALT).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 16);
        } catch (Exception e) { return "unknown"; }
    }

    private String parseBrowser(String ua) {
        if (ua == null) return "Unknown";
        if (ua.contains("Edg/"))     return "Edge";
        if (ua.contains("OPR/"))     return "Opera";
        if (ua.contains("Chrome/"))  return "Chrome";
        if (ua.contains("Firefox/")) return "Firefox";
        if (ua.contains("Safari/"))  return "Safari";
        return "Other";
    }

    private String parseOs(String ua) {
        if (ua == null) return "Unknown";
        if (ua.contains("Windows")) return "Windows";
        if (ua.contains("Mac OS X")) return "macOS";
        if (ua.contains("Android")) return "Android";
        if (ua.contains("iPhone") || ua.contains("iPad")) return "iOS";
        if (ua.contains("Linux")) return "Linux";
        return "Other";
    }

    private String parseDevice(String ua) {
        if (ua == null) return "DESKTOP";
        if (ua.contains("Mobi") || ua.contains("Android")) return "MOBILE";
        if (ua.contains("Tablet") || ua.contains("iPad"))  return "TABLET";
        return "DESKTOP";
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }
}
