package com.durwankur.trainingcenter.training;

import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
@Entity
@Table(name = "course_modules")
public class CourseModule extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    /** Bullet-point description items stored as JSON array */
    @Column(columnDefinition = "TEXT")
    private String descriptionPointsJson;

    @Column(nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private int durationHours = 0;

    private String iconName;
}
