package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.BaseEntity;
import com.durwankur.trainingcenter.common.enums.CourseStatus;
import jakarta.persistence.Column;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

// NOTE: CourseModule is a separate entity managed via CourseModuleRepository

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "courses")
public class Course extends BaseEntity {
    @Column(nullable = false)
    private String title;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(precision = 12, scale = 2)
    private BigDecimal bookingAmount;

    private String durationLabel;

    private String certification;
    private String trainerName;
    private String imageUrl;
    private String location;
    private String batchCode;

    @Column(columnDefinition = "TEXT")
    private String outcomesJson;

    @Column(columnDefinition = "TEXT")
    private String syllabusJson;

    @Column(nullable = false)
    private int seatCapacity;

    @Column(nullable = false)
    private int seatsBooked;

    private LocalDate startDate;
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CourseStatus status;

    @Builder.Default
    @OrderBy("startDate ASC, createdAt ASC")
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private Set<CourseBatch> batches = new LinkedHashSet<>();

    @Builder.Default
    @OrderBy("sortOrder ASC")
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private Set<CourseModule> modules = new LinkedHashSet<>();
}