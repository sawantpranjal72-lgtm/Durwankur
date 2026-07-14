package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.common.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, UUID> {
    Optional<PaymentTransaction> findByRazorpayOrderId(String razorpayOrderId);
    Optional<PaymentTransaction> findByRazorpayPaymentId(String razorpayPaymentId);
    Optional<PaymentTransaction> findByIdempotencyKey(String idempotencyKey);

    default BigDecimal sumSuccessfulPayments() {
        return sumByStatus(PaymentStatus.PAID);
    }

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM PaymentTransaction p WHERE p.status = :status")
    BigDecimal sumByStatus(@Param("status") PaymentStatus status);

    @Query("""
        SELECT p FROM PaymentTransaction p
        WHERE (:kw IS NULL OR LOWER(CAST(p.razorpayOrderId AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%')))
        ORDER BY p.createdAt DESC
        """)
    Page<PaymentTransaction> search(@Param("kw") String kw, Pageable pageable);
}
