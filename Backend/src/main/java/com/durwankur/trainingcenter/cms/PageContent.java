package com.durwankur.trainingcenter.cms;

import com.durwankur.trainingcenter.common.BaseEntity;
import jakarta.persistence.*;
import jakarta.persistence.Index;
import lombok.*;

@Entity
@Table(name = "page_contents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PageContent extends BaseEntity {

    @Column(nullable = false, unique = true, length = 100)
    private String contentKey;

    @Column(columnDefinition = "TEXT")
    private String contentValue;

    @Column(length = 50)
    private String pageSlug;

    @Column(length = 50)
    private String contentType;

    private boolean active = true;
}
