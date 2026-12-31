package com.utkrsh.shopease.repository;

import com.utkrsh.shopease.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

public interface OrderRepository
        extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    Optional<Order> findByIdAndUserId(
            Long orderId, Long userId);

            @Lock(LockModeType.PESSIMISTIC_WRITE)
Optional<Order> findLockedByIdAndUserId(
        Long orderId, Long userId);
        @Lock(LockModeType.PESSIMISTIC_WRITE)
Optional<Order> findLockedById(Long orderId);
}