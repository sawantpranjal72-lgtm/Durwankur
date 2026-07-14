package com.durwankur.trainingcenter.catalog;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record CategoryRequest(@NotBlank String name, @NotBlank String slug, String description, boolean active) {}

    public record CategoryResponse(UUID id, String name, String slug, String description, boolean active) {
        public static CategoryResponse from(Category category) {
            return new CategoryResponse(category.getId(), category.getName(), category.getSlug(), category.getDescription(), category.isActive());
        }
    }

    // ── Product Variant DTOs ─────────────────────────────────────
    public record ProductVariantRequest(
            @NotBlank String label,
            String badgeColor,
            @DecimalMin("0.00") BigDecimal price,
            @DecimalMin("0.00") BigDecimal comparePrice,
            @Min(0) int stockQuantity,
            int sortOrder,
            boolean active,
            List<String> images
    ) {}

    public record ProductVariantResponse(
            UUID id,
            String label,
            String badgeColor,
            BigDecimal price,
            BigDecimal comparePrice,
            int stockQuantity,
            int sortOrder,
            boolean active,
            List<String> images
    ) {
        public static ProductVariantResponse from(ProductVariant v) {
            return new ProductVariantResponse(
                    v.getId(), v.getLabel(), v.getBadgeColor(),
                    v.getPrice(), v.getComparePrice(),
                    v.getStockQuantity(), v.getSortOrder(), v.isActive(),
                    parseImages(v.getImagesJson())
            );
        }

        private static List<String> parseImages(String json) {
            if (json == null || json.isBlank()) return List.of();
            try {
                com.fasterxml.jackson.databind.ObjectMapper om = new com.fasterxml.jackson.databind.ObjectMapper();
                return om.readValue(json, new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {});
            } catch (Exception e) { return List.of(); }
        }
    }

    public record ProductRequest(
            @NotBlank String name,
            @NotBlank String slug,
            @NotBlank String description,
            @NotNull UUID categoryId,
            @DecimalMin("0.00") BigDecimal price,
            @DecimalMin("0.00") BigDecimal comparePrice,
            String sku,
            String brand,
            String warrantyLabel,
            @Min(0) int stockQuantity,
            boolean active,
            List<String> imageUrls,
            List<ProductVariantRequest> variants
    ) {}

    public record ProductResponse(
            UUID id,
            String name,
            String slug,
            String description,
            CategoryResponse category,
            BigDecimal price,
            BigDecimal comparePrice,
            String sku,
            String brand,
            String warrantyLabel,
            int stockQuantity,
            boolean active,
            List<String> imageUrls,
            List<ProductVariantResponse> variants
    ) {
        public static ProductResponse from(Product product) {
            return new ProductResponse(
                    product.getId(),
                    product.getName(),
                    product.getSlug(),
                    product.getDescription(),
                    CategoryResponse.from(product.getCategory()),
                    product.getPrice(),
                    product.getComparePrice(),
                    product.getSku(),
                    product.getBrand(),
                    product.getWarrantyLabel(),
                    product.getStockQuantity(),
                    product.isActive(),
                    product.getImages().stream().map(ProductImage::getUrl).toList(),
                    product.getVariants() == null ? List.of()
                            : product.getVariants().stream().map(ProductVariantResponse::from).toList()
            );
        }
    }
}
