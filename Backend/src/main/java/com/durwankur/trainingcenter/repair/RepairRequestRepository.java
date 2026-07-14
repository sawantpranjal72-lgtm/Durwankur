package com.durwankur.trainingcenter.repair;

import com.durwankur.trainingcenter.common.enums.RepairStatus;
import com.durwankur.trainingcenter.user.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface RepairRequestRepository extends JpaRepository<RepairRequest, UUID> {

    Page<RepairRequest> findByUserOrderByCreatedAtDesc(AppUser user, Pageable pageable);

    @Query("""
        SELECT r FROM RepairRequest r
        WHERE (:kw IS NULL
            OR LOWER(CAST(r.requestNumber AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%'))
            OR LOWER(CAST(r.deviceModel AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%'))
            OR LOWER(CAST(r.deviceCategory AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%')))
        AND (:status IS NULL OR r.status = :status)
        ORDER BY r.createdAt DESC
        """)
    Page<RepairRequest> search(@Param("kw") String kw, @Param("status") RepairStatus status, Pageable pageable);

    long countByStatusIn(List<RepairStatus> statuses);

    @Query("SELECT r.status, COUNT(r) FROM RepairRequest r GROUP BY r.status")
    List<Object[]> countByStatusGrouped();
}
