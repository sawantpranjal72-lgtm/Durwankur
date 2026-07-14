package com.durwankur.trainingcenter.catalog;

import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * A product variant (e.g. Original, Good, Cheap / Budget, Standard, Premium).
 * Each variant carries its own price, stock, and images.
 */
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
@Entity
@Table(name = "product_variants",
       uniqueConstraints = @UniqueConstraint(name = "uk_product_variant_label",
               columnNames = {"product_id", "label"}))
public class ProductVariant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    /** Human-readable label shown to users: Original, Good, Cheap, etc. */
    @Column(nullable = false, length = 80)
    private String label;

    /** Optional badge colour hint for frontend (green, amber, red …) */
    private String badgeColor;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(precision = 12, scale = 2)
    private BigDecimal comparePrice;

    @Column(nullable = false)
    private int stockQuantity;

    @Column(nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active = true;

    /** Images specific to this variant (JSON list of URLs stored as TEXT) */
    @Column(columnDefinition = "TEXT")
    private String imagesJson;
}
