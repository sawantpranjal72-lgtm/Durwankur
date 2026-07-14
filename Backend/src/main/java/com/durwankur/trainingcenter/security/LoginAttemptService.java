package com.durwankur.trainingcenter.security;

import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.user.AppUser;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class LoginAttemptService {
    private static final int MAX_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;

    private final UserRepository userRepository;

    @Transactional
    public void recordFailure(AppUser user) {
        user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);
        if (user.getFailedLoginAttempts() >= MAX_ATTEMPTS) {
            user.setStatus(UserStatus.LOCKED);
            user.setAccountLockedUntil(Instant.now().plus(LOCK_MINUTES, ChronoUnit.MINUTES));
        }
        userRepository.save(user);
    }

    @Transactional
    public void recordSuccess(AppUser user) {
        user.setFailedLoginAttempts(0);
        user.setAccountLockedUntil(null);
        user.setStatus(UserStatus.ACTIVE);
        userRepository.save(user);
    }
}
