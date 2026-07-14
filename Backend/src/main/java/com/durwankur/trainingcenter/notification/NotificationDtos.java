package com.durwankur.trainingcenter.notification;

import com.durwankur.trainingcenter.common.enums.NotificationType;

import java.time.Instant;
import java.util.UUID;

public final class NotificationDtos {
    private NotificationDtos() {}

    public record NotificationSummary(UUID id, NotificationType type, String title, String message, boolean read, Instant createdAt) {
        public static NotificationSummary from(Notification notification) {
            return new NotificationSummary(
                    notification.getId(),
                    notification.getType(),
                    notification.getTitle(),
                    notification.getMessage(),
                    notification.isReadFlag(),
                    notification.getCreatedAt()
            );
        }
    }
}
