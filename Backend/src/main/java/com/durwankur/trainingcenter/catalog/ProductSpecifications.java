package com.durwankur.trainingcenter.catalog;

import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.UUID;

public final class ProductSpecifications {
    private ProductSpecifications() {}

    public static Specification<Product> filters(UUID categoryId, BigDecimal minPrice, BigDecimal maxPrice, String keyword, boolean includeInactive) {
        return (root, query, cb) -> {
            var predicate = cb.conjunction();
            if (!includeInactive) {
                predicate = cb.and(predicate, cb.isTrue(root.get("active")));
            }
            if (categoryId != null) {
                predicate = cb.and(predicate, cb.equal(root.get("category").get("id"), categoryId));
            }
            if (minPrice != null) {
                predicate = cb.and(predicate, cb.greaterThanOrEqualTo(root.<BigDecimal>get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicate = cb.and(predicate, cb.lessThanOrEqualTo(root.<BigDecimal>get("price"), maxPrice));
            }
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.toLowerCase() + "%";
                predicate = cb.and(predicate, cb.or(
                        cb.like(cb.lower(root.<String>get("name")), like),
                        cb.like(cb.lower(root.<String>get("description")), like)
                ));
            }
            return predicate;
        };
    }
}
