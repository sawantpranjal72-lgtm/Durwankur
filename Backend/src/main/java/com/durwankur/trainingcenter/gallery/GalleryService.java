package com.durwankur.trainingcenter.gallery;

import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class GalleryService {

    private final GalleryRepository repo;

    @Cacheable("gallery-featured")
    public List<GalleryDtos.GalleryResponse> featured() {
        return repo.findByFeaturedTrueAndActiveTrueOrderBySortOrderAscCreatedAtDesc()
                   .stream().map(GalleryDtos.GalleryResponse::from).toList();
    }

    @Cacheable("gallery-categories")
    public List<String> categories() {
        return repo.findDistinctActiveCategories();
    }

    public PageResponse<GalleryDtos.GalleryResponse> listPublic(
            String category, GalleryItem.MediaType mediaType, Pageable pageable) {
        return PageResponse.from(repo.findPublic(category, mediaType, pageable)
                .map(GalleryDtos.GalleryResponse::from));
    }

    public PageResponse<GalleryDtos.GalleryResponse> listAdmin(Pageable pageable) {
        return PageResponse.from(repo.findAll(pageable).map(GalleryDtos.GalleryResponse::from));
    }

    @Transactional
    @CacheEvict(value = {"gallery-featured","gallery-categories"}, allEntries = true)
    public GalleryDtos.GalleryResponse create(GalleryDtos.CreateRequest req) {
        GalleryItem item = GalleryItem.builder()
                .mediaType(req.mediaType())
                .url(req.url())
                .thumbnailUrl(req.thumbnailUrl())
                .title(req.title())
                .description(req.description())
                .category(req.category())
                .featured(req.featured())
                .sortOrder(req.sortOrder())
                .active(true)
                .build();
        return GalleryDtos.GalleryResponse.from(repo.save(item));
    }

    @Transactional
    @CacheEvict(value = {"gallery-featured","gallery-categories"}, allEntries = true)
    public GalleryDtos.GalleryResponse update(UUID id, GalleryDtos.UpdateRequest req) {
        GalleryItem item = find(id);
        if (req.url()          != null) item.setUrl(req.url());
        if (req.thumbnailUrl() != null) item.setThumbnailUrl(req.thumbnailUrl());
        if (req.title()        != null) item.setTitle(req.title());
        if (req.description()  != null) item.setDescription(req.description());
        if (req.category()     != null) item.setCategory(req.category());
        if (req.featured()     != null) item.setFeatured(req.featured());
        if (req.sortOrder()    != null) item.setSortOrder(req.sortOrder());
        if (req.active()       != null) item.setActive(req.active());
        return GalleryDtos.GalleryResponse.from(repo.save(item));
    }

    @Transactional
    @CacheEvict(value = {"gallery-featured","gallery-categories"}, allEntries = true)
    public void delete(UUID id) {
        if (!repo.existsById(id))
            throw new ApiException(HttpStatus.NOT_FOUND, "Gallery item not found");
        repo.deleteById(id);
    }

    private GalleryItem find(UUID id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Gallery item not found"));
    }
}
