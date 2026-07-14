package com.durwankur.trainingcenter.cart;

import com.durwankur.trainingcenter.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CartRepository extends JpaRepository<Cart, UUID> {
    Optional<Cart> findByUser(AppUser user);
}
