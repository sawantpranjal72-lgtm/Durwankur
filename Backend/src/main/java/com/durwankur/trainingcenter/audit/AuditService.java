package com.durwankur.trainingcenter.audit;

import com.durwankur.trainingcenter.common.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository auditLogRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String actor, String action, String entityType, String entityId, String metadata) {
        auditLogRepository.save(AuditLog.builder()
                .actor(actor == null ? "system" : actor)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .metadata(metadata)
                .build());
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditDtos.AuditSummary> search(String keyword, Pageable pageable) {
        String value = keyword == null ? "" : keyword;
        return PageResponse.from(auditLogRepository
                .findByActorContainingIgnoreCaseOrActionContainingIgnoreCase(value, value, pageable)
                .map(AuditDtos.AuditSummary::from));
    }
}
