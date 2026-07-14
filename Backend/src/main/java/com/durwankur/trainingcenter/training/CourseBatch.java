package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.BaseEntity;
import com.durwankur.trainingcenter.common.enums.CourseBatchStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "course_batches", indexes = {
        @Index(name = "idx_course_batch_course", columnList = "course_id"),
        @Index(name = "idx_course_batch_status", columnList = "status"),
        @Index(name = "idx_course_batch_start", columnList = "startDate")
}, uniqueConstraints = {
        @UniqueConstraint(name = "uk_course_batch_code", columnNames = {"course_id", "batchCode"})
})
public class CourseBatch extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false)
    private String batchCode;

    private String title;
    private String trainerName;
    private String location;
    private String scheduleLabel;

    private LocalDate startDate;
    private LocalDate endDate;

    @Column(nullable = false)
    private int seatCapacity;

    @Column(nullable = false)
    private int seatsBooked;

    /** How many of seatsBooked came from offline / walk-in enrollments */
    @Column(nullable = false, columnDefinition = "integer default 0")
    private int offlineSeatsBooked;

    @Column(precision = 12, scale = 2)
    private BigDecimal bookingAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CourseBatchStatus status;

    @Column(columnDefinition = "TEXT")
    private String notes;
}
