package com.durwankur.trainingcenter.file;

import com.durwankur.trainingcenter.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/uploads")
@RequiredArgsConstructor
public class FileController {
    private final FileStorageService fileStorageService;

    @PostMapping("/product")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    ApiResponse<Map<String, String>> product(@RequestParam MultipartFile file) {
        return ApiResponse.ok("File uploaded", Map.of("url", fileStorageService.upload(file, "products")));
    }

    @PostMapping("/course")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    ApiResponse<Map<String, String>> course(@RequestParam MultipartFile file) {
        return ApiResponse.ok("File uploaded", Map.of("url", fileStorageService.upload(file, "courses")));
    }

    @PostMapping("/media")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','STAFF')")
    ApiResponse<Map<String, String>> media(@RequestParam MultipartFile file) {
        return ApiResponse.ok("File uploaded", Map.of("url", fileStorageService.upload(file, "media")));
    }

    @PostMapping("/repair")
    ApiResponse<Map<String, String>> repair(@RequestParam MultipartFile file) {
        return ApiResponse.ok("File uploaded", Map.of("url", fileStorageService.upload(file, "repairs")));
    }

    @PostMapping("/profile")
    ApiResponse<Map<String, String>> profile(@RequestParam MultipartFile file) {
        return ApiResponse.ok("File uploaded", Map.of("url", fileStorageService.upload(file, "profiles")));
    }
}
