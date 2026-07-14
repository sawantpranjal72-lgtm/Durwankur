package com.durwankur.trainingcenter.cart;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CartDtos {
    private CartDtos() {}

    public record AddCartItemRequest(
            @NotNull UUID productId,
            /** Optional: if set, use variant's price and images */
            UUID variantId,
            @Min(1) int quantity
    ) {}

    public record UpdateCartItemRequest(@Min(0) int quantity) {}

    public record CartItemResponse(
            UUID id,
            UUID productId,
            String name,
            UUID variantId,
            String variantLabel,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal subtotal,
            String imageUrl,
            String sku
    ) {
        public static CartItemResponse from(CartItem item) {
            // unitPrice may be null for legacy cart items created before the column was added
            BigDecimal price = item.getUnitPrice() != null
                    ? item.getUnitPrice()
                    : item.getProduct().getPrice();
            BigDecimal subtotal = price.multiply(BigDecimal.valueOf(item.getQuantity()));
            String imageUrl = item.getProduct().getImages().isEmpty() ? null
                    : item.getProduct().getImages().get(0).getUrl();
            return new CartItemResponse(
                    item.getId(),
                    item.getProduct().getId(),
                    item.getProduct().getName()
                            + (item.getVariantLabel() != null ? " — " + item.getVariantLabel() : ""),
                    item.getVariantId(),
                    item.getVariantLabel(),
                    price,
                    item.getQuantity(),
                    subtotal,
                    imageUrl,
                    item.getProduct().getSku()
            );
        }
    }

    public record CartResponse(UUID id, List<CartItemResponse> items, BigDecimal total, int itemCount) {
        public static CartResponse from(Cart cart) {
            List<CartItemResponse> items = cart.getItems().stream().map(CartItemResponse::from).toList();
            BigDecimal total = items.stream().map(CartItemResponse::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            int itemCount = items.stream().mapToInt(CartItemResponse::quantity).sum();
            return new CartResponse(cart.getId(), items, total, itemCount);
        }
    }
}
