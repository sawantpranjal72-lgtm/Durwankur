package com.durwankur.trainingcenter.admin;

import java.math.BigDecimal;
import java.util.List;

public final class AdminDtos {
    private AdminDtos() {}

    public record DashboardMetrics(
        long totalUsers, long activeUsers, long totalOrders, long paidOrders,
        long openRepairs, long totalCourses, BigDecimal totalRevenue,
        long totalProducts, long lowStockProducts, long unresolvedInquiries,
        long todayOrders, BigDecimal todayRevenue, long totalEnrollments
    ) {}

    public record RevenueAnalytics(
        List<DailyRevenue> daily, BigDecimal total, BigDecimal avgPerDay,
        long ordersCount, long enrollmentsCount
    ) {}

    public record DailyRevenue(String date, BigDecimal orders, BigDecimal courses, BigDecimal total) {}

    public record ResetPasswordRequest(String newPassword) {}
}
