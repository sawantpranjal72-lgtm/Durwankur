package com.durwankur.trainingcenter.user;

import com.durwankur.trainingcenter.auth.AuthService;
import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    private final CurrentUser currentUser;
    private final AuthService authService;

    @GetMapping("/me")
    public ApiResponse<UserDtos.UserProfile> myProfile() {
        return ApiResponse.ok("Profile loaded", userService.myProfile(currentUser.get()));
    }

    @PutMapping("/me")
    public ApiResponse<UserDtos.UserProfile> updateProfile(@Valid @RequestBody UserDtos.UpdateProfileRequest req) {
        return ApiResponse.ok("Profile updated", userService.updateProfile(currentUser.get(), req));
    }

    @PostMapping("/me/change-password")
    public ApiResponse<Void> changePassword(@Valid @RequestBody UserDtos.ChangePasswordRequest req) {
        userService.changePassword(currentUser.get(), req);
        return ApiResponse.ok("Password changed");
    }

    /** Send an OTP to the user's current phone number for verification */
    @PostMapping("/me/phone/send-otp")
    public ApiResponse<Void> sendPhoneVerificationOtp() {
        authService.sendPhoneVerificationOtp(currentUser.get());
        return ApiResponse.ok("OTP sent to your phone");
    }

    /** Verify the OTP and mark phone as verified */
    @PostMapping("/me/phone/verify")
    public ApiResponse<UserDtos.UserProfile> verifyPhone(@RequestParam String otp) {
        return ApiResponse.ok("Phone verified", userService.verifyPhone(currentUser.get(), otp));
    }
}