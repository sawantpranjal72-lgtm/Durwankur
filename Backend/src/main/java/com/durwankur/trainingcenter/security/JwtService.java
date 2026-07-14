package com.durwankur.trainingcenter.security;

import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.user.AppUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {
    private final AppProperties properties;
    private final SecretKey key;

    public JwtService(AppProperties properties) {
        this.properties = properties;
        this.key = Keys.hmacShaKeyFor(properties.jwt().secret().getBytes(StandardCharsets.UTF_8));
    }

    public String createToken(AppUser user) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(properties.jwt().expirationMinutes() * 60);
        return Jwts.builder()
                .subject(user.getEmail())
                .claims(Map.of("uid", user.getId().toString(), "role", user.getRole().name()))
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public String subject(String token) {
        return claims(token).getSubject();
    }

    public boolean isValid(String token, AppUser user) {
        Claims claims = claims(token);
        return claims.getSubject().equalsIgnoreCase(user.getEmail()) && claims.getExpiration().after(new Date());
    }

    private Claims claims(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
