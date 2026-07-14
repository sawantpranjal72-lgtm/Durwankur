package com.durwankur.trainingcenter.gallery;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/gallery")
@RequiredArgsConstructor
public class GalleryController {

    private final GalleryService galleryService;

    // ── Public ──────────────────────────────────────────────────
    @GetMapping
    public ApiResponse<PageResponse<GalleryDtos.GalleryResponse>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) GalleryItem.MediaType mediaType,
            @PageableDefault(size = 18, sort = "sortOrder") Pageable pageable) {
        return ApiResponse.ok("Gallery", galleryService.listPublic(category, mediaType, pageable));
    }

    @GetMapping("/featured")
    public ApiResponse<List<GalleryDtos.GalleryResponse>> featured() {
        return ApiResponse.ok("Featured", galleryService.featured());
    }

    @GetMapping("/categories")
    public ApiResponse<List<String>> categories() {
        return ApiResponse.ok("Categories", galleryService.categories());
    }

    // ── Admin ────────────────────────────────────────────────────
    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<PageResponse<GalleryDtos.GalleryResponse>> adminList(
            @PageableDefault(size = 50) Pageable pageable) {
        return ApiResponse.ok("Admin gallery", galleryService.listAdmin(pageable));
    }

    @PostMapping("/admin")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<GalleryDtos.GalleryResponse> create(
            @Valid @RequestBody GalleryDtos.CreateRequest req) {
        return ApiResponse.ok("Created", galleryService.create(req));
    }

    @PatchMapping("/admin/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public ApiResponse<GalleryDtos.GalleryResponse> update(
            @PathVariable UUID id,
            @RequestBody GalleryDtos.UpdateRequest req) {
        return ApiResponse.ok("Updated", galleryService.update(id, req));
    }

    @DeleteMapping("/admin/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    public void delete(@PathVariable UUID id) {
        galleryService.delete(id);
    }
}
