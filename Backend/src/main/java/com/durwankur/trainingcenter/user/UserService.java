package com.durwankur.trainingcenter.user;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.durwankur.trainingcenter.common.PageResponse;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository repo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;
    private final com.durwankur.trainingcenter.auth.AuthService authService;

    @Transactional(readOnly = true)
    public PageResponse<UserDtos.UserSummary> search(String kw, Role role, UserStatus status, Pageable page) {
        return PageResponse.from(repo.search(kw, role, status, page).map(UserDtos.UserSummary::from));
    }

    @Transactional(readOnly = true)
    public UserDtos.AdminUserDetail adminDetail(UUID id) {
        return UserDtos.AdminUserDetail.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public UserDtos.UserProfile myProfile(AppUser user) {
        return UserDtos.UserProfile.from(findOrThrow(user.getId()));
    }

    @Transactional
    public UserDtos.UserProfile updateProfile(AppUser user, UserDtos.UpdateProfileRequest req) {
        AppUser u = findOrThrow(user.getId());
        u.setFullName(req.fullName());
        if (req.phone() != null && !req.phone().isBlank()) {
            if (repo.existsByPhone(req.phone()) && !req.phone().equals(u.getPhone())) {
                throw new ApiException("Phone already in use", HttpStatus.CONFLICT);
            }
            u.setPhone(req.phone());
        }
        u.setAddress(req.address()); u.setCity(req.city()); u.setState(req.state()); u.setPincode(req.pincode());
        audit.log(user.getEmail(), "UPDATE_PROFILE", "USER", user.getId().toString(), null);
        return UserDtos.UserProfile.from(repo.save(u));
    }

    @Transactional
    public void changePassword(AppUser user, UserDtos.ChangePasswordRequest req) {
        AppUser u = findOrThrow(user.getId());
        if (!passwordEncoder.matches(req.currentPassword(), u.getPasswordHash()))
            throw new ApiException("Current password is incorrect", HttpStatus.BAD_REQUEST);
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        repo.save(u);
        audit.log(user.getEmail(), "CHANGE_PASSWORD", "USER", user.getId().toString(), null);
    }

    @Transactional
    public UserDtos.UserProfile verifyPhone(AppUser user, String otp) {
        AppUser u = findOrThrow(user.getId());
        // delegates OTP check to AuthService (which has the OTP repo)
        authService.verifyPhoneOtp(u, otp);
        u.setPhoneVerified(true);
        repo.save(u);
        audit.log(u.getEmail(), "PHONE_VERIFIED", "USER", u.getId().toString(), null);
        return UserDtos.UserProfile.from(u);
    }

    @Transactional
    public UserDtos.UserSummary createByAdmin(UserDtos.CreateUserRequest req, AppUser admin) {
        if (repo.existsByEmailIgnoreCase(req.email()))
            throw new ApiException("Email already registered", HttpStatus.CONFLICT);
        boolean adminGaveExplicitPassword = req.password() != null && !req.password().isBlank();
        AppUser u = AppUser.builder()
                .fullName(req.fullName()).email(req.email().toLowerCase())
                .passwordHash(passwordEncoder.encode(adminGaveExplicitPassword ? req.password() : UUID.randomUUID().toString()))
                .phone(req.phone()).role(req.role() != null ? req.role() : Role.USER).status(UserStatus.ACTIVE)
                // Not verified yet — they must confirm via the email link below, which also lets them set their own password
                .emailVerified(adminGaveExplicitPassword).build();
        repo.save(u);
        audit.log(admin.getEmail(), "CREATE_USER", "USER", u.getId().toString(), req.email());
        if (!adminGaveExplicitPassword) {
            authService.sendSetPasswordEmail(u,
                    "Welcome to Durwankur — verify your account",
                    "Verify Your Email & Set a Password",
                    "An account was created for you on Durwankur Mobile Training Center. Click the button below to verify your email and set your own password. This link is valid for 72 hours. Please also confirm your mobile number (" + (req.phone() != null ? req.phone() : "on file") + ") on first login.",
                    "Verify & Set Password",
                    "If you weren't expecting this, please contact us and ignore this email.",
                    "verify");
        }
        return UserDtos.UserSummary.from(u);
    }

    @Transactional
    public UserDtos.UserSummary updateByAdmin(UUID id, UserDtos.AdminUpdateUserRequest req, AppUser admin) {
        AppUser u = findOrThrow(id);
        if (req.fullName() != null) u.setFullName(req.fullName());
        if (req.phone() != null) u.setPhone(req.phone());
        if (req.role() != null) u.setRole(req.role());
        if (req.status() != null) u.setStatus(req.status());
        if (req.adminNotes() != null) u.setAdminNotes(req.adminNotes());
        repo.save(u);
        audit.log(admin.getEmail(), "ADMIN_UPDATE_USER", "USER", id.toString(), req.role() != null ? req.role().name() : null);
        return UserDtos.UserSummary.from(u);
    }

    @Transactional
    public void disable(UUID id, AppUser admin) {
        AppUser u = findOrThrow(id);
        u.setStatus(UserStatus.SUSPENDED);
        repo.save(u);
        audit.log(admin.getEmail(), "DISABLE_USER", "USER", id.toString(), u.getEmail());
    }

    @Transactional
    public void unlockAccount(UUID id, AppUser admin) {
        repo.unlockUser(id);
        audit.log(admin.getEmail(), "UNLOCK_USER", "USER", id.toString(), null);
    }

    @Transactional
    public void forceResetPassword(UUID id, String newPassword, AppUser admin) {
        AppUser u = findOrThrow(id);
        u.setPasswordHash(passwordEncoder.encode(newPassword));
        repo.save(u);
        audit.log(admin.getEmail(), "FORCE_RESET_PASSWORD", "USER", id.toString(), u.getEmail());
    }

    private AppUser findOrThrow(UUID id) {
        return repo.findById(id).orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}