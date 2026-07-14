package com.durwankur.trainingcenter.notification;

import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.user.AppUser;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final EmailTemplateService emailTpl;
    private final AppProperties properties;

    @Transactional
    public void notify(AppUser user, NotificationType type, String title, String message, boolean sendEmail) {
        notificationRepository.save(Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(message)
                .readFlag(false)
                .build());
        if (sendEmail) {
            emailService.sendHtml(user.getEmail(), title,
                    emailTpl.wrap(title,
                            emailTpl.greeting(user.getFullName())
                            + emailTpl.heading(title)
                            + emailTpl.paragraph(message)
                            + emailTpl.signature()));
        }
    }

    public void notifyAdmin(String title, String message) {
        if (properties.adminEmail() != null && !properties.adminEmail().isBlank()) {
            emailService.sendHtml(properties.adminEmail(), title,
                    emailTpl.wrap(title,
                            emailTpl.heading(title)
                            + emailTpl.paragraph(message)
                            + emailTpl.signature()));
        }
    }

    @Transactional
    public void notifyStaff(NotificationType type, String title, String message) {
        List<AppUser> staff = userRepository.findByRoleIn(List.of(Role.SUPER_ADMIN, Role.ADMIN, Role.STAFF));
        staff.forEach(user -> notificationRepository.save(Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(message)
                .readFlag(false)
                .build()));
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationDtos.NotificationSummary> list(AppUser user, Pageable pageable) {
        return PageResponse.from(notificationRepository.findByUserOrderByCreatedAtDesc(user, pageable)
                .map(NotificationDtos.NotificationSummary::from));
    }

    @Transactional
    public void markRead(AppUser user, UUID id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!notification.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        notification.setReadFlag(true);
    }

    @Transactional
    public int markAllRead(AppUser user) {
        return notificationRepository.markAllRead(user);
    }

    public long unreadCount(AppUser user) {
        return notificationRepository.countByUserAndReadFlagFalse(user);
    }
}
