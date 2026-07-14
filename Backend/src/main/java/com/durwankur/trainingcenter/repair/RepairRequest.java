package com.durwankur.trainingcenter.repair;

import com.durwankur.trainingcenter.common.BaseEntity;
import com.durwankur.trainingcenter.common.enums.RepairStatus;
import com.durwankur.trainingcenter.user.AppUser;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
@Entity @Table(name = "repair_requests", indexes = {
        @Index(name = "idx_repair_number", columnList = "requestNumber"),
        @Index(name = "idx_repair_status", columnList = "status"),
        @Index(name = "idx_repair_user", columnList = "user_id")
})
public class RepairRequest extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String requestNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private AppUser user;

    // Device info
    @Column(nullable = false)
    private String deviceCategory;

    @Column(nullable = false)
    private String deviceModel;

    private String imeiNumber;
    private String serialNumber;
    private String deviceColor;

    // Problem
    @Column(nullable = false, columnDefinition = "TEXT")
    private String problemDescription;

    @ElementCollection
    @CollectionTable(name = "repair_issue_types", joinColumns = @JoinColumn(name = "repair_id"))
    @Column(name = "issue_type")
    @Builder.Default
    private List<String> issueTypes = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RepairStatus status;

    private String priority = "NORMAL"; // LOW, NORMAL, HIGH, URGENT

    // Assignment
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "technician_id")
    private AppUser technician;

    // Financials
    @Column(precision = 12, scale = 2)
    private BigDecimal estimatedCost;

    @Column(precision = 12, scale = 2)
    private BigDecimal finalCost;

    private String estimatedDelivery;
    private Instant completedAt;

    // Media
    private String imageUrl; // kept for backward-compatibility with older records/clients
    private String beforeImageUrl;
    private String afterImageUrl;

    /** Multiple photos the customer uploads when filing the request (front/back/side/etc.) */
    @ElementCollection
    @CollectionTable(name = "repair_request_images", joinColumns = @JoinColumn(name = "repair_id"))
    @Column(name = "image_url", columnDefinition = "TEXT")
    @OrderColumn(name = "sort_order")
    @Builder.Default
    private List<String> imageUrls = new ArrayList<>();

    // Warranty
    private boolean warrantyApplicable = false;
    private String warrantyPeriod;

    @Column(columnDefinition = "TEXT")
    private String internalNotes;

    @Builder.Default
    @OneToMany(mappedBy = "repairRequest", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RepairUpdate> updates = new ArrayList<>();
}