package com.durwankur.trainingcenter.order;

import com.durwankur.trainingcenter.common.enums.OrderStatus;
import com.durwankur.trainingcenter.user.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<CustomerOrder, UUID> {

    Page<CustomerOrder> findByUserOrderByCreatedAtDesc(AppUser user, Pageable pageable);

    @Query("""
        SELECT o FROM CustomerOrder o WHERE
        (:kw IS NULL OR LOWER(CAST(o.orderNumber AS string)) LIKE LOWER(CONCAT('%', CAST(:kw AS string), '%')))
        AND (:status IS NULL OR o.status = :status)
        ORDER BY o.createdAt DESC
        """)
    Page<CustomerOrder> search(@Param("kw") String kw, @Param("status") OrderStatus status, Pageable pageable);

    Optional<CustomerOrder> findByOrderNumber(String orderNumber);
    Optional<CustomerOrder> findByUserAndOrderNumberIgnoreCase(AppUser user, String orderNumber);

    long countByStatus(OrderStatus status);

    default long countTodayOrders() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        return countCreatedBetween(startOf(today), startOf(today.plusDays(1)));
    }

    @Query("SELECT COUNT(o) FROM CustomerOrder o WHERE o.createdAt >= :start AND o.createdAt < :end")
    long countCreatedBetween(@Param("start") Instant start, @Param("end") Instant end);

    default BigDecimal sumTodayRevenue() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        return sumRevenueBetween(startOf(today), startOf(today.plusDays(1)), OrderStatus.PAID);
    }

    default BigDecimal sumRevenueForDate(LocalDate date) {
        return sumRevenueBetween(startOf(date), startOf(date.plusDays(1)), OrderStatus.PAID);
    }

    @Query("""
        SELECT COALESCE(SUM(o.totalAmount), 0)
        FROM CustomerOrder o
        WHERE o.createdAt >= :start
          AND o.createdAt < :end
          AND o.status = :status
        """)
    BigDecimal sumRevenueBetween(@Param("start") Instant start, @Param("end") Instant end, @Param("status") OrderStatus status);

    @Query("SELECT o.status, COUNT(o) FROM CustomerOrder o GROUP BY o.status")
    List<Object[]> countByStatusGrouped();

    private static Instant startOf(LocalDate date) {
        return date.atStartOfDay().toInstant(ZoneOffset.UTC);
    }
}
