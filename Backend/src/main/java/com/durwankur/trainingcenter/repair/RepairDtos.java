package com.durwankur.trainingcenter.repair;

import com.durwankur.trainingcenter.common.enums.RepairStatus;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.util.List;

public final class RepairDtos {
    private RepairDtos() {}

    public record CreateRepairRequest(
            @NotBlank String deviceCategory,
            @NotBlank String deviceModel,
            String imeiNumber,
            String serialNumber,
            String deviceColor,
            @NotBlank String problemDescription,
            List<String> issueTypes,
            String priority,
            String imageUrl,
            List<String> imageUrls
    ) {}

    public record UpdateRepairRequest(
            RepairStatus status,
            String note,
            BigDecimal estimatedCost,
            BigDecimal finalCost,
            String estimatedDelivery,
            String technicianId,
            String internalNotes,
            String priority,
            boolean warrantyApplicable,
            String warrantyPeriod,
            String afterImageUrl
    ) {}

    public record RepairUpdateResponse(
            String id, RepairStatus status, String note,
            String createdBy, String createdAt
    ) {
        public static RepairUpdateResponse from(RepairUpdate u) {
            return new RepairUpdateResponse(
                    u.getId().toString(), u.getStatus(), u.getNote(),
                    u.getCreatedBy() != null ? u.getCreatedBy().getFullName() : "System",
                    u.getCreatedAt().toString()
            );
        }
    }

    public record RepairResponse(
            String id, String requestNumber, String deviceCategory, String deviceModel,
            String imeiNumber, String serialNumber, String deviceColor,
            String problemDescription, List<String> issueTypes,
            String status, String priority,
            String requesterName, String requesterEmail, String requesterPhone,
            String technicianName, BigDecimal estimatedCost, BigDecimal finalCost,
            String estimatedDelivery, String imageUrl, List<String> imageUrls, String afterImageUrl,
            boolean warrantyApplicable, String warrantyPeriod,
            List<RepairUpdateResponse> updates, String createdAt
    ) {
        public static RepairResponse from(RepairRequest r) {
            return new RepairResponse(
                    r.getId().toString(), r.getRequestNumber(),
                    r.getDeviceCategory(), r.getDeviceModel(),
                    r.getImeiNumber(), r.getSerialNumber(), r.getDeviceColor(),
                    r.getProblemDescription(), r.getIssueTypes(),
                    r.getStatus().name(), r.getPriority(),
                    r.getUser() != null ? r.getUser().getFullName() : null,
                    r.getUser() != null ? r.getUser().getEmail() : null,
                    r.getUser() != null ? r.getUser().getPhone() : null,
                    r.getTechnician() != null ? r.getTechnician().getFullName() : null,
                    r.getEstimatedCost(), r.getFinalCost(),
                    r.getEstimatedDelivery(), r.getImageUrl(), r.getImageUrls(), r.getAfterImageUrl(),
                    r.isWarrantyApplicable(), r.getWarrantyPeriod(),
                    r.getUpdates().stream().map(RepairUpdateResponse::from).toList(),
                    r.getCreatedAt().toString()
            );
        }
    }
}