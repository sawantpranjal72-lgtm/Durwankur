package com.durwankur.trainingcenter.settings;

import com.durwankur.trainingcenter.common.enums.ModuleKey;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface FeatureToggleRepository extends JpaRepository<FeatureToggle, UUID> {
    Optional<FeatureToggle> findByModuleKey(ModuleKey moduleKey);
}
