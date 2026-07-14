package com.durwankur.trainingcenter.notification;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notificationService;
    private final CurrentUser currentUser;

    @GetMapping
    ApiResponse<PageResponse<NotificationDtos.NotificationSummary>> list(Pageable pageable) {
        return ApiResponse.ok("Notifications loaded", notificationService.list(currentUser.get(), pageable));
    }

    @GetMapping("/unread-count")
    ApiResponse<Map<String, Long>> unreadCount() {
        return ApiResponse.ok("Unread count loaded", Map.of("count", notificationService.unreadCount(currentUser.get())));
    }

    @PatchMapping("/{id}/read")
    ApiResponse<Void> markRead(@PathVariable UUID id) {
        notificationService.markRead(currentUser.get(), id);
        return ApiResponse.ok("Notification marked read");
    }

    @PostMapping("/mark-all-read")
    ApiResponse<Map<String, Integer>> markAllRead() {
        return ApiResponse.ok("Notifications marked read", Map.of("updated", notificationService.markAllRead(currentUser.get())));
    }
}
