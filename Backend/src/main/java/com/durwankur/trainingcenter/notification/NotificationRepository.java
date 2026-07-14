package com.durwankur.trainingcenter.notification;

import com.durwankur.trainingcenter.user.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    Page<Notification> findByUserOrderByCreatedAtDesc(AppUser user, Pageable pageable);

    long countByUserAndReadFlagFalse(AppUser user);

    @Modifying
    @Query("UPDATE Notification n SET n.readFlag = true WHERE n.user = :user AND n.readFlag = false")
    int markAllRead(@Param("user") AppUser user);
}
