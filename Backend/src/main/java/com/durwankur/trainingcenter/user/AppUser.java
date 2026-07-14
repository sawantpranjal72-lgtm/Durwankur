package com.durwankur.trainingcenter.user;

import com.durwankur.trainingcenter.common.BaseEntity;
import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
@Entity @Table(name = "users", indexes = {
    @Index(name = "idx_user_email", columnList = "email"),
    @Index(name = "idx_user_phone", columnList = "phone"),
    @Index(name = "idx_user_role", columnList = "role"),
    @Index(name = "idx_user_status", columnList = "status")
})
public class AppUser extends BaseEntity implements UserDetails {

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(unique = true)
    private String phone;

    private String avatarUrl;
    private String address;
    private String city;
    private String state;
    private String pincode;

    /** Admin-only notes about this user */
    @Column(columnDefinition = "TEXT")
    private String adminNotes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status;

    /** For OTP-only accounts, no password set initially */
    private boolean emailVerified = false;
    private boolean phoneVerified = false;

    @Column(nullable = false)
    private int failedLoginAttempts = 0;

    private Instant accountLockedUntil;
    private Instant lastLoginAt;
    private String lastLoginIp;
    private String lastLoginDevice;

    // 2FA
    private boolean twoFactorEnabled = false;
    private String twoFactorSecret;

    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }
    @Override public String getPassword() { return passwordHash; }
    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() {
        return accountLockedUntil == null || accountLockedUntil.isBefore(Instant.now());
    }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return status == UserStatus.ACTIVE; }
}
