package com.durwankur.trainingcenter.audit;

import java.time.Instant;
import java.util.UUID;

public final class AuditDtos {
    private AuditDtos() {}

    public record AuditSummary(UUID id, String actor, String action, String entityType, String entityId, String metadata, Instant createdAt) {
        public static AuditSummary from(AuditLog log) {
            return new AuditSummary(log.getId(), log.getActor(), log.getAction(), log.getEntityType(), log.getEntityId(), log.getMetadata(), log.getCreatedAt());
        }
    }
}
