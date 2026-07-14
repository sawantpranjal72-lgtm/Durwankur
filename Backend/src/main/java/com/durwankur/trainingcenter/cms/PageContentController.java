package com.durwankur.trainingcenter.cms;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/cms")
@RequiredArgsConstructor
public class PageContentController {

    private final PageContentRepository repository;
    private final AuditService auditService;

    @GetMapping("/pages/{slug}")
    public ResponseEntity<ApiResponse<Map<String, String>>> getPageContent(@PathVariable String slug) {
        Map<String, String> map = repository.findByPageSlugAndActiveTrue(slug).stream()
            .collect(Collectors.toMap(PageContent::getContentKey, PageContent::getContentValue));
        return ResponseEntity.ok(ApiResponse.success(map));
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<Map<String, String>>> getAllContent() {
        Map<String, String> map = repository.findAllActive().stream()
            .collect(Collectors.toMap(PageContent::getContentKey, PageContent::getContentValue));
        return ResponseEntity.ok(ApiResponse.success(map));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PageContentDtos.PageContentResponse>> upsertContent(
            @RequestBody PageContentDtos.ContentRequest req) {
        PageContent content = repository.findByContentKey(req.contentKey()).orElse(new PageContent());
        content.setContentKey(req.contentKey());
        content.setContentValue(req.contentValue());
        content.setPageSlug(req.pageSlug());
        content.setContentType(req.contentType() != null ? req.contentType() : "text");
        content.setActive(true);
        repository.save(content);
        auditService.log("system", "CMS_CONTENT_UPDATED", "PageContent", content.getId().toString(), req.contentKey());
        return ResponseEntity.ok(ApiResponse.success(
            new PageContentDtos.PageContentResponse(content.getContentKey(), content.getContentValue(),
                content.getPageSlug(), content.getContentType())));
    }

    @DeleteMapping("/{key}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteContent(@PathVariable String key) {
        repository.findByContentKey(key).ifPresent(c -> { c.setActive(false); repository.save(c); });
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
