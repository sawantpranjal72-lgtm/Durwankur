package com.durwankur.trainingcenter.cart;

import com.durwankur.trainingcenter.catalog.Product;
import com.durwankur.trainingcenter.catalog.ProductRepository;
import com.durwankur.trainingcenter.catalog.ProductVariant;
import com.durwankur.trainingcenter.catalog.ProductVariantRepository;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CartService {
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;

    @Transactional
    public CartDtos.CartResponse getCart(AppUser user) {
        return CartDtos.CartResponse.from(cartFor(user));
    }

    @Transactional
    public CartDtos.CartResponse add(AppUser user, CartDtos.AddCartItemRequest request) {
        Cart cart = cartFor(user);
        Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        if (!product.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product is not available");
        }

        // Resolve variant
        ProductVariant variant = null;
        if (request.variantId() != null) {
            variant = variantRepository.findById(request.variantId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Variant not found"));
            if (!variant.getProduct().getId().equals(product.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Variant does not belong to this product");
            }
            if (!variant.isActive()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected variant is not available");
            }
        }

        // Stock check
        int available = variant != null ? variant.getStockQuantity() : product.getStockQuantity();
        if (available < request.quantity()) {
            throw new ApiException(HttpStatus.CONFLICT, "Only " + available + " units available");
        }

        // Determine the unit price from variant or base product
        BigDecimal unitPrice = variant != null ? variant.getPrice() : product.getPrice();
        UUID variantId = variant != null ? variant.getId() : null;
        String variantLabel = variant != null ? variant.getLabel() : null;

        // Check if same product+variant already in cart → increment
        final UUID fVariantId = variantId;
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId())
                          && java.util.Objects.equals(i.getVariantId(), fVariantId))
                .findFirst()
                .orElseGet(() -> {
                    CartItem newItem = CartItem.builder()
                            .cart(cart)
                            .product(product)
                            .variantId(fVariantId)
                            .variantLabel(variantLabel)
                            .unitPrice(unitPrice)
                            .quantity(0)
                            .build();
                    cart.getItems().add(newItem);
                    return newItem;
                });

        int nextQty = item.getQuantity() + request.quantity();
        if (nextQty > available) {
            throw new ApiException(HttpStatus.CONFLICT, "Only " + available + " units available");
        }
        // Always update price snapshot (in case price changed)
        item.setUnitPrice(unitPrice);
        item.setVariantLabel(variantLabel);
        item.setQuantity(nextQty);
        return CartDtos.CartResponse.from(cartRepository.save(cart));
    }

    @Transactional
    public CartDtos.CartResponse update(AppUser user, UUID itemId, CartDtos.UpdateCartItemRequest request) {
        Cart cart = cartFor(user);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Cart item not found"));
        if (request.quantity() <= 0) {
            cart.getItems().remove(item);
        } else {
            // Stock check
            int available = item.getVariantId() != null
                    ? variantRepository.findById(item.getVariantId())
                        .map(ProductVariant::getStockQuantity).orElse(0)
                    : item.getProduct().getStockQuantity();
            if (available < request.quantity()) {
                throw new ApiException(HttpStatus.CONFLICT, "Only " + available + " units available");
            }
            item.setQuantity(request.quantity());
        }
        return CartDtos.CartResponse.from(cartRepository.save(cart));
    }

    @Transactional
    public void clear(AppUser user) {
        Cart cart = cartFor(user);
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    public Cart cartFor(AppUser user) {
        return cartRepository.findByUser(user)
                .orElseGet(() -> cartRepository.save(Cart.builder().user(user).build()));
    }
}
