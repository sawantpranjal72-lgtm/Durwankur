package com.durwankur.trainingcenter.admin;

import com.durwankur.trainingcenter.catalog.ProductRepository;
import com.durwankur.trainingcenter.common.enums.EnrollmentStatus;
import com.durwankur.trainingcenter.common.enums.OrderStatus;
import com.durwankur.trainingcenter.common.enums.RepairStatus;
import com.durwankur.trainingcenter.common.enums.UserStatus;
import com.durwankur.trainingcenter.contact.ContactInquiryRepository;
import com.durwankur.trainingcenter.order.OrderRepository;
import com.durwankur.trainingcenter.payment.PaymentTransactionRepository;
import com.durwankur.trainingcenter.repair.RepairRequestRepository;
import com.durwankur.trainingcenter.training.EnrollmentRepository;
import com.durwankur.trainingcenter.training.CourseRepository;
import com.durwankur.trainingcenter.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {
    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final RepairRequestRepository repairRepo;
    private final ProductRepository productRepo;
    private final ContactInquiryRepository inquiryRepo;
    private final PaymentTransactionRepository paymentRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final CourseRepository courseRepo;

    @Cacheable(value = "admin-metrics")
    public AdminDtos.DashboardMetrics metrics() {
        long totalUsers = userRepo.count();
        long activeUsers = userRepo.countByStatus(UserStatus.ACTIVE);
        long totalOrders = orderRepo.count();
        long paidOrders = orderRepo.countByStatus(OrderStatus.PAID);
        long openRepairs = repairRepo.countByStatusIn(
            List.of(RepairStatus.REQUESTED, RepairStatus.DIAGNOSING, RepairStatus.IN_PROGRESS, RepairStatus.WAITING_FOR_APPROVAL));
        long totalCourses = courseRepo.count();
        BigDecimal totalRevenue = paymentRepo.sumSuccessfulPayments();
        long totalProducts = productRepo.count();
        long lowStockProducts = productRepo.countLowStock(10);
        long unresolvedInquiries = inquiryRepo.countByResolved(false);
        long todayOrders = orderRepo.countTodayOrders();
        BigDecimal todayRevenue = orderRepo.sumTodayRevenue();
        long totalEnrollments = enrollmentRepo.countByStatus(EnrollmentStatus.PAID);
        return new AdminDtos.DashboardMetrics(totalUsers, activeUsers, totalOrders, paidOrders,
            openRepairs, totalCourses, totalRevenue != null ? totalRevenue : BigDecimal.ZERO,
            totalProducts, lowStockProducts, unresolvedInquiries, todayOrders,
            todayRevenue != null ? todayRevenue : BigDecimal.ZERO,
            totalEnrollments);
    }

    public AdminDtos.RevenueAnalytics revenueAnalytics(int days) {
        List<AdminDtos.DailyRevenue> daily = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now(ZoneOffset.UTC).minusDays(i);
            BigDecimal orderRev = orderRepo.sumRevenueForDate(date);
            BigDecimal courseRev = enrollmentRepo.sumRevenueForDate(date);
            if (orderRev == null) orderRev = BigDecimal.ZERO;
            if (courseRev == null) courseRev = BigDecimal.ZERO;
            BigDecimal dayTotal = orderRev.add(courseRev);
            total = total.add(dayTotal);
            daily.add(new AdminDtos.DailyRevenue(date.toString(), orderRev, courseRev, dayTotal));
        }
        BigDecimal avg = days > 0 ? total.divide(BigDecimal.valueOf(days), 2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        return new AdminDtos.RevenueAnalytics(daily, total, avg,
            orderRepo.countByStatus(OrderStatus.PAID),
            enrollmentRepo.countByStatus(EnrollmentStatus.PAID));
    }
}
