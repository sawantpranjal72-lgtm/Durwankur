package com.durwankur.trainingcenter.notification;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {
    private final JavaMailSender mailSender;

    /**
     * Sends a plain-text email. Kept for backward compatibility / fallback.
     */
    public void sendText(String to, String subject, String body) {
        if (to == null || to.isBlank()) {
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        } catch (MailException ex) {
            log.warn("Email delivery failed for {}: {}", to, ex.getMessage());
        }
    }

    /**
     * Sends a richly formatted HTML email with a plain-text fallback.
     * multipart=true is required to set BOTH text/plain and text/html parts.
     */
    public void sendHtml(String to, String subject, String htmlBody, String plainTextFallback) {
        if (to == null || to.isBlank()) return;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            // multipart=true is REQUIRED when calling helper.setText(plain, html)
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plainTextFallback, htmlBody);
            mailSender.send(message);
        } catch (MailException | MessagingException ex) {
            log.warn("HTML email delivery failed for {}: {}", to, ex.getMessage());
        }
    }

    /** Overload — derives a basic plain-text fallback automatically. */
    public void sendHtml(String to, String subject, String htmlBody) {
        String fallback = htmlBody
                .replaceAll("(?s)<style[^>]*>.*?</style>", "")
                .replaceAll("<br\\s*/?>", "\n")
                .replaceAll("<[^>]+>", "")
                .replaceAll("&nbsp;", " ")
                .replaceAll("&amp;", "&")
                .replaceAll("&lt;", "<")
                .replaceAll("&gt;", ">")
                .replaceAll("\\s{2,}", " ")
                .trim();
        sendHtml(to, subject, htmlBody, fallback);
    }

    public void sendInvoice(String to, String subject, String body, String filename, byte[] pdf) {
        if (to == null || to.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body);
            helper.addAttachment(filename, new ByteArrayResource(pdf), "application/pdf");
            mailSender.send(message);
        } catch (MailException | MessagingException ex) {
            log.warn("Invoice email failed for {}: {}", to, ex.getMessage());
        }
    }

    /** Sends an HTML email WITH a PDF attachment (e.g. invoice). */
    public void sendHtmlWithAttachment(String to, String subject, String htmlBody, String filename, byte[] pdf) {
        if (to == null || to.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            helper.addAttachment(filename, new ByteArrayResource(pdf), "application/pdf");
            mailSender.send(message);
        } catch (MailException | MessagingException ex) {
            log.warn("HTML invoice email failed for {}: {}", to, ex.getMessage());
        }
    }
}
