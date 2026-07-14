package com.durwankur.trainingcenter.visitor;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface VisitorRepository extends JpaRepository<VisitorEvent, UUID> {

    long countByCreatedAtAfter(Instant since);

    boolean existsByIpHash(String ipHash);

    @Query("SELECT COUNT(DISTINCT v.sessionId) FROM VisitorEvent v WHERE v.createdAt > :since")
    long countUniqueSessions(@Param("since") Instant since);

    @Query("SELECT v.page, COUNT(v) AS c FROM VisitorEvent v WHERE v.createdAt > :since GROUP BY v.page ORDER BY c DESC")
    List<Object[]> topPages(@Param("since") Instant since, Pageable pageable);

    @Query("SELECT v.deviceType, COUNT(v) FROM VisitorEvent v WHERE v.createdAt > :since GROUP BY v.deviceType")
    List<Object[]> byDevice(@Param("since") Instant since);

    @Query("SELECT v.browser, COUNT(v) FROM VisitorEvent v WHERE v.createdAt > :since GROUP BY v.browser ORDER BY COUNT(v) DESC")
    List<Object[]> byBrowser(@Param("since") Instant since);

    @Query("SELECT v.os, COUNT(v) FROM VisitorEvent v WHERE v.createdAt > :since GROUP BY v.os ORDER BY COUNT(v) DESC")
    List<Object[]> byOs(@Param("since") Instant since);

    @Query("SELECT CAST(v.createdAt AS date), COUNT(v) FROM VisitorEvent v WHERE v.createdAt > :since GROUP BY CAST(v.createdAt AS date) ORDER BY CAST(v.createdAt AS date) ASC")
    List<Object[]> dailyCounts(@Param("since") Instant since);

    @Query("SELECT v.country, COUNT(v) FROM VisitorEvent v WHERE v.createdAt > :since AND v.country IS NOT NULL GROUP BY v.country ORDER BY COUNT(v) DESC")
    List<Object[]> byCountry(@Param("since") Instant since, Pageable pageable);

    void deleteByCreatedAtBefore(Instant cutoff);
}
