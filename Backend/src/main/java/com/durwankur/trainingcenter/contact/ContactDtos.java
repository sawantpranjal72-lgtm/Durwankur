package com.durwankur.trainingcenter.contact;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.time.Instant;
import java.util.UUID;

public final class ContactDtos {
    private ContactDtos() {}

    public record ContactRequest(
        @NotBlank String name,
        @Email @NotBlank String email,
        String phone,
        @NotBlank String subject,
        @NotBlank String message   // no max-length — backend stores as TEXT
    ) {}

    public record ReplyRequest(@NotBlank String replyText) {}

    public record ContactResponse(
        UUID id, String name, String email, String phone,
        String subject, String message, boolean resolved, boolean read,
        String replyText, Instant repliedAt, Instant createdAt
    ) {
        public static ContactResponse from(ContactInquiry i) {
            return new ContactResponse(
                i.getId(), i.getName(), i.getEmail(), i.getPhone(),
                i.getSubject(), i.getMessage(), i.isResolved(), i.isRead(),
                i.getReplyText(), i.getRepliedAt(), i.getCreatedAt()
            );
        }
    }
}
