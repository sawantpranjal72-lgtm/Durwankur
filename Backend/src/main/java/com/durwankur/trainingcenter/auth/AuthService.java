package com.durwankur.trainingcenter.auth;

import com.durwankur.trainingcenter.audit.AuditService;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.EmailService;
import com.durwankur.trainingcenter.notification.EmailTemplateService;
import com.durwankur.trainingcenter.notification.SmsService;
import com.durwankur.trainingcenter.security.JwtService;
import com.durwankur.trainingcenter.security.LoginAttemptService;
import com.durwankur.trainingcenter.user.AppUser;
import com.durwankur.trainingcenter.user.UserDtos;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepository;
    private final OtpTokenRepository otpTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final EmailService emailService;
    private final EmailTemplateService emailTpl;
    private final SmsService smsService;
    private final AuditService auditService;
    private final AppProperties properties;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (userRepository.existsByPhone(request.phone())) {
            throw new ApiException(HttpStatus.CONFLICT, "Mobile number already registered");
        }
        verifyAndConsumeOtp(request.email(), null, OtpPurpose.REGISTRATION_EMAIL, request.emailOtp());
        verifyAndConsumeOtp(request.email(), request.phone(), OtpPurpose.REGISTRATION_PHONE, request.phoneOtp());
        AppUser user = AppUser.builder()
                .fullName(request.fullName())
                .email(request.email().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.password()))
                .phone(request.phone())
                .role(Role.USER)
                .status(UserStatus.ACTIVE)
                .emailVerified(true)
                .phoneVerified(true)
                .build();
        userRepository.save(user);
        emailService.sendHtml(user.getEmail(), "Welcome to Durwankur Mobile Training Center 🎉",
                emailTpl.wrap("Your account is ready!",
                        emailTpl.greeting(user.getFullName())
                                + emailTpl.heading("Welcome aboard! 🎉")
                                + emailTpl.paragraph("Your Durwankur Mobile Training Center account has been created successfully. You're all set to:")
                                + emailTpl.successBox("Book mobile repairs with real-time tracking\nEnroll in certified training courses\nShop genuine spare parts with fast delivery\nView your order history and invoices anytime")
                                + emailTpl.button("Go to Dashboard", properties.frontendUrl())
                                + emailTpl.signature()));
        emailService.sendHtml(properties.adminEmail(), "New customer registration",
                emailTpl.wrap("New user registered",
                        emailTpl.heading("New Customer Registration")
                                + emailTpl.paragraph("A new customer has just registered on the platform.")
                                + emailTpl.detailsTable(java.util.Map.of(
                                "Name", user.getFullName(),
                                "Email", user.getEmail(),
                                "Phone", user.getPhone(),
                                "Registered", java.time.Instant.now().toString()))
                                + emailTpl.signature()));
        auditService.log(user.getEmail(), "USER_REGISTERED", "USER", user.getId().toString(), null);
        return new AuthDtos.AuthResponse(jwtService.createToken(user), UserDtos.UserProfile.from(user));
    }

    @Transactional
    public void requestRegistrationOtp(AuthDtos.RegisterOtpRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (userRepository.existsByPhone(request.phone())) {
            throw new ApiException(HttpStatus.CONFLICT, "Mobile number already registered");
        }
        String emailCode = otpCode();
        String phoneCode = otpCode();
        boolean sendEmail = request.channel() == null || "email".equalsIgnoreCase(request.channel());
        boolean sendPhone = request.channel() == null || "phone".equalsIgnoreCase(request.channel());
        if (sendEmail) {
            saveOtp(request.email(), null, OtpPurpose.REGISTRATION_EMAIL, emailCode);
            emailService.sendHtml(request.email(), "Verify your Durwankur email ✉️",
                    emailTpl.wrap("Your verification code: " + emailCode,
                            emailTpl.greeting(request.email())
                                    + emailTpl.heading("Verify Your Email Address")
                                    + emailTpl.paragraph("Use the verification code below to complete your registration on Durwankur Mobile Training Center.")
                                    + emailTpl.otpBox(emailCode)
                                    + emailTpl.infoBox("If you didn't request this code, you can safely ignore this email.")
                                    + emailTpl.signature()));
            log.warn("\u250c\u2500\u2500\u2500\u2500 EMAIL OTP TERMINAL LOG \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510");
            log.warn("\u2502  To: {}  OTP: {}  Purpose: REGISTRATION", request.email(), emailCode);
            log.warn("\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518");
        }
        if (sendPhone) {
            saveOtp(request.email(), request.phone(), OtpPurpose.REGISTRATION_PHONE, phoneCode);
            smsService.sendOtp(request.phone(), phoneCode);
        }
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        AppUser user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        if (!user.isAccountNonLocked()) {
            throw new ApiException(HttpStatus.LOCKED, "Account locked. Try again later.");
        }
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        } catch (BadCredentialsException ex) {
            loginAttemptService.recordFailure(user);
            throw ex;
        }
        loginAttemptService.recordSuccess(user);
        auditService.log(user.getEmail(), "USER_LOGIN", "USER", user.getId().toString(), null);
        return new AuthDtos.AuthResponse(jwtService.createToken(user), UserDtos.UserProfile.from(user));
    }

    @Transactional
    public void requestOtp(AuthDtos.OtpRequest request, OtpPurpose purpose) {
        userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found"));
        String code = otpCode();
        saveOtp(request.email(), null, purpose, code);
        emailService.sendHtml(request.email(), "Your Durwankur Login OTP \uD83D\uDD10",
                emailTpl.wrap("Your login code: " + code,
                        emailTpl.greeting(request.email())
                                + emailTpl.heading("Your One-Time Password")
                                + emailTpl.paragraph("Use the code below to sign in to your Durwankur Mobile Training Center account.")
                                + emailTpl.otpBox(code)
                                + emailTpl.warningBox("Never share this code with anyone, including our support team. We will never ask for your OTP.")
                                + emailTpl.signature()));
        log.warn("\u250c\u2500\u2500\u2500\u2500 EMAIL OTP TERMINAL LOG \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510");
        log.warn("\u2502  To: {}  OTP: {}  Purpose: {}", request.email(), code, purpose);
        log.warn("\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518");
    }

    @Transactional
    public AuthDtos.AuthResponse verifyOtpLogin(AuthDtos.OtpVerifyRequest request) {
        OtpToken token = otpTokenRepository
                .findTopByEmailIgnoreCaseAndPurposeAndConsumedFalseOrderByCreatedAtDesc(request.email(), OtpPurpose.LOGIN)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "OTP not found"));
        if (token.getExpiresAt().isBefore(Instant.now()) || !passwordEncoder.matches(request.code(), token.getCodeHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired OTP");
        }
        token.setConsumed(true);
        AppUser user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found"));
        loginAttemptService.recordSuccess(user);
        return new AuthDtos.AuthResponse(jwtService.createToken(user), UserDtos.UserProfile.from(user));
    }

    @Transactional
    public void forgotPassword(AuthDtos.ForgotPasswordRequest request) {
        userRepository.findByEmailIgnoreCase(request.email()).ifPresent(user ->
                sendSetPasswordEmail(user,
                        "Reset your Durwankur password \uD83D\uDD11",
                        "Password Reset Request",
                        "We received a request to reset your password. Click the button below to choose a new password. This link is valid for 30 minutes.",
                        "Reset Password",
                        "If you didn't request a password reset, please ignore this email \u2014 your password will remain unchanged."));
    }

    /**
     * Resend a "verify your email" link. Called from the profile page when the user hasn't verified yet.
     * Uses the same password-reset token mechanism (clicking the link also marks the email as verified)
     * but with clear verification-focused subject and body — NOT the generic "password reset" wording.
     */
    @Transactional
    public void resendVerificationEmail(String email) {
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            if (user.isEmailVerified()) return;
            sendSetPasswordEmail(user,
                    "Verify your Durwankur email address \u2709\uFE0F",
                    "Verify Your Email Address",
                    "Click the button below to verify your email address for your Durwankur Mobile Training Center account. This link is valid for 72 hours. Once you click it you can also set or change your password.",
                    "Verify Email Address",
                    "If you didn't create an account with us, you can safely ignore this email.",
                    "verify");
        });
    }

    /**
     * Generates a password-reset token and emails a "set/reset your password" link.
     * Reused for: self-service forgot-password, AND accounts created by an admin
     * (e.g. via Add User or Offline Enrollment) who need to verify + set their own password.
     */
    @Transactional
    public void sendSetPasswordEmail(AppUser user, String subject, String heading, String bodyText, String buttonLabel, String warning) {
        sendSetPasswordEmail(user, subject, heading, bodyText, buttonLabel, warning, null);
    }

    @Transactional
    public void sendSetPasswordEmail(AppUser user, String subject, String heading, String bodyText, String buttonLabel, String warning, String source) {
        String rawToken = UUID.randomUUID() + "-" + HexFormat.of().formatHex(random.generateSeed(32));
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .tokenHash(sha256(rawToken))
                .expiresAt(Instant.now().plus(72, ChronoUnit.HOURS))
                .consumed(false)
                .build();
        passwordResetTokenRepository.save(resetToken);
        String link = properties.frontendUrl() + "/reset-password?token=" + rawToken
                + (source != null ? "&source=" + source : "");
        emailService.sendHtml(user.getEmail(), subject,
                emailTpl.wrap(heading,
                        emailTpl.greeting(user.getFullName())
                                + emailTpl.heading(heading)
                                + emailTpl.paragraph(bodyText)
                                + emailTpl.button(buttonLabel, link)
                                + emailTpl.warningBox(warning)
                                + emailTpl.signature()));
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest request) {
        PasswordResetToken token = passwordResetTokenRepository.findByTokenHashAndConsumedFalse(sha256(request.token()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired reset token"));
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired reset token");
        }
        AppUser user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setFailedLoginAttempts(0);
        user.setAccountLockedUntil(null);
        user.setStatus(UserStatus.ACTIVE);
        // Clicking the link proves ownership of the email address — mark it verified
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            auditService.log(user.getEmail(), "EMAIL_VERIFIED_VIA_PASSWORD_SET", "USER", user.getId().toString(), null);
        }
        token.setConsumed(true);
        auditService.log(user.getEmail(), "PASSWORD_RESET", "USER", user.getId().toString(), null);
    }

    private String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes()));
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Token hashing failed");
        }
    }

    private String otpCode() {
        return "%06d".formatted(random.nextInt(1_000_000));
    }

    @Transactional
    public void verifyPhoneOtp(AppUser user, String otp) {
        verifyAndConsumeOtp(user.getEmail(), user.getPhone(), OtpPurpose.PHONE_VERIFICATION, otp);
    }

    @Transactional
    public void sendPhoneVerificationOtp(AppUser user) {
        if (user.getPhone() == null || user.getPhone().isBlank())
            throw new ApiException(HttpStatus.BAD_REQUEST, "No phone number on your profile. Please update your profile first.");
        String code = otpCode();
        saveOtp(user.getEmail(), user.getPhone(), OtpPurpose.PHONE_VERIFICATION, code);
        smsService.sendOtp(user.getPhone(), code);
    }

    private void saveOtp(String email, String phone, OtpPurpose purpose, String code) {
        // Invalidate any existing unconsumed tokens for this email+purpose first.
        // flushAutomatically=true on consumeAllPending ensures the UPDATE runs before
        // the INSERT below, so repeated "Send OTP" / "Resend" clicks never conflict.
        otpTokenRepository.consumeAllPending(email.toLowerCase(), purpose);
        OtpToken token = OtpToken.builder()
                .email(email.toLowerCase())
                .phone(phone)
                .codeHash(passwordEncoder.encode(code))
                .purpose(purpose)
                .expiresAt(Instant.now().plus(10, ChronoUnit.MINUTES))
                .consumed(false)
                .build();
        otpTokenRepository.saveAndFlush(token);
    }

    private void verifyAndConsumeOtp(String email, String phone, OtpPurpose purpose, String code) {
        OtpToken token = phone == null
                ? otpTokenRepository.findTopByEmailIgnoreCaseAndPurposeAndConsumedFalseOrderByCreatedAtDesc(email, purpose)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "OTP not found"))
                : otpTokenRepository.findTopByEmailIgnoreCaseAndPhoneAndPurposeAndConsumedFalseOrderByCreatedAtDesc(email, phone, purpose)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "OTP not found"));
        if (token.getExpiresAt().isBefore(Instant.now()) || !passwordEncoder.matches(code, token.getCodeHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired OTP");
        }
        token.setConsumed(true);
    }
}