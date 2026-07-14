package com.durwankur.trainingcenter.contact;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/contact")
@RequiredArgsConstructor
public class ContactController {

    private final ContactService contactService;

    @PostMapping
    public ApiResponse<ContactDtos.ContactResponse> submit(
            @Valid @RequestBody ContactDtos.ContactRequest request) {
        return ApiResponse.ok("Inquiry submitted", contactService.submit(request));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<PageResponse<ContactDtos.ContactResponse>> list(
            @PageableDefault(size = 30, sort = "createdAt") Pageable pageable) {
        return ApiResponse.ok("Inquiries loaded", contactService.list(pageable));
    }

    @PatchMapping("/admin/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<Void> resolve(@PathVariable UUID id) {
        contactService.resolve(id);
        return ApiResponse.ok("Resolved");
    }

    @PatchMapping("/admin/{id}/read")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<Void> markRead(@PathVariable UUID id) {
        contactService.markRead(id);
        return ApiResponse.ok("Marked read");
    }

    @PostMapping("/admin/{id}/reply")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<ContactDtos.ContactResponse> reply(
            @PathVariable UUID id,
            @Valid @RequestBody ContactDtos.ReplyRequest request) {
        return ApiResponse.ok("Reply sent", contactService.reply(id, request));
    }
}
