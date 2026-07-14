package com.durwankur.trainingcenter.contact;

import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "contact_inquiries")
public class ContactInquiry extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    private String phone;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(nullable = false)
    private boolean resolved;

    // Added: read/unread tracking
    @Column(nullable = false)
    @Builder.Default
    private boolean read = false;

    // Added: admin reply
    @Column(columnDefinition = "TEXT")
    private String replyText;

    private Instant repliedAt;
}
