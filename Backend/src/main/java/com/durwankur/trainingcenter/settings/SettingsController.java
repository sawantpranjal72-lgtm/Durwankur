package com.durwankur.trainingcenter.settings;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/settings")
@RequiredArgsConstructor
public class SettingsController {
    private final SettingsService settingsService;
    private final CurrentUser currentUser;

    @GetMapping("/public")
    ApiResponse<SettingsDtos.PublicSettings> publicSettings() {
        return ApiResponse.ok("Settings loaded", settingsService.publicSettings());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<SettingsDtos.SettingResponse>> all() {
        return ApiResponse.ok("Settings loaded", settingsService.allSettings());
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<SettingsDtos.SettingResponse> save(@Valid @RequestBody SettingsDtos.SettingRequest request) {
        return ApiResponse.ok("Setting saved", settingsService.saveSetting(request, currentUser.get()));
    }

    @PostMapping("/admin/features")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> toggle(@Valid @RequestBody SettingsDtos.ToggleRequest request) {
        settingsService.saveToggle(request, currentUser.get());
        return ApiResponse.ok("Feature toggle saved");
    }
}
