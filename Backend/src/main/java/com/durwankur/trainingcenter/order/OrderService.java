package com.durwankur.trainingcenter.order;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.cart.Cart;
import com.durwankur.trainingcenter.cart.CartItem;
import com.durwankur.trainingcenter.cart.CartService;
import com.durwankur.trainingcenter.catalog.Product;
import com.durwankur.trainingcenter.catalog.ProductRepository;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.common.enums.OrderStatus;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.NotificationService;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {
    private static final BigDecimal GST_RATE = new BigDecimal("0.18");

    private final OrderRepository orderRepository;
    private final CartService cartService;
    private final ProductRepository productRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    @Transactional
    public OrderDtos.OrderResponse checkout(AppUser user, OrderDtos.CheckoutRequest request) {
        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Please verify your email address before placing an order. Check your inbox for a verification link.");
        }
        Cart cart = cartService.cartFor(user);
        if (cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }
        CustomerOrder order = CustomerOrder.builder()
                .orderNumber(nextOrderNumber())
                .user(user)
                .status(OrderStatus.PENDING_PAYMENT)
                .shippingAddress(request.shippingAddress())
                .totalAmount(BigDecimal.ZERO)
                .notes(blankToNull(request.notes()))
                .statusUpdatedAt(Instant.now())
                .build();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem item : cart.getItems()) {
            Product product = productRepository.findLockedById(item.getProduct().getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
            if (product.getStockQuantity() < item.getQuantity()) {
                throw new ApiException(HttpStatus.CONFLICT, "Insufficient stock for " + product.getName());
            }
            product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
            // Use the variant price snapshot stored at cart-add time
            BigDecimal linePrice = item.getUnitPrice() != null ? item.getUnitPrice() : product.getPrice();
            BigDecimal lineSubtotal = linePrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            subtotal = subtotal.add(lineSubtotal);
            order.getItems().add(OrderItem.builder()
                    .order(order)
                    .product(product)
                    .productName(product.getName()
                            + (item.getVariantLabel() != null ? " — " + item.getVariantLabel() : ""))
                    .unitPrice(linePrice)
                    .quantity(item.getQuantity())
                    .subtotal(lineSubtotal)
                    .build());
        }
        BigDecimal tax = subtotal.multiply(GST_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal shipping = BigDecimal.ZERO;
        order.setSubtotalAmount(subtotal);
        order.setTaxAmount(tax);
        order.setShippingAmount(shipping);
        order.setTotalAmount(subtotal.add(tax).add(shipping));
        orderRepository.save(order);
        cart.getItems().clear();
        notificationService.notify(user, NotificationType.ORDER_PLACED, "Order placed", "Order " + order.getOrderNumber() + " is awaiting payment.", true);
        notificationService.notifyAdmin("New order placed", "Order " + order.getOrderNumber() + " was placed for INR " + order.getTotalAmount() + ".");
        auditService.log(user.getEmail(), "CHECKOUT_ORDER", "ORDER", order.getId().toString(), order.getOrderNumber());
        return OrderDtos.OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDtos.OrderResponse> myOrders(AppUser user, Pageable pageable) {
        return PageResponse.from(orderRepository.findByUserOrderByCreatedAtDesc(user, pageable).map(OrderDtos.OrderResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDtos.OrderResponse> allOrders(String keyword, OrderStatus status, Pageable pageable) {
        return PageResponse.from(orderRepository.search(blankToNull(keyword), status, pageable).map(OrderDtos.OrderResponse::from));
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderResponse getForUser(AppUser user, UUID id) {
        CustomerOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        if (!order.getUser().getId().equals(user.getId()) && !user.getRole().isStaffOrAbove()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your order");
        }
        return OrderDtos.OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderResponse trackByNumber(AppUser user, String orderNumber) {
        if (isBlank(orderNumber)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order number is required");
        }
        CustomerOrder order = orderRepository.findByUserAndOrderNumberIgnoreCase(user, orderNumber.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found for this account"));
        return OrderDtos.OrderResponse.from(order);
    }

    @Transactional
    public OrderDtos.OrderResponse updateStatus(UUID id, OrderDtos.UpdateOrderStatusRequest request, AppUser actor) {
        CustomerOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        OrderStatus status = request.status();
        OrderStatus previous = order.getStatus();
        validateTransition(previous, status);
        applyTracking(order, request);
        stampStatus(order, status);
        order.setStatus(status);
        if (status == OrderStatus.CANCELLED || status == OrderStatus.REFUNDED) {
            restoreStock(order);
        }
        String note = defaultStatusNote(order, previous, status, request.note());
        order.setLastStatusNote(note);
        notificationService.notify(order.getUser(), NotificationType.ORDER_PLACED,
                "Order update: " + order.getOrderNumber(), note, true);
        auditService.log(actor.getEmail(), "UPDATE_ORDER_STATUS", "ORDER", id.toString(), previous + " -> " + status);
        return OrderDtos.OrderResponse.from(order);
    }

    @Transactional
    public void markPaid(CustomerOrder order) {
        validateTransition(order.getStatus(), OrderStatus.PAID);
        order.setStatus(OrderStatus.PAID);
        stampStatus(order, OrderStatus.PAID);
        order.setLastStatusNote("Payment received. We are preparing your order.");
    }

    public CustomerOrder requireOrder(UUID id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private void validateTransition(OrderStatus current, OrderStatus next) {
        if (next == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order status is required");
        }
        if (current == next) {
            return;
        }
        EnumSet<OrderStatus> allowed = switch (current) {
            case PENDING_PAYMENT -> EnumSet.of(OrderStatus.PAID, OrderStatus.CANCELLED);
            case PAID -> EnumSet.of(OrderStatus.PACKED, OrderStatus.CANCELLED, OrderStatus.REFUNDED);
            case PACKED -> EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED, OrderStatus.REFUNDED);
            case SHIPPED -> EnumSet.of(OrderStatus.DELIVERED, OrderStatus.REFUNDED);
            case DELIVERED -> EnumSet.of(OrderStatus.REFUNDED);
            case CANCELLED, REFUNDED -> EnumSet.noneOf(OrderStatus.class);
        };
        if (!allowed.contains(next)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot move order from " + current + " to " + next);
        }
    }

    private void applyTracking(CustomerOrder order, OrderDtos.UpdateOrderStatusRequest request) {
        if (request.trackingNumber() != null) {
            order.setTrackingNumber(blankToNull(request.trackingNumber()));
        }
        if (request.courierName() != null) {
            order.setCourierName(blankToNull(request.courierName()));
        }
        if (request.trackingUrl() != null) {
            order.setTrackingUrl(blankToNull(request.trackingUrl()));
        }
        if (request.estimatedDelivery() != null) {
            order.setEstimatedDelivery(request.estimatedDelivery());
        }
        if (request.status() == OrderStatus.SHIPPED
                && (isBlank(order.getTrackingNumber()) || isBlank(order.getCourierName()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tracking number and courier name are required before shipping");
        }
    }

    private void stampStatus(CustomerOrder order, OrderStatus status) {
        Instant now = Instant.now();
        order.setStatusUpdatedAt(now);
        switch (status) {
            case PAID -> order.setPaidAt(now);
            case PACKED -> order.setPackedAt(now);
            case SHIPPED -> order.setShippedAt(now);
            case DELIVERED -> order.setDeliveredAt(now);
            case CANCELLED, REFUNDED -> order.setCancelledAt(now);
            case PENDING_PAYMENT -> {
            }
        }
    }

    private void restoreStock(CustomerOrder order) {
        if (order.isStockRestored()) {
            return;
        }
        order.getItems().forEach(item -> {
            Product product = item.getProduct();
            product.setStockQuantity(product.getStockQuantity() + item.getQuantity());
        });
        order.setStockRestored(true);
    }

    private String defaultStatusNote(CustomerOrder order, OrderStatus previous, OrderStatus status, String provided) {
        if (!isBlank(provided)) {
            return provided.trim();
        }
        String note = switch (status) {
            case PAID -> "Payment received. We are preparing your order.";
            case PACKED -> "Your order has been packed and is ready for dispatch.";
            case SHIPPED -> "Your order has shipped"
                    + (isBlank(order.getCourierName()) ? "" : " with " + order.getCourierName())
                    + (isBlank(order.getTrackingNumber()) ? "." : ". Tracking number: " + order.getTrackingNumber() + ".");
            case DELIVERED -> "Your order has been delivered. Thank you for shopping with us.";
            case CANCELLED -> "Your order has been cancelled. Any eligible refund will be processed as per policy.";
            case REFUNDED -> "Your order refund has been processed.";
            case PENDING_PAYMENT -> "Your order is awaiting payment.";
        };
        return previous == status ? "Order details updated. " + note : note;
    }

    private String blankToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String nextOrderNumber() {
        return "ORD-" + DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneOffset.UTC).format(Instant.now()) + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}