package com.durwankur.trainingcenter.auth;

import com.durwankur.trainingcenter.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/register")
    ApiResponse<AuthDtos.AuthResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ApiResponse.ok("Registered successfully", authService.register(request));
    }

    @PostMapping("/register/otp/request")
    ApiResponse<Void> requestRegistrationOtp(@Valid @RequestBody AuthDtos.RegisterOtpRequest request) {
        authService.requestRegistrationOtp(request);
        return ApiResponse.ok("Verification OTP sent");
    }

    @PostMapping("/login")
    ApiResponse<AuthDtos.AuthResponse> login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return ApiResponse.ok("Logged in successfully", authService.login(request));
    }

    @PostMapping("/otp/request")
    ApiResponse<Void> requestLoginOtp(@Valid @RequestBody AuthDtos.OtpRequest request) {
        authService.requestOtp(request, OtpPurpose.LOGIN);
        return ApiResponse.ok("OTP sent");
    }

    @PostMapping("/otp/verify")
    ApiResponse<AuthDtos.AuthResponse> verifyLoginOtp(@Valid @RequestBody AuthDtos.OtpVerifyRequest request) {
        return ApiResponse.ok("OTP verified", authService.verifyOtpLogin(request));
    }

    @PostMapping("/forgot-password")
    ApiResponse<Void> forgotPassword(@Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return ApiResponse.ok("Password reset email sent if the account exists");
    }

    @PostMapping("/resend-verification")
    ApiResponse<Void> resendVerification(@Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        authService.resendVerificationEmail(request.email());
        return ApiResponse.ok("Verification email sent if the account exists");
    }

    @PostMapping("/reset-password")
    ApiResponse<Void> resetPassword(@Valid @RequestBody AuthDtos.ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ApiResponse.ok("Password reset successfully");
    }
}