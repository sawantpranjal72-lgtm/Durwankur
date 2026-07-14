package com.durwankur.trainingcenter.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findByActorContainingIgnoreCaseOrActionContainingIgnoreCase(String actor, String action, Pageable pageable);
    void deleteByCreatedAtBefore(java.time.Instant cutoff);
}