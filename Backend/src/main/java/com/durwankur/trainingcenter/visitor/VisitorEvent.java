package com.durwankur.trainingcenter.visitor;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/**
 * Anonymous visitor analytics — IP is hashed with SHA-256 + salt, never stored raw.
 */
@Entity
@Table(name = "visitor_events", indexes = {
    @Index(name = "idx_visitor_created", columnList = "created_at"),
    @Index(name = "idx_visitor_session", columnList = "session_id"),
    @Index(name = "idx_visitor_page",    columnList = "page"),
    @Index(name = "idx_visitor_country", columnList = "country")
})
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class VisitorEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** SHA-256(IP + salt) — first 16 hex chars for partial anonymity */
    @Column(length = 16)
    private String ipHash;

    @Column(length = 64)
    private String sessionId;

    @Column(length = 500)
    private String page;

    @Column(length = 300)
    private String referrer;

    @Column(length = 80)
    private String browser;

    @Column(length = 60)
    private String os;

    @Column(length = 20)
    private String deviceType;   // DESKTOP | MOBILE | TABLET

    @Column(length = 80)
    private String country;

    @Column(length = 80)
    private String city;

    @Column(name = "is_returning", nullable = false)
    @Builder.Default
    private boolean returningVisitor = false;

    @CreationTimestamp
    @Column(updatable = false, nullable = false)
    private Instant createdAt;
}
