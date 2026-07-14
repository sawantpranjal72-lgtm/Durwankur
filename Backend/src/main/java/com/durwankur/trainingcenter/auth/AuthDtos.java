package com.durwankur.trainingcenter.auth;

import com.durwankur.trainingcenter.user.UserDtos;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    /** channel: "email" | "phone" | null (null/omitted = send both, kept for backward compatibility) */
    public record RegisterOtpRequest(
            @Email @NotBlank String email,
            @NotBlank String phone,
            String channel
    ) {}

    public record RegisterRequest(
            @NotBlank String fullName,
            @Email @NotBlank String email,
            @Size(min = 8, message = "Password must be at least 8 characters") String password,
            @NotBlank String phone,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Email OTP must be 6 digits") String emailOtp,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Mobile OTP must be 6 digits") String phoneOtp
    ) {}

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}

    public record AuthResponse(String token, UserDtos.UserProfile user) {}

    public record OtpRequest(@Email @NotBlank String email) {}

    public record OtpVerifyRequest(@Email @NotBlank String email, @NotBlank String code) {}

    public record ForgotPasswordRequest(@Email @NotBlank String email) {}

    public record ResetPasswordRequest(@NotBlank String token, @Size(min = 8) String newPassword) {}
}