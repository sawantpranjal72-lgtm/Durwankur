package com.durwankur.trainingcenter.file;

import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "pdf", "mp4", "webm", "mov", "m4v");
    private static final long DEFAULT_MAX_BYTES = 10L * 1024L * 1024L;
    private final Path uploadRoot;
    private final AppProperties properties;

    public FileStorageService(AppProperties properties) {
        this.properties = properties;
        this.uploadRoot = Path.of(properties.storage().uploadDir()).toAbsolutePath().normalize();
    }

    public String upload(MultipartFile file, String folder) {
        if (file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File is empty");
        }
        if (file.getSize() > maxUploadBytes()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File is larger than the allowed upload size");
        }
        String original = StringUtils.cleanPath(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename());
        String extension = extension(original);
        if (!ALLOWED_EXTENSIONS.contains(extension.toLowerCase(Locale.ROOT))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file type");
        }
        if (!isAllowedContentType(file.getContentType())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file content type");
        }
        try {
            Path targetDir = uploadRoot.resolve(folder).normalize();
            if (!targetDir.startsWith(uploadRoot)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid upload folder");
            }
            Files.createDirectories(targetDir);
            String filename = UUID.randomUUID() + "." + extension;
            Files.copy(file.getInputStream(), targetDir.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
            return "/api/files/" + folder + "/" + filename;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "File upload failed");
        }
    }

    private String extension(String filename) {
        int index = filename.lastIndexOf('.');
        if (index < 0 || index == filename.length() - 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File extension required");
        }
        return filename.substring(index + 1);
    }

    private long maxUploadBytes() {
        if (properties.upload() == null || properties.upload().maxSizeMb() < 1) {
            return DEFAULT_MAX_BYTES;
        }
        return properties.upload().maxSizeMb() * 1024L * 1024L;
    }

    private boolean isAllowedContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return false;
        }
        if (properties.upload() == null || properties.upload().allowedTypes() == null || properties.upload().allowedTypes().isEmpty()) {
            return Set.of("image/jpeg", "image/png", "image/webp", "application/pdf", "video/mp4", "video/webm", "video/quicktime", "video/x-m4v").contains(contentType);
        }
        return properties.upload().allowedTypes().contains(contentType);
    }
}
