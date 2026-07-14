package com.durwankur.trainingcenter.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {
    Optional<PasswordResetToken> findByTokenHashAndConsumedFalse(String tokenHash);

    @Modifying
    @Query("delete from PasswordResetToken t where t.expiresAt < :now or t.consumed = true")
    int deleteExpiredOrConsumed(Instant now);
}
