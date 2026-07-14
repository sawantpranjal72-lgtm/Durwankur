package com.durwankur.trainingcenter.settings;

import com.durwankur.trainingcenter.common.enums.ModuleKey;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;
import java.util.UUID;

public final class SettingsDtos {
    private SettingsDtos() {}

    public record SettingRequest(@NotBlank String key, @NotBlank String value, boolean publicSetting) {}

    public record ToggleRequest(@NotNull ModuleKey moduleKey, boolean enabled) {}

    public record SettingResponse(UUID id, String key, String value, boolean publicSetting) {
        public static SettingResponse from(SystemSetting setting) {
            return new SettingResponse(setting.getId(), setting.getSettingKey(), setting.getSettingValue(), setting.isPublicSetting());
        }
    }

    public record PublicSettings(Map<String, String> settings, Map<ModuleKey, Boolean> features) {}
}
