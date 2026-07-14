package com.durwankur.trainingcenter.cart;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/cart")
@RequiredArgsConstructor
public class CartController {
    private final CartService cartService;
    private final CurrentUser currentUser;

    @GetMapping
    ApiResponse<CartDtos.CartResponse> get() {
        return ApiResponse.ok("Cart loaded", cartService.getCart(currentUser.get()));
    }

    @PostMapping("/items")
    ApiResponse<CartDtos.CartResponse> add(@Valid @RequestBody CartDtos.AddCartItemRequest request) {
        return ApiResponse.ok("Item added", cartService.add(currentUser.get(), request));
    }

    @PatchMapping("/items/{itemId}")
    ApiResponse<CartDtos.CartResponse> update(@PathVariable UUID itemId, @Valid @RequestBody CartDtos.UpdateCartItemRequest request) {
        return ApiResponse.ok("Cart updated", cartService.update(currentUser.get(), itemId, request));
    }

    @DeleteMapping
    ApiResponse<Void> clear() {
        cartService.clear(currentUser.get());
        return ApiResponse.ok("Cart cleared");
    }
}
