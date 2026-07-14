package com.durwankur.trainingcenter.repair;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.PageResponse;
import com.durwankur.trainingcenter.common.enums.NotificationType;
import com.durwankur.trainingcenter.common.enums.RepairStatus;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.NotificationService;
import com.durwankur.trainingcenter.user.AppUser;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RepairService {
    private final RepairRequestRepository repo;
    private final UserRepository userRepo;
    private final NotificationService notifications;
    private final AuditService audit;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);

    @Transactional
    public RepairDtos.RepairResponse create(AppUser user, RepairDtos.CreateRepairRequest req) {
        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Please verify your email address before submitting a repair request. Check your inbox for a verification link.");
        }
        String num = "REP-" + FMT.format(Instant.now()) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        RepairRequest r = RepairRequest.builder()
                .requestNumber(num).user(user)
                .deviceCategory(req.deviceCategory()).deviceModel(req.deviceModel())
                .imeiNumber(req.imeiNumber()).serialNumber(req.serialNumber()).deviceColor(req.deviceColor())
                .problemDescription(req.problemDescription())
                .issueTypes(req.issueTypes() != null ? req.issueTypes() : java.util.List.of())
                .priority(req.priority() != null ? req.priority() : "NORMAL")
                .imageUrl(req.imageUrl())
                .imageUrls(req.imageUrls() != null ? new java.util.ArrayList<>(req.imageUrls()) : new java.util.ArrayList<>())
                .status(RepairStatus.REQUESTED).build();
        r.getUpdates().add(RepairUpdate.builder().repairRequest(r).createdBy(user)
                .status(RepairStatus.REQUESTED).note("Repair request submitted successfully").build());
        repo.save(r);
        notifications.notify(user, NotificationType.REPAIR_UPDATE, "Repair Request Received",
                "Your repair request " + num + " has been submitted. We'll diagnose and get back to you soon.", true);
        audit.log(user.getEmail(), "CREATE_REPAIR", "REPAIR", r.getId().toString(), num);
        return RepairDtos.RepairResponse.from(r);
    }

    @Transactional(readOnly = true)
    public PageResponse<RepairDtos.RepairResponse> mine(AppUser user, RepairStatus status, Pageable pageable) {
        if (status != null)
            return PageResponse.from(repo.search(null, status, pageable)
                    .map(RepairDtos.RepairResponse::from));
        return PageResponse.from(repo.findByUserOrderByCreatedAtDesc(user, pageable)
                .map(RepairDtos.RepairResponse::from));
    }

    @Transactional(readOnly = true)
    public RepairDtos.RepairResponse detail(UUID id, AppUser user) {
        RepairRequest r = findOrThrow(id);
        if (!r.getUser().getId().equals(user.getId()) && !user.getRole().isStaffOrAbove())
            throw new ApiException("Access denied", HttpStatus.FORBIDDEN);
        return RepairDtos.RepairResponse.from(r);
    }

    @Transactional(readOnly = true)
    public PageResponse<RepairDtos.RepairResponse> all(String kw, RepairStatus status, Pageable pageable) {
        return PageResponse.from(repo.search(kw, status, pageable).map(RepairDtos.RepairResponse::from));
    }

    @Transactional
    public RepairDtos.RepairResponse update(UUID id, RepairDtos.UpdateRepairRequest req, AppUser staff) {
        RepairRequest r = findOrThrow(id);
        RepairStatus oldStatus = r.getStatus();
        if (req.status() != null) r.setStatus(req.status());
        if (req.estimatedCost() != null) r.setEstimatedCost(req.estimatedCost());
        if (req.finalCost() != null) r.setFinalCost(req.finalCost());
        if (req.estimatedDelivery() != null) r.setEstimatedDelivery(req.estimatedDelivery());
        if (req.priority() != null) r.setPriority(req.priority());
        if (req.internalNotes() != null) r.setInternalNotes(req.internalNotes());
        if (req.afterImageUrl() != null) r.setAfterImageUrl(req.afterImageUrl());
        r.setWarrantyApplicable(req.warrantyApplicable());
        if (req.warrantyPeriod() != null) r.setWarrantyPeriod(req.warrantyPeriod());
        if (req.technicianId() != null) {
            userRepo.findById(UUID.fromString(req.technicianId())).ifPresent(r::setTechnician);
        }
        if (req.status() == RepairStatus.COMPLETED) r.setCompletedAt(Instant.now());
        String note = req.note() != null ? req.note() : "Status updated to " + (req.status() != null ? req.status() : r.getStatus());
        r.getUpdates().add(RepairUpdate.builder().repairRequest(r).createdBy(staff)
                .status(r.getStatus()).note(note).build());
        repo.save(r);
        notifications.notify(r.getUser(), NotificationType.REPAIR_UPDATE,
                "Repair Update: " + r.getRequestNumber(), note, true);
        audit.log(staff.getEmail(), "UPDATE_REPAIR", "REPAIR", id.toString(), r.getStatus().name());
        return RepairDtos.RepairResponse.from(r);
    }

    private RepairRequest findOrThrow(UUID id) {
        return repo.findById(id).orElseThrow(() -> new ApiException("Repair not found", HttpStatus.NOT_FOUND));
    }
}