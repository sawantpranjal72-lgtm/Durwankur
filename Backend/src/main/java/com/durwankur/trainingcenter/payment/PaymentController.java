package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService paymentService;
    private final CurrentUser currentUser;

    @PostMapping("/orders/{orderId}")
    ApiResponse<PaymentDtos.CreatePaymentResponse> createOrderPayment(
            @PathVariable UUID orderId,
            @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey
    ) {
        return ApiResponse.ok("Payment order created", paymentService.createOrderPayment(currentUser.get(), orderId, idempotencyKey));
    }

    @PostMapping("/courses/{enrollmentId}")
    ApiResponse<PaymentDtos.CreatePaymentResponse> createCoursePayment(
            @PathVariable UUID enrollmentId,
            @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey
    ) {
        return ApiResponse.ok("Payment order created", paymentService.createCoursePayment(currentUser.get(), enrollmentId, idempotencyKey));
    }

    @PostMapping("/{localPaymentId}/verify")
    ApiResponse<PaymentDtos.PaymentSummary> verify(@PathVariable UUID localPaymentId, @Valid @RequestBody PaymentDtos.VerifyPaymentRequest request) {
        return ApiResponse.ok("Payment verified", paymentService.verify(localPaymentId, request, currentUser.get()));
    }

    @PostMapping("/{localPaymentId}/failure")
    ApiResponse<PaymentDtos.PaymentSummary> failure(@PathVariable UUID localPaymentId, @RequestBody(required = false) String reason) {
        return ApiResponse.ok("Payment failure recorded", paymentService.fail(localPaymentId, reason, currentUser.get()));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    ApiResponse<PageResponse<PaymentDtos.PaymentSummary>> all(
            @RequestParam(required = false) String keyword,
            Pageable pageable
    ) {
        return ApiResponse.ok("Payments loaded", paymentService.allPayments(keyword, pageable));
    }

    @PostMapping("/webhook")
    ApiResponse<Void> webhook(@RequestBody String body, @RequestHeader("X-Razorpay-Signature") String signature) {
        paymentService.handleWebhook(body, signature);
        return ApiResponse.ok("Webhook accepted");
    }
}
