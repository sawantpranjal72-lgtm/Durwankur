package com.durwankur.trainingcenter.catalog;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CatalogService {
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    @Cacheable("categories")
    public List<CatalogDtos.CategoryResponse> categories() {
        return categoryRepository.findAll().stream().map(CatalogDtos.CategoryResponse::from).toList();
    }

    @Transactional
    @CacheEvict(value = "categories", allEntries = true)
    public CatalogDtos.CategoryResponse saveCategory(CatalogDtos.CategoryRequest request, AppUser actor) {
        Category category = categoryRepository.findBySlug(request.slug())
                .orElse(Category.builder().slug(request.slug()).build());
        category.setName(request.name());
        category.setDescription(request.description());
        category.setActive(request.active());
        categoryRepository.save(category);
        auditService.log(actor.getEmail(), "UPSERT_CATEGORY", "CATEGORY", category.getId().toString(), request.slug());
        return CatalogDtos.CategoryResponse.from(category);
    }

    @Transactional(readOnly = true)
    public PageResponse<CatalogDtos.ProductResponse> searchProducts(UUID categoryId, BigDecimal minPrice, BigDecimal maxPrice, String keyword, boolean includeInactive, Pageable pageable) {
        return PageResponse.from(productRepository
                .findAll(ProductSpecifications.filters(categoryId, minPrice, maxPrice, keyword, includeInactive), pageable)
                .map(CatalogDtos.ProductResponse::from));
    }

    @Transactional(readOnly = true)
    public CatalogDtos.ProductResponse getProduct(UUID id) {
        return CatalogDtos.ProductResponse.from(productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found")));
    }

    @Transactional
    public CatalogDtos.ProductResponse createProduct(CatalogDtos.ProductRequest request, AppUser actor) {
        if (productRepository.existsBySlug(request.slug())) {
            throw new ApiException(HttpStatus.CONFLICT, "Product slug already exists");
        }
        Product product = new Product();
        apply(product, request);
        productRepository.save(product);
        auditService.log(actor.getEmail(), "CREATE_PRODUCT", "PRODUCT", product.getId().toString(), request.slug());
        return CatalogDtos.ProductResponse.from(product);
    }

    @Transactional
    public CatalogDtos.ProductResponse updateProduct(UUID id, CatalogDtos.ProductRequest request, AppUser actor) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        apply(product, request);
        auditService.log(actor.getEmail(), "UPDATE_PRODUCT", "PRODUCT", id.toString(), request.slug());
        return CatalogDtos.ProductResponse.from(product);
    }

    @Transactional
    public void deleteProduct(UUID id, AppUser actor) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        product.setActive(false);
        auditService.log(actor.getEmail(), "DISABLE_PRODUCT", "PRODUCT", id.toString(), null);
    }

    // ─── Variant CRUD ──────────────────────────────────────────────
    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductVariantResponse> listVariants(UUID productId) {
        return variantRepository.findByProductIdOrderBySortOrderAsc(productId)
                .stream().map(CatalogDtos.ProductVariantResponse::from).toList();
    }

    @Transactional
    public CatalogDtos.ProductVariantResponse addVariant(UUID productId, CatalogDtos.ProductVariantRequest request, AppUser actor) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        // Check label uniqueness
        boolean exists = variantRepository.findByProductIdOrderBySortOrderAsc(productId)
                .stream().anyMatch(v -> v.getLabel().equalsIgnoreCase(request.label()));
        if (exists) throw new ApiException(HttpStatus.CONFLICT, "Variant label already exists for this product");

        ProductVariant variant = buildVariant(product, request,
                variantRepository.findByProductIdOrderBySortOrderAsc(productId).size() + 1);
        variantRepository.save(variant);
        auditService.log(actor.getEmail(), "ADD_VARIANT", "PRODUCT_VARIANT", variant.getId().toString(), product.getSlug() + "/" + request.label());
        return CatalogDtos.ProductVariantResponse.from(variant);
    }

    @Transactional
    public CatalogDtos.ProductVariantResponse updateVariant(UUID productId, UUID variantId, CatalogDtos.ProductVariantRequest request, AppUser actor) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Variant not found"));
        if (!variant.getProduct().getId().equals(productId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Variant does not belong to this product");

        applyVariantFields(variant, request);
        auditService.log(actor.getEmail(), "UPDATE_VARIANT", "PRODUCT_VARIANT", variantId.toString(), product.getSlug() + "/" + request.label());
        return CatalogDtos.ProductVariantResponse.from(variant);
    }

    @Transactional
    public void deleteVariant(UUID productId, UUID variantId, AppUser actor) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Variant not found"));
        if (!variant.getProduct().getId().equals(productId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Variant does not belong to this product");
        variantRepository.delete(variant);
        auditService.log(actor.getEmail(), "DELETE_VARIANT", "PRODUCT_VARIANT", variantId.toString(), variant.getLabel());
    }

    @Transactional
    public CatalogDtos.ProductVariantResponse toggleVariant(UUID productId, UUID variantId, AppUser actor) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Variant not found"));
        if (!variant.getProduct().getId().equals(productId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Variant does not belong to this product");
        variant.setActive(!variant.isActive());
        auditService.log(actor.getEmail(), "TOGGLE_VARIANT", "PRODUCT_VARIANT", variantId.toString(),
                variant.getLabel() + " -> " + (variant.isActive() ? "ACTIVE" : "INACTIVE"));
        return CatalogDtos.ProductVariantResponse.from(variant);
    }

    private ProductVariant buildVariant(Product product, CatalogDtos.ProductVariantRequest request, int defaultOrder) {
        ProductVariant v = new ProductVariant();
        v.setProduct(product);
        applyVariantFields(v, request);
        if (v.getSortOrder() == 0) v.setSortOrder(defaultOrder);
        return v;
    }

    private void applyVariantFields(ProductVariant v, CatalogDtos.ProductVariantRequest request) {
        v.setLabel(request.label());
        v.setBadgeColor(request.badgeColor());
        v.setPrice(request.price() != null ? request.price() : v.getProduct().getPrice());
        v.setComparePrice(request.comparePrice());
        v.setStockQuantity(request.stockQuantity());
        v.setSortOrder(request.sortOrder());
        v.setActive(request.active());
        try {
            com.fasterxml.jackson.databind.ObjectMapper om = new com.fasterxml.jackson.databind.ObjectMapper();
            v.setImagesJson(om.writeValueAsString(request.images() == null ? List.of() : request.images()));
        } catch (Exception ignored) {}
    }

    private void apply(Product product, CatalogDtos.ProductRequest request) {
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
        product.setName(request.name());
        product.setSlug(request.slug());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setPrice(request.price());
        if (request.comparePrice() != null && request.comparePrice().compareTo(request.price()) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Compare price cannot be lower than sale price");
        }
        product.setComparePrice(request.comparePrice());
        product.setSku(request.sku());
        product.setBrand(request.brand());
        product.setWarrantyLabel(request.warrantyLabel());
        product.setStockQuantity(request.stockQuantity());
        product.setActive(request.active());
        product.getImages().clear();
        List<String> imageUrls = request.imageUrls() == null ? new ArrayList<>() : request.imageUrls();
        for (int i = 0; i < imageUrls.size(); i++) {
            product.getImages().add(ProductImage.builder()
                    .product(product)
                    .url(imageUrls.get(i))
                    .primaryImage(i == 0)
                    .build());
        }
        // ── Variants ─────────────────────────────────────────────
        if (request.variants() != null) {
            variantRepository.deleteByProductId(product.getId() != null ? product.getId() : java.util.UUID.randomUUID());
            product.getVariants().clear();
            for (int i = 0; i < request.variants().size(); i++) {
                CatalogDtos.ProductVariantRequest vr = request.variants().get(i);
                ProductVariant variant = new ProductVariant();
                variant.setProduct(product);
                variant.setLabel(vr.label());
                variant.setBadgeColor(vr.badgeColor());
                variant.setPrice(vr.price() != null ? vr.price() : product.getPrice());
                variant.setComparePrice(vr.comparePrice());
                variant.setStockQuantity(vr.stockQuantity());
                variant.setSortOrder(vr.sortOrder() > 0 ? vr.sortOrder() : i + 1);
                variant.setActive(vr.active());
                // Serialize images list to JSON
                try {
                    com.fasterxml.jackson.databind.ObjectMapper om = new com.fasterxml.jackson.databind.ObjectMapper();
                    variant.setImagesJson(om.writeValueAsString(vr.images() == null ? List.of() : vr.images()));
                } catch (Exception ignored) {}
                product.getVariants().add(variant);
            }
        }
    }
}
