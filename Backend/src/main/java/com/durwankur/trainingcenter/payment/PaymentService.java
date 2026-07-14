package com.durwankur.trainingcenter.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.common.enums.OrderStatus;
import com.durwankur.trainingcenter.common.enums.PaymentStatus;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.invoice.InvoiceService;
import com.durwankur.trainingcenter.notification.NotificationService;
import com.durwankur.trainingcenter.order.CustomerOrder;
import com.durwankur.trainingcenter.order.OrderService;
import com.durwankur.trainingcenter.training.Enrollment;
import com.durwankur.trainingcenter.training.EnrollmentRepository;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {
    private final PaymentTransactionRepository paymentRepository;
    private final OrderService orderService;
    private final EnrollmentRepository enrollmentRepository;
    private final InvoiceService invoiceService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final PaymentGatewayFactory paymentGatewayFactory;
    private final ObjectMapper objectMapper;

    @Transactional
    public PaymentDtos.PaymentSummary recordOfflinePayment(AppUser user, Enrollment enrollment, String paymentMode, String reference) {
        if (enrollment.getAmount() == null || enrollment.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return null; // nothing to record (e.g. waived/free seat)
        }
        PaymentTransaction tx = paymentRepository.save(PaymentTransaction.builder()
                .user(user)
                .targetType(PaymentTargetType.COURSE_ENROLLMENT)
                .targetId(enrollment.getId())
                .amount(enrollment.getAmount())
                .amountPaise(enrollment.getAmount().multiply(BigDecimal.valueOf(100)).longValueExact())
                .currency("INR")
                .status(PaymentStatus.PAID)
                .idempotencyKey("OFFLINE-" + enrollment.getId())
                .razorpayOrderId("OFFLINE-" + paymentMode + "-" + enrollment.getId())
                .razorpayPaymentId(reference == null || reference.isBlank() ? null : reference)
                .build());
        return PaymentDtos.PaymentSummary.from(tx);
    }

    @Transactional
    public PaymentDtos.CreatePaymentResponse createOrderPayment(AppUser user, UUID orderId, String idempotencyKey) {
        CustomerOrder order = orderService.requireOrder(orderId);
        if (!order.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your order");
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new ApiException(HttpStatus.CONFLICT, "Order is not awaiting payment");
        }
        String key = normalizeKey(idempotencyKey, "order-" + orderId);
        return response(createPayment(user, PaymentTargetType.ORDER, orderId, order.getTotalAmount(), order.getOrderNumber(), key));
    }

    @Transactional
    public PaymentDtos.CreatePaymentResponse createCoursePayment(AppUser user, UUID enrollmentId, String idempotencyKey) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Enrollment not found"));
        if (!enrollment.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your enrollment");
        }
        if (enrollment.getStatus() != EnrollmentStatus.RESERVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Enrollment is not awaiting payment");
        }
        String key = normalizeKey(idempotencyKey, "course-" + enrollmentId);
        return response(createPayment(user, PaymentTargetType.COURSE_ENROLLMENT, enrollmentId, enrollment.getAmount(), enrollment.getEnrollmentNumber(), key));
    }

    @Transactional
    public PaymentDtos.PaymentSummary verify(UUID localPaymentId, PaymentDtos.VerifyPaymentRequest request, AppUser user) {
        PaymentTransaction transaction = paymentRepository.findById(localPaymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found"));
        if (!transaction.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your payment");
        }
        if (transaction.getStatus() == PaymentStatus.PAID) {
            return PaymentDtos.PaymentSummary.from(transaction);
        }
        paymentGatewayFactory.current().verifyPayment(transaction, request);
        if (!transaction.getRazorpayOrderId().equals(request.razorpayOrderId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment order mismatch");
        }
        paymentRepository.findByRazorpayPaymentId(request.razorpayPaymentId()).ifPresent(existing -> {
            if (!existing.getId().equals(transaction.getId())) {
                throw new ApiException(HttpStatus.CONFLICT, "Duplicate payment received");
            }
        });
        transaction.setRazorpayPaymentId(request.razorpayPaymentId());
        transaction.setRazorpaySignature(request.razorpaySignature());
        markPaid(transaction, "client-verification");
        return PaymentDtos.PaymentSummary.from(transaction);
    }

    @Transactional
    public void handleWebhook(String body, String signature) {
        PaymentGateway gateway = paymentGatewayFactory.current();
        if (gateway.dummy()) {
            return;
        }
        gateway.verifyWebhook(body, signature);
        try {
            JsonNode root = objectMapper.readTree(body);
            String event = root.path("event").asText();
            if (!"payment.captured".equals(event) && !"order.paid".equals(event)) {
                return;
            }
            JsonNode payment = root.path("payload").path("payment").path("entity");
            String razorpayOrderId = payment.path("order_id").asText();
            String razorpayPaymentId = payment.path("id").asText();
            PaymentTransaction transaction = paymentRepository.findByRazorpayOrderId(razorpayOrderId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Webhook payment order not found"));
            if (transaction.getStatus() != PaymentStatus.PAID) {
                transaction.setRazorpayPaymentId(razorpayPaymentId);
                transaction.setRawPayload(body);
                markPaid(transaction, "razorpay-webhook");
            }
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid webhook payload");
        }
    }

    @Transactional
    public PaymentDtos.PaymentSummary fail(UUID localPaymentId, String reason, AppUser user) {
        PaymentTransaction transaction = paymentRepository.findById(localPaymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found"));
        if (!transaction.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your payment");
        }
        transaction.setStatus(PaymentStatus.FAILED);
        transaction.setFailureReason(reason);
        notificationService.notify(transaction.getUser(), NotificationType.PAYMENT_FAILED,
                "Payment failed", isBlank(reason) ? "Your payment attempt could not be completed." : reason, true);
        auditService.log(user.getEmail(), "PAYMENT_FAILED", "PAYMENT", transaction.getId().toString(), reason);
        return PaymentDtos.PaymentSummary.from(transaction);
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentDtos.PaymentSummary> allPayments(String keyword, Pageable pageable) {
        return PageResponse.from(paymentRepository.search(blankToNull(keyword), pageable).map(PaymentDtos.PaymentSummary::from));
    }

    private PaymentTransaction createPayment(AppUser user, PaymentTargetType targetType, UUID targetId, BigDecimal amount, String receipt, String idempotencyKey) {
        paymentRepository.findByIdempotencyKey(idempotencyKey).ifPresent(existing -> {
            throw new ApiException(HttpStatus.CONFLICT, "Duplicate payment request. Use the existing payment attempt.");
        });
        long amountPaise = amount.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValueExact();
        PaymentGatewayOrder gatewayOrder = paymentGatewayFactory.current().createOrder(amountPaise, "INR", receipt);
        PaymentTransaction transaction = paymentRepository.save(PaymentTransaction.builder()
                .user(user)
                .targetType(targetType)
                .targetId(targetId)
                .amount(amount)
                .amountPaise(amountPaise)
                .currency("INR")
                .status(PaymentStatus.CREATED)
                .idempotencyKey(idempotencyKey)
                .razorpayOrderId(gatewayOrder.orderId())
                .build());
        auditService.log(user.getEmail(), "PAYMENT_ORDER_CREATED", "PAYMENT", transaction.getId().toString(), targetType.name());
        return transaction;
    }

    private PaymentDtos.CreatePaymentResponse response(PaymentTransaction transaction) {
        PaymentGateway gateway = paymentGatewayFactory.current();
        return PaymentDtos.CreatePaymentResponse.from(
                transaction,
                gateway.keyId(),
                gateway.mode().name(),
                gateway.dummy()
        );
    }

    private void markPaid(PaymentTransaction transaction, String source) {
        transaction.setStatus(PaymentStatus.PAID);
        if (transaction.getTargetType() == PaymentTargetType.ORDER) {
            CustomerOrder order = orderService.requireOrder(transaction.getTargetId());
            orderService.markPaid(order);
            invoiceService.generateForOrder(order);
            notificationService.notify(order.getUser(), NotificationType.PAYMENT_SUCCESS, "Payment successful", "Payment received for order " + order.getOrderNumber() + ".", true);
            notificationService.notifyAdmin("Order payment received", "Payment received for order " + order.getOrderNumber() + " amount INR " + transaction.getAmount() + ".");
        } else if (transaction.getTargetType() == PaymentTargetType.COURSE_ENROLLMENT) {
            Enrollment enrollment = enrollmentRepository.findById(transaction.getTargetId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Enrollment not found"));
            enrollment.setStatus(EnrollmentStatus.PAID);
            notificationService.notify(enrollment.getUser(), NotificationType.COURSE_ENROLLMENT, "Course enrollment confirmed", "You are enrolled in " + enrollment.getCourse().getTitle() + ".", true);
            notificationService.notifyAdmin("Course payment received", "Enrollment " + enrollment.getEnrollmentNumber() + " is paid for " + enrollment.getCourse().getTitle() + ".");
        }
        auditService.log(transaction.getUser().getEmail(), "PAYMENT_PAID", "PAYMENT", transaction.getId().toString(), source);
    }

    private String normalizeKey(String provided, String fallback) {
        return isBlank(provided) ? fallback + "-" + UUID.randomUUID() : provided.trim();
    }

    private String blankToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

}