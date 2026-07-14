package com.durwankur.trainingcenter.cart;

import com.durwankur.trainingcenter.catalog.Product;
import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "cart_items")
public class CartItem extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cart_id")
    private Cart cart;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    /** Null = base product price; set = variant-specific price */
    @Column(name = "variant_id")
    private java.util.UUID variantId;

    /** Snapshot of variant label for display (e.g. "Original", "Good") */
    @Column(name = "variant_label")
    private String variantLabel;

    /** Snapshot of unit price at time of add (variant or base price). Nullable for legacy rows. */
    @Column(name = "unit_price", precision = 12, scale = 2)
    private java.math.BigDecimal unitPrice;

    @Column(nullable = false)
    private int quantity;
}
