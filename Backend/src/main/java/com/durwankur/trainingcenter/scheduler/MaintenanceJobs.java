package com.durwankur.trainingcenter.scheduler;

import com.durwankur.trainingcenter.auth.OtpTokenRepository;
import com.durwankur.trainingcenter.auth.PasswordResetTokenRepository;
import com.durwankur.trainingcenter.user.UserRepository;
import com.durwankur.trainingcenter.audit.AuditLogRepository;
import com.durwankur.trainingcenter.visitor.VisitorRepository;
import lombok.RequiredArgsConstructor;
import java.time.temporal.ChronoUnit;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
public class MaintenanceJobs {
    private final AuditLogRepository auditLogRepository;
    private final VisitorRepository visitorRepository;
    private final OtpTokenRepository otpTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final UserRepository userRepository;

    @Scheduled(fixedDelayString = "PT15M")
    @Transactional
    public void cleanTokensAndUnlockAccounts() {
        Instant now = Instant.now();
        int otps = otpTokenRepository.deleteExpiredOrConsumed(now);
        int resets = passwordResetTokenRepository.deleteExpiredOrConsumed(now);
        int unlocked = userRepository.unlockExpired(now);
        log.info("Maintenance complete: {} OTPs, {} reset tokens, {} accounts unlocked", otps, resets, unlocked);
    }
    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 3 * * *")
    @org.springframework.transaction.annotation.Transactional
    public void cleanOldAuditLogs() {
        try {
            auditLogRepository.deleteByCreatedAtBefore(java.time.Instant.now().minus(90, ChronoUnit.DAYS));
        } catch (Exception e) { /* non-fatal */ }
    }

    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 4 * * *")
    @org.springframework.transaction.annotation.Transactional
    public void cleanOldVisitorEvents() {
        try {
            visitorRepository.deleteByCreatedAtBefore(java.time.Instant.now().minus(180, ChronoUnit.DAYS));
        } catch (Exception e) { /* non-fatal */ }
    }

}