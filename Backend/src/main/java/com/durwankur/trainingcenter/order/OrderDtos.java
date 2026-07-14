package com.durwankur.trainingcenter.order;

import com.durwankur.trainingcenter.common.enums.OrderStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class OrderDtos {
    private OrderDtos() {}

    public record CheckoutRequest(
            @NotBlank String shippingAddress,
            String notes
    ) {}

    public record UpdateOrderStatusRequest(
            @NotNull OrderStatus status,
            @Size(max = 120) String trackingNumber,
            @Size(max = 120) String courierName,
            @Size(max = 500) String trackingUrl,
            LocalDate estimatedDelivery,
            String note
    ) {}

    public record OrderItemResponse(UUID productId, String productName, BigDecimal unitPrice, int quantity, BigDecimal subtotal, String imageUrl) {
        public static OrderItemResponse from(OrderItem item) {
            String imageUrl = item.getProduct().getImages().stream()
                    .findFirst()
                    .map(image -> image.getUrl())
                    .orElse(null);
            return new OrderItemResponse(
                    item.getProduct().getId(),
                    item.getProductName(),
                    item.getUnitPrice(),
                    item.getQuantity(),
                    item.getSubtotal(),
                    imageUrl
            );
        }
    }

    public record OrderTimelineStepResponse(
            OrderStatus status,
            String label,
            String description,
            Instant at,
            boolean completed,
            boolean current
    ) {}

    public record OrderResponse(
            UUID id,
            String orderNumber,
            OrderStatus status,
            BigDecimal subtotalAmount,
            BigDecimal taxAmount,
            BigDecimal shippingAmount,
            BigDecimal totalAmount,
            String shippingAddress,
            String notes,
            List<OrderItemResponse> items,
            String trackingNumber,
            String courierName,
            String trackingUrl,
            LocalDate estimatedDelivery,
            String lastStatusNote,
            Instant paidAt,
            Instant packedAt,
            Instant shippedAt,
            Instant deliveredAt,
            Instant cancelledAt,
            Instant statusUpdatedAt,
            List<OrderTimelineStepResponse> timeline,
            Instant createdAt
    ) {
        public static OrderResponse from(CustomerOrder order) {
            return new OrderResponse(
                    order.getId(),
                    order.getOrderNumber(),
                    order.getStatus(),
                    order.getSubtotalAmount() == null ? order.getTotalAmount() : order.getSubtotalAmount(),
                    order.getTaxAmount() == null ? BigDecimal.ZERO : order.getTaxAmount(),
                    order.getShippingAmount() == null ? BigDecimal.ZERO : order.getShippingAmount(),
                    order.getTotalAmount(),
                    order.getShippingAddress(),
                    order.getNotes(),
                    order.getItems().stream().map(OrderItemResponse::from).toList(),
                    order.getTrackingNumber(),
                    order.getCourierName(),
                    order.getTrackingUrl(),
                    order.getEstimatedDelivery(),
                    order.getLastStatusNote(),
                    order.getPaidAt(),
                    order.getPackedAt(),
                    order.getShippedAt(),
                    order.getDeliveredAt(),
                    order.getCancelledAt(),
                    order.getStatusUpdatedAt(),
                    timeline(order),
                    order.getCreatedAt()
            );
        }

        private static List<OrderTimelineStepResponse> timeline(CustomerOrder order) {
            List<OrderStatus> standardFlow = List.of(
                    OrderStatus.PENDING_PAYMENT,
                    OrderStatus.PAID,
                    OrderStatus.PACKED,
                    OrderStatus.SHIPPED,
                    OrderStatus.DELIVERED
            );
            if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REFUNDED) {
                return List.of(
                        step(order, OrderStatus.PENDING_PAYMENT, standardFlow, "Order placed", "Order received and awaiting payment."),
                        step(order, OrderStatus.PAID, standardFlow, "Payment", "Payment received and order accepted."),
                        new OrderTimelineStepResponse(
                                order.getStatus(),
                                order.getStatus() == OrderStatus.CANCELLED ? "Cancelled" : "Refunded",
                                order.getLastStatusNote(),
                                order.getCancelledAt() == null ? order.getStatusUpdatedAt() : order.getCancelledAt(),
                                true,
                                true
                        )
                );
            }
            return standardFlow.stream()
                    .map(status -> step(order, status, standardFlow, label(status), description(order, status)))
                    .toList();
        }

        private static OrderTimelineStepResponse step(CustomerOrder order, OrderStatus status, List<OrderStatus> flow, String label, String description) {
            int currentIndex = flow.indexOf(order.getStatus());
            int stepIndex = flow.indexOf(status);
            boolean completed = currentIndex < 0 ? timeFor(order, status) != null : currentIndex >= stepIndex;
            return new OrderTimelineStepResponse(
                    status,
                    label,
                    description,
                    timeFor(order, status),
                    completed,
                    order.getStatus() == status
            );
        }

        private static Instant timeFor(CustomerOrder order, OrderStatus status) {
            return switch (status) {
                case PENDING_PAYMENT -> order.getCreatedAt();
                case PAID -> order.getPaidAt();
                case PACKED -> order.getPackedAt();
                case SHIPPED -> order.getShippedAt();
                case DELIVERED -> order.getDeliveredAt();
                case CANCELLED, REFUNDED -> order.getCancelledAt();
            };
        }

        private static String label(OrderStatus status) {
            return switch (status) {
                case PENDING_PAYMENT -> "Placed";
                case PAID -> "Paid";
                case PACKED -> "Packed";
                case SHIPPED -> "Shipped";
                case DELIVERED -> "Delivered";
                case CANCELLED -> "Cancelled";
                case REFUNDED -> "Refunded";
            };
        }

        private static String description(CustomerOrder order, OrderStatus status) {
            return switch (status) {
                case PENDING_PAYMENT -> "Order received and awaiting payment.";
                case PAID -> "Payment received and order accepted.";
                case PACKED -> "Packed by the store team.";
                case SHIPPED -> order.getCourierName() == null
                        ? "Handed over for delivery."
                        : "Shipped with " + order.getCourierName() + ".";
                case DELIVERED -> "Delivered to the customer.";
                case CANCELLED -> "Order cancelled.";
                case REFUNDED -> "Refund completed.";
            };
        }
    }
}
