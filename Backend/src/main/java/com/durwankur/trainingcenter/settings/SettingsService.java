package com.durwankur.trainingcenter.settings;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.enums.ModuleKey;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SettingsService {
    private final SystemSettingRepository settingRepository;
    private final FeatureToggleRepository featureToggleRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public SettingsDtos.PublicSettings publicSettings() {
        Map<String, String> settings = settingRepository.findByPublicSettingTrue().stream()
                .collect(Collectors.toMap(SystemSetting::getSettingKey, SystemSetting::getSettingValue));
        Map<ModuleKey, Boolean> features = featureToggleRepository.findAll().stream()
                .collect(Collectors.toMap(FeatureToggle::getModuleKey, FeatureToggle::isEnabled));
        return new SettingsDtos.PublicSettings(settings, features);
    }

    @Transactional(readOnly = true)
    public List<SettingsDtos.SettingResponse> allSettings() {
        return settingRepository.findAll().stream().map(SettingsDtos.SettingResponse::from).toList();
    }

    @Transactional
    public SettingsDtos.SettingResponse saveSetting(SettingsDtos.SettingRequest request, AppUser actor) {
        SystemSetting setting = settingRepository.findBySettingKey(request.key())
                .orElse(SystemSetting.builder().settingKey(request.key()).build());
        setting.setSettingValue(request.value());
        setting.setPublicSetting(request.publicSetting());
        settingRepository.save(setting);
        auditService.log(actor.getEmail(), "UPSERT_SETTING", "SETTING", setting.getId().toString(), request.key());
        return SettingsDtos.SettingResponse.from(setting);
    }

    @Transactional
    public void saveToggle(SettingsDtos.ToggleRequest request, AppUser actor) {
        FeatureToggle toggle = featureToggleRepository.findByModuleKey(request.moduleKey())
                .orElse(FeatureToggle.builder().moduleKey(request.moduleKey()).build());
        toggle.setEnabled(request.enabled());
        featureToggleRepository.save(toggle);
        auditService.log(actor.getEmail(), "UPSERT_FEATURE_TOGGLE", "FEATURE", toggle.getId().toString(), request.moduleKey().name());
    }
}
