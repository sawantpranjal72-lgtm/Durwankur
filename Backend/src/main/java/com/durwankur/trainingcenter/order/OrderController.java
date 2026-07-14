package com.durwankur.trainingcenter.order;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.OrderStatus;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final CurrentUser currentUser;

    @PostMapping("/checkout")
    ApiResponse<OrderDtos.OrderResponse> checkout(@Valid @RequestBody OrderDtos.CheckoutRequest request) {
        return ApiResponse.ok("Order created", orderService.checkout(currentUser.get(), request));
    }

    @GetMapping
    ApiResponse<PageResponse<OrderDtos.OrderResponse>> myOrders(Pageable pageable) {
        return ApiResponse.ok("Orders loaded", orderService.myOrders(currentUser.get(), pageable));
    }

    @GetMapping("/{id}")
    ApiResponse<OrderDtos.OrderResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok("Order loaded", orderService.getForUser(currentUser.get(), id));
    }

    @GetMapping("/track/{orderNumber}")
    ApiResponse<OrderDtos.OrderResponse> track(@PathVariable String orderNumber) {
        return ApiResponse.ok("Order tracking loaded", orderService.trackByNumber(currentUser.get(), orderNumber));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PageResponse<OrderDtos.OrderResponse>> all(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) OrderStatus status,
            Pageable pageable
    ) {
        return ApiResponse.ok("Orders loaded", orderService.allOrders(keyword, status, pageable));
    }

    @PatchMapping("/admin/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<OrderDtos.OrderResponse> status(@PathVariable UUID id, @Valid @RequestBody OrderDtos.UpdateOrderStatusRequest request) {
        return ApiResponse.ok("Order updated", orderService.updateStatus(id, request, currentUser.get()));
    }
}
