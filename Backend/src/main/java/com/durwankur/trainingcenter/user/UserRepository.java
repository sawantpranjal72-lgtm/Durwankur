package com.durwankur.trainingcenter.user;

import com.durwankur.trainingcenter.common.enums.Role;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    Optional<AppUser> findByPhone(String phone);
    List<AppUser> findByRoleIn(Collection<Role> roles);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPhone(String phone);

    @Query("""
        SELECT u FROM AppUser u
        WHERE (:kw IS NULL
            OR LOWER(CAST(u.fullName AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%'))
            OR LOWER(CAST(u.email AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%'))
            OR CAST(u.phone AS string) LIKE CONCAT('%', CAST(:kw AS string), '%'))
        AND (:role IS NULL OR u.role = :role)
        AND (:status IS NULL OR u.status = :status)
        ORDER BY u.createdAt DESC
        """)
    Page<AppUser> search(@Param("kw") String kw, @Param("role") Role role,
                         @Param("status") UserStatus status, Pageable pageable);

    long countByStatus(UserStatus status);
    long countByRole(Role role);

    @Modifying
    @Query("UPDATE AppUser u SET u.failedLoginAttempts = 0, u.accountLockedUntil = null WHERE u.id = :id")
    void unlockUser(@Param("id") UUID id);

    @Modifying
    @Query("""
        UPDATE AppUser u
        SET u.status = com.durwankur.trainingcenter.common.enums.UserStatus.ACTIVE,
            u.failedLoginAttempts = 0,
            u.accountLockedUntil = null
        WHERE u.status = com.durwankur.trainingcenter.common.enums.UserStatus.LOCKED
          AND u.accountLockedUntil IS NOT NULL
          AND u.accountLockedUntil <= :now
        """)
    int unlockExpired(@Param("now") Instant now);
}
