package com.durwankur.trainingcenter.user;

import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import jakarta.validation.constraints.*;

import java.time.Instant;

public final class UserDtos {
    private UserDtos() {}

    public record UserSummary(
        String id, String fullName, String email, String phone, String avatarUrl,
        Role role, UserStatus status, boolean emailVerified, boolean twoFactorEnabled,
        String lastLoginAt, String lastLoginIp, Instant createdAt
    ) {
        public static UserSummary from(AppUser u) {
            return new UserSummary(
                u.getId().toString(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl(),
                u.getRole(), u.getStatus(), u.isEmailVerified(), u.isTwoFactorEnabled(),
                u.getLastLoginAt() != null ? u.getLastLoginAt().toString() : null,
                u.getLastLoginIp(), u.getCreatedAt()
            );
        }
    }

    public record UserProfile(
        String id, String fullName, String email, String phone, String avatarUrl,
        String address, String city, String state, String pincode,
        Role role, UserStatus status, boolean emailVerified, boolean phoneVerified,
        boolean twoFactorEnabled, Instant createdAt
    ) {
        public static UserProfile from(AppUser u) {
            return new UserProfile(
                u.getId().toString(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl(),
                u.getAddress(), u.getCity(), u.getState(), u.getPincode(),
                u.getRole(), u.getStatus(), u.isEmailVerified(), u.isPhoneVerified(),
                u.isTwoFactorEnabled(), u.getCreatedAt()
            );
        }
    }

    public record UpdateProfileRequest(
        @NotBlank String fullName,
        String phone, String address, String city, String state, String pincode
    ) {}

    public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @Size(min = 8) @NotBlank String newPassword
    ) {}

    public record CreateUserRequest(
        @NotBlank String fullName,
        @Email @NotBlank String email,
        @Size(min = 8) String password,
        String phone, Role role
    ) {}

    public record AdminUpdateUserRequest(
        String fullName, String phone, Role role, UserStatus status, String adminNotes
    ) {}

    public record AdminUserDetail(
        String id, String fullName, String email, String phone, String avatarUrl,
        String address, String city, String state, String pincode,
        Role role, UserStatus status, boolean emailVerified, String adminNotes,
        String lastLoginAt, String lastLoginIp, int failedLoginAttempts,
        Instant createdAt
    ) {
        public static AdminUserDetail from(AppUser u) {
            return new AdminUserDetail(
                u.getId().toString(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl(),
                u.getAddress(), u.getCity(), u.getState(), u.getPincode(),
                u.getRole(), u.getStatus(), u.isEmailVerified(), u.getAdminNotes(),
                u.getLastLoginAt() != null ? u.getLastLoginAt().toString() : null,
                u.getLastLoginIp(), u.getFailedLoginAttempts(), u.getCreatedAt()
            );
        }
    }
}
