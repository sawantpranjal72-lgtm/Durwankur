package com.durwankur.trainingcenter.catalog;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping
@RequiredArgsConstructor
public class ProductController {
    private final CatalogService catalogService;
    private final CurrentUser currentUser;

    @GetMapping("/categories")
    ApiResponse<List<CatalogDtos.CategoryResponse>> categories() {
        return ApiResponse.ok("Categories loaded", catalogService.categories());
    }

    @PostMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.CategoryResponse> saveCategory(@Valid @RequestBody CatalogDtos.CategoryRequest request) {
        return ApiResponse.ok("Category saved", catalogService.saveCategory(request, currentUser.get()));
    }

    @GetMapping("/products")
    ApiResponse<PageResponse<CatalogDtos.ProductResponse>> products(
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String keyword,
            Pageable pageable
    ) {
        return ApiResponse.ok("Products loaded", catalogService.searchProducts(categoryId, minPrice, maxPrice, keyword, false, pageable));
    }

    @GetMapping("/products/{id}")
    ApiResponse<CatalogDtos.ProductResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok("Product loaded", catalogService.getProduct(id));
    }

    @GetMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PageResponse<CatalogDtos.ProductResponse>> adminProducts(
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String keyword,
            Pageable pageable
    ) {
        return ApiResponse.ok("Products loaded", catalogService.searchProducts(categoryId, minPrice, maxPrice, keyword, true, pageable));
    }

    @PostMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.ProductResponse> create(@Valid @RequestBody CatalogDtos.ProductRequest request) {
        return ApiResponse.ok("Product created", catalogService.createProduct(request, currentUser.get()));
    }

    @PutMapping("/admin/products/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.ProductResponse> update(@PathVariable UUID id, @Valid @RequestBody CatalogDtos.ProductRequest request) {
        return ApiResponse.ok("Product updated", catalogService.updateProduct(id, request, currentUser.get()));
    }

    @DeleteMapping("/admin/products/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable UUID id) {
        catalogService.deleteProduct(id, currentUser.get());
        return ApiResponse.ok("Product disabled");
    }

    // ─── Product Variant CRUD (Admin) ─────────────────────────────
    @GetMapping("/products/{productId}/variants")
    ApiResponse<List<CatalogDtos.ProductVariantResponse>> listVariants(@PathVariable UUID productId) {
        return ApiResponse.ok("Variants loaded", catalogService.listVariants(productId));
    }

    @PostMapping("/admin/products/{productId}/variants")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.ProductVariantResponse> addVariant(
            @PathVariable UUID productId,
            @Valid @RequestBody CatalogDtos.ProductVariantRequest request) {
        return ApiResponse.ok("Variant added", catalogService.addVariant(productId, request, currentUser.get()));
    }

    @PutMapping("/admin/products/{productId}/variants/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.ProductVariantResponse> updateVariant(
            @PathVariable UUID productId,
            @PathVariable UUID variantId,
            @Valid @RequestBody CatalogDtos.ProductVariantRequest request) {
        return ApiResponse.ok("Variant updated", catalogService.updateVariant(productId, variantId, request, currentUser.get()));
    }

    @DeleteMapping("/admin/products/{productId}/variants/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> deleteVariant(
            @PathVariable UUID productId,
            @PathVariable UUID variantId) {
        catalogService.deleteVariant(productId, variantId, currentUser.get());
        return ApiResponse.ok("Variant deleted");
    }

    @PatchMapping("/admin/products/{productId}/variants/{variantId}/toggle")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CatalogDtos.ProductVariantResponse> toggleVariant(
            @PathVariable UUID productId,
            @PathVariable UUID variantId) {
        return ApiResponse.ok("Variant toggled", catalogService.toggleVariant(productId, variantId, currentUser.get()));
    }
}
