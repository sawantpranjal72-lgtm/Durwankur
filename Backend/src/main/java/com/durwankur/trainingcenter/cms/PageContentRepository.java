package com.durwankur.trainingcenter.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface PageContentRepository extends JpaRepository<PageContent, String> {
    Optional<PageContent> findByContentKey(String key);
    List<PageContent> findByPageSlugAndActiveTrue(String pageSlug);
    @Query("SELECT p FROM PageContent p WHERE p.active = true")
    List<PageContent> findAllActive();
}
