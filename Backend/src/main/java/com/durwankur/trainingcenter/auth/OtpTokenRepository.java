package com.durwankur.trainingcenter.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface OtpTokenRepository extends JpaRepository<OtpToken, UUID> {
    Optional<OtpToken> findTopByEmailIgnoreCaseAndPurposeAndConsumedFalseOrderByCreatedAtDesc(String email, OtpPurpose purpose);

    Optional<OtpToken> findTopByEmailIgnoreCaseAndPhoneAndPurposeAndConsumedFalseOrderByCreatedAtDesc(String email, String phone, OtpPurpose purpose);

    /** Invalidate all existing unconsumed tokens for this email+purpose before issuing a new one.
     *  clearAutomatically=true evicts the first-level cache so Hibernate doesn't re-flush
     *  stale state over the bulk update before the new insert. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update OtpToken o set o.consumed = true where o.email = lower(:email) and o.purpose = :purpose and o.consumed = false")
    int consumeAllPending(String email, OtpPurpose purpose);

    @Modifying
    @Query("delete from OtpToken o where o.expiresAt < :now or o.consumed = true")
    int deleteExpiredOrConsumed(Instant now);
}