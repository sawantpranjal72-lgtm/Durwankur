package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.common.enums.PaymentStatus;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class PaymentDtos {
    private PaymentDtos() {}

    public record CreatePaymentResponse(
            UUID localPaymentId,
            String keyId,
            String razorpayOrderId,
            BigDecimal amount,
            long amountPaise,
            String currency,
            PaymentStatus status,
            String mode,
            boolean dummy
    ) {
        public static CreatePaymentResponse from(PaymentTransaction transaction, String keyId, String mode, boolean dummy) {
            return new CreatePaymentResponse(
                    transaction.getId(),
                    keyId,
                    transaction.getRazorpayOrderId(),
                    transaction.getAmount(),
                    transaction.getAmountPaise(),
                    transaction.getCurrency(),
                    transaction.getStatus(),
                    mode,
                    dummy
            );
        }
    }

    public record VerifyPaymentRequest(
            @NotBlank String razorpayOrderId,
            @NotBlank String razorpayPaymentId,
            @NotBlank String razorpaySignature
    ) {}

    public record PaymentSummary(
            UUID id,
            PaymentTargetType targetType,
            UUID targetId,
            BigDecimal amount,
            long amountPaise,
            String currency,
            PaymentStatus status,
            String razorpayOrderId,
            String razorpayPaymentId,
            String failureReason,
            String userName,
            String userEmail,
            Instant createdAt
    ) {
        public static PaymentSummary from(PaymentTransaction transaction) {
            return new PaymentSummary(
                    transaction.getId(),
                    transaction.getTargetType(),
                    transaction.getTargetId(),
                    transaction.getAmount(),
                    transaction.getAmountPaise(),
                    transaction.getCurrency(),
                    transaction.getStatus(),
                    transaction.getRazorpayOrderId(),
                    transaction.getRazorpayPaymentId(),
                    transaction.getFailureReason(),
                    transaction.getUser().getFullName(),
                    transaction.getUser().getEmail(),
                    transaction.getCreatedAt()
            );
        }
    }
}
