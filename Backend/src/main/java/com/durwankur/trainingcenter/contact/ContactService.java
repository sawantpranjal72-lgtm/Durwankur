package com.durwankur.trainingcenter.contact;

import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.EmailService;
import com.durwankur.trainingcenter.notification.EmailTemplateService;
import com.durwankur.trainingcenter.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ContactService {

    private final ContactInquiryRepository contactRepository;
    private final EmailService emailService;
    private final EmailTemplateService emailTpl;
    private final NotificationService notificationService;
    private final AppProperties properties;

    @Transactional
    @CacheEvict(value = "admin-metrics", allEntries = true)
    public ContactDtos.ContactResponse submit(ContactDtos.ContactRequest request) {
        ContactInquiry inquiry = contactRepository.save(ContactInquiry.builder()
                .name(request.name())
                .email(request.email())
                .phone(request.phone())
                .subject(request.subject())
                .message(request.message())
                .resolved(false)
                .read(false)
                .build());

        // Notify admin (HTML email)
        emailService.sendHtml(properties.adminEmail(),
                "New Contact Inquiry: " + request.subject(),
                emailTpl.wrap("New inquiry from " + request.name(),
                        emailTpl.heading("\uD83D\uDCEC New Contact Inquiry")
                        + emailTpl.detailsTable(java.util.Map.of(
                                "From",    request.name(),
                                "Email",   request.email(),
                                "Phone",   request.phone() != null ? request.phone() : "Not provided",
                                "Subject", request.subject()))
                        + emailTpl.quoteBlock(request.message())
                        + emailTpl.button("Open Admin Dashboard", properties.frontendUrl() + "/admin?tab=inquiries")
                        + emailTpl.signature()));

        notificationService.notifyStaff(NotificationType.CONTACT_INQUIRY,
                "New contact inquiry", request.name() + " — " + request.subject());

        // Confirmation to sender (HTML email)
        emailService.sendHtml(request.email(),
                "We received your message \u2014 Durwankur Mobile Training Center",
                emailTpl.wrap("Thanks for reaching out!",
                        emailTpl.greeting(request.name())
                        + emailTpl.heading("\u2705 Message Received")
                        + emailTpl.paragraph("Thank you for contacting Durwankur Mobile Training Center. Our team will get back to you within 24 hours.")
                        + emailTpl.quoteBlock(request.message())
                        + emailTpl.infoBox("Subject: " + request.subject())
                        + emailTpl.signature()));

        return ContactDtos.ContactResponse.from(inquiry);
    }

    @Transactional(readOnly = true)
    public PageResponse<ContactDtos.ContactResponse> list(Pageable pageable) {
        return PageResponse.from(
            contactRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(ContactDtos.ContactResponse::from));
    }

    @Transactional
    @CacheEvict(value = "admin-metrics", allEntries = true)
    public void resolve(UUID id) {
        findOrThrow(id).setResolved(true);
    }

    @Transactional
    public void markRead(UUID id) {
        findOrThrow(id).setRead(true);
    }

    @Transactional
    @CacheEvict(value = "admin-metrics", allEntries = true)
    public ContactDtos.ContactResponse reply(UUID id, ContactDtos.ReplyRequest request) {
        ContactInquiry inquiry = findOrThrow(id);
        inquiry.setReplyText(request.replyText());
        inquiry.setRepliedAt(Instant.now());
        inquiry.setRead(true);
        inquiry.setResolved(true);

        // Send reply email (HTML)
        emailService.sendHtml(inquiry.getEmail(),
                "Re: " + inquiry.getSubject() + " \u2014 Durwankur Mobile Training Center",
                emailTpl.wrap("Reply to your inquiry",
                        emailTpl.greeting(inquiry.getName())
                        + emailTpl.heading("\uD83D\uDCAC We've Replied to Your Message")
                        + emailTpl.paragraph("Regarding your inquiry: \"" + inquiry.getSubject() + "\"")
                        + emailTpl.quoteBlock(request.replyText())
                        + emailTpl.divider()
                        + emailTpl.paragraph("Your original message:")
                        + emailTpl.quoteBlock(inquiry.getMessage())
                        + emailTpl.signature()));

        return ContactDtos.ContactResponse.from(contactRepository.save(inquiry));
    }

    private ContactInquiry findOrThrow(UUID id) {
        return contactRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Inquiry not found"));
    }
}
