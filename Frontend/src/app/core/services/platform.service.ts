import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  AdminUserDetail, AppNotification, AuditLog, Cart, Category, ContactInquiry, Course, CourseBatch, CourseBatchInfo, DashboardMetrics, GalleryItem, VisitorAnalytics,
  Enrollment, Order, PageResponse, PaymentOrder, PaymentSummary, Product, PublicSettings,
  RepairRequest, RevenueAnalytics, UserProfile, UserSummary,
  Review, ReviewType, HomeReviewsResponse, GoogleReviewSummary
} from '../models';

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly api = inject(ApiService);

  /** True when running on a real mobile/tablet device — used to enable camera capture on file inputs */
  static isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  // ── Public ──
  publicSettings(): Observable<PublicSettings> { return this.api.get('/settings/public'); }
  categories(): Observable<Category[]> { return this.api.get('/categories'); }
  products(p: Record<string, unknown> = {}): Observable<PageResponse<Product>> { return this.api.get('/products', p); }
  product(id: string): Observable<Product> { return this.api.get(`/products/${id}`); }
  contact(body: Record<string, unknown>): Observable<unknown> { return this.api.post('/contact', body); }

  // ── User Profile ──
  myProfile(): Observable<UserProfile> { return this.api.get('/users/me'); }
  updateProfile(body: Record<string, unknown>): Observable<UserProfile> { return this.api.put('/users/me', body); }
  changePassword(body: Record<string, unknown>): Observable<void> { return this.api.post('/users/me/change-password', body); }
  sendPhoneVerificationOtp(): Observable<void> { return this.api.post('/users/me/phone/send-otp', {}); }
  verifyPhone(otp: string): Observable<UserProfile> { return this.api.post(`/users/me/phone/verify?otp=${encodeURIComponent(otp)}`, {}); }
  resendVerificationEmail(email: string): Observable<void> { return this.api.post('/auth/resend-verification', { email }); }

  // ── Cart ──
  cart(): Observable<Cart> { return this.api.get('/cart'); }
  addToCart(productId: string, quantity = 1, variantId?: string): Observable<Cart> {
    return this.api.post('/cart/items', { productId, quantity, variantId: variantId || null });
  }
  updateCartItem(itemId: string, quantity: number): Observable<Cart> { return this.api.patch(`/cart/items/${itemId}`, { quantity }); }
  removeCartItem(itemId: string): Observable<Cart> { return this.api.delete(`/cart/items/${itemId}`); }
  clearCart(): Observable<Cart> { return this.api.delete('/cart'); }

  // ── Orders ──
  checkout(shippingAddress: string, notes?: string): Observable<Order> { return this.api.post('/orders/checkout', { shippingAddress, notes }); }
  myOrders(p: Record<string, unknown> = {}): Observable<PageResponse<Order>> { return this.api.get('/orders', p); }
  getOrder(id: string): Observable<Order> { return this.api.get(`/orders/${id}`); }
  trackOrder(orderNumber: string): Observable<Order> { return this.api.get(`/orders/track/${encodeURIComponent(orderNumber)}`); }

  // ── Payments ──
  createOrderPayment(orderId: string): Observable<PaymentOrder> {
    return this.api.post(`/payments/orders/${orderId}`, {}, { 'X-Idempotency-Key': crypto.randomUUID() });
  }
  verifyPayment(payId: string, payload: Record<string, string>): Observable<unknown> {
    return this.api.post(`/payments/${payId}/verify`, payload);
  }
  downloadInvoice(orderId: string): Observable<Blob> { return this.api.download(`/invoices/orders/${orderId}/download`); }

  // ── Courses ──
  courses(p: Record<string, unknown> = {}): Observable<PageResponse<Course>> { return this.api.get('/courses', p); }
  getCourse(id: string): Observable<Course> { return this.api.get(`/courses/${id}`); }
  enroll(courseId: string): Observable<Enrollment> { return this.api.post(`/courses/${courseId}/enroll`); }
  enrollBatch(courseId: string, batchId: string): Observable<Enrollment> { return this.api.post(`/courses/${courseId}/batches/${batchId}/enroll`); }
  courseBatches(courseId: string, p: Record<string, unknown> = {}): Observable<PageResponse<CourseBatchInfo>> { return this.api.get(`/courses/${courseId}/batches`, p); }
  createCoursePayment(enrollmentId: string): Observable<PaymentOrder> {
    return this.api.post(`/payments/courses/${enrollmentId}`, {}, { 'X-Idempotency-Key': crypto.randomUUID() });
  }
  myEnrollments(p: Record<string, unknown> = {}): Observable<PageResponse<Enrollment>> { return this.api.get('/courses/enrollments/me', p); }

  // ── Repairs ──
  createRepair(body: Record<string, unknown>): Observable<RepairRequest> { return this.api.post('/repairs', body); }
  myRepairs(p: Record<string, unknown> = {}): Observable<PageResponse<RepairRequest>> { return this.api.get('/repairs', p); }
  getRepair(id: string): Observable<RepairRequest> { return this.api.get(`/repairs/${id}`); }

  // ── Notifications ──
  notifications(p: Record<string, unknown> = {}): Observable<PageResponse<AppNotification>> { return this.api.get('/notifications', p); }
  markNotificationRead(id: string): Observable<void> { return this.api.patch(`/notifications/${id}/read`); }
  markAllRead(): Observable<void> { return this.api.post('/notifications/mark-all-read'); }
  unreadCount(): Observable<{ count: number }> { return this.api.get('/notifications/unread-count'); }

  // ── Uploads ──
  uploadFile(kind: 'product' | 'course' | 'repair' | 'profile' | 'media', file: File): Observable<{ url: string }> {
    return this.api.upload(`/uploads/${kind}`, file);
  }

  // ── Admin ──
  dashboard(): Observable<DashboardMetrics> { return this.api.get('/admin/dashboard'); }
  revenueAnalytics(days = 30): Observable<RevenueAnalytics> { return this.api.get('/admin/analytics/revenue', { days }); }
  adminUsers(p: Record<string, unknown> = {}): Observable<PageResponse<UserSummary>> { return this.api.get('/admin/users', p); }
  adminUserDetail(id: string): Observable<AdminUserDetail> { return this.api.get(`/admin/users/${id}`); }
  createUser(body: Record<string, unknown>): Observable<UserSummary> { return this.api.post('/admin/users', body); }
  updateUser(id: string, body: Record<string, unknown>): Observable<UserSummary> { return this.api.put(`/admin/users/${id}`, body); }
  disableUser(id: string): Observable<void> { return this.api.post(`/admin/users/${id}/disable`); }
  unlockUser(id: string): Observable<void> { return this.api.post(`/admin/users/${id}/unlock`); }
  adminOrders(p: Record<string, unknown> = {}): Observable<PageResponse<Order>> { return this.api.get('/orders/admin/all', p); }
  updateOrderStatus(id: string, body: Record<string, unknown>): Observable<Order> { return this.api.patch(`/orders/admin/${id}/status`, body); }
  adminRepairs(p: Record<string, unknown> = {}): Observable<PageResponse<RepairRequest>> { return this.api.get('/repairs/admin/all', p); }
  updateRepair(id: string, body: Record<string, unknown>): Observable<RepairRequest> { return this.api.post(`/repairs/admin/${id}/updates`, body); }
  adminProducts(p: Record<string, unknown> = {}): Observable<PageResponse<Product>> { return this.api.get('/admin/products', p); }
  deleteProduct(id: string): Observable<void> { return this.api.delete(`/admin/products/${id}`); }
  saveCategory(body: Record<string, unknown>): Observable<unknown> { return this.api.post('/admin/categories', body); }
  createProduct(body: Record<string, unknown>): Observable<Product> { return this.api.post('/admin/products', body); }
  updateProduct(id: string, body: Record<string, unknown>): Observable<Product> { return this.api.put(`/admin/products/${id}`, body); }
  // Product Variants
  productVariants(productId: string): Observable<import('../models').ProductVariant[]> { return this.api.get(`/products/${productId}/variants`); }
  addVariant(productId: string, body: Record<string, unknown>): Observable<import('../models').ProductVariant> { return this.api.post(`/admin/products/${productId}/variants`, body); }
  updateVariant(productId: string, variantId: string, body: Record<string, unknown>): Observable<import('../models').ProductVariant> { return this.api.put(`/admin/products/${productId}/variants/${variantId}`, body); }
  deleteVariant(productId: string, variantId: string): Observable<void> { return this.api.delete(`/admin/products/${productId}/variants/${variantId}`); }
  toggleVariant(productId: string, variantId: string): Observable<import('../models').ProductVariant> { return this.api.patch(`/admin/products/${productId}/variants/${variantId}/toggle`, {}); }
  adminCourses(p: Record<string, unknown> = {}): Observable<PageResponse<Course>> { return this.api.get('/courses/admin/all', p); }
  createCourse(body: Record<string, unknown>): Observable<Course> { return this.api.post('/courses/admin', body); }
  updateCourse(id: string, body: Record<string, unknown>): Observable<Course> { return this.api.put(`/courses/admin/${id}`, body); }
  updateCourseStatus(id: string, body: Record<string, unknown>): Observable<Course> { return this.api.patch(`/courses/admin/${id}/status`, body); }
  courseBatch(id: string, p: Record<string, unknown> = {}): Observable<CourseBatch> { return this.api.get(`/courses/admin/${id}/batch`, p); }
  adminCourseBatches(courseId: string, p: Record<string, unknown> = {}): Observable<PageResponse<CourseBatchInfo>> { return this.api.get(`/courses/admin/${courseId}/batches`, p); }
  createCourseBatch(courseId: string, body: Record<string, unknown>): Observable<CourseBatchInfo> { return this.api.post(`/courses/admin/${courseId}/batches`, body); }
  updateCourseBatch(courseId: string, batchId: string, body: Record<string, unknown>): Observable<CourseBatchInfo> { return this.api.put(`/courses/admin/${courseId}/batches/${batchId}`, body); }
  updateCourseBatchStatus(batchId: string, body: Record<string, unknown>): Observable<CourseBatchInfo> { return this.api.patch(`/courses/admin/batches/${batchId}/status`, body); }
  updateEnrollmentStatus(id: string, body: Record<string, unknown>): Observable<Enrollment> { return this.api.patch(`/courses/admin/enrollments/${id}/status`, body); }
  offlineEnroll(body: Record<string, unknown>): Observable<Enrollment> { return this.api.post('/courses/admin/enrollments/offline', body); }
  // Course Modules
  courseModules(courseId: string): Observable<import('../models').CourseModule[]> { return this.api.get(`/courses/${courseId}/modules`); }
  transferEnrollmentBatch(id: string, body: Record<string, unknown>): Observable<Enrollment> { return this.api.patch(`/courses/admin/enrollments/${id}/batch`, body); }
  saveSetting(body: Record<string, unknown>): Observable<unknown> { return this.api.post('/settings/admin', body); }
  auditLogs(p: Record<string, unknown> = {}): Observable<PageResponse<AuditLog>> { return this.api.get('/admin/audit-logs', p); }
  adminPayments(p: Record<string, unknown> = {}): Observable<PageResponse<PaymentSummary>> { return this.api.get('/payments/admin/all', p); }
  adminContactInquiries(p: Record<string, unknown> = {}): Observable<PageResponse<ContactInquiry>> { return this.api.get('/contact/admin', p); }
  resolveContactInquiry(id: string): Observable<void> { return this.api.patch(`/contact/admin/${id}/resolve`); }
  replyContactInquiry(id: string, replyText: string): Observable<ContactInquiry> { return this.api.post(`/contact/admin/${id}/reply`, { replyText }); }
  markContactRead(id: string): Observable<void> { return this.api.patch(`/contact/admin/${id}/read`, {}); }

  visitorAnalytics(days = 30): Observable<VisitorAnalytics> { return this.api.get('/admin/analytics/visitors', { days }); }

  // Gallery
  galleryItems(p: Record<string, unknown> = {}): Observable<PageResponse<GalleryItem>> { return this.api.get('/gallery', p); }
  galleryFeatured(): Observable<GalleryItem[]> { return this.api.get('/gallery/featured'); }
  galleryCategories(): Observable<string[]> { return this.api.get('/gallery/categories'); }
  adminGalleryList(p: Record<string, unknown> = {}): Observable<PageResponse<GalleryItem>> { return this.api.get('/gallery/admin', p); }
  adminCreateGalleryItem(body: Record<string, unknown>): Observable<GalleryItem> { return this.api.post('/gallery/admin', body); }
  adminUpdateGalleryItem(id: string, body: Record<string, unknown>): Observable<GalleryItem> { return this.api.patch(`/gallery/admin/${id}`, body); }
  adminDeleteGalleryItem(id: string): Observable<void> { return this.api.delete(`/gallery/admin/${id}`); }

  // ── Reviews (training / shop / repair + Google) ──
  reviews(type: ReviewType, p: Record<string, unknown> = {}): Observable<PageResponse<Review>> {
    return this.api.get('/reviews', { type, ...p });
  }
  createReview(body: { reviewType: ReviewType; targetName?: string; rating: number; comment: string }): Observable<Review> {
    return this.api.post('/reviews', body);
  }
  googleReviews(): Observable<GoogleReviewSummary> { return this.api.get('/reviews/google'); }
  homeReviews(limit = 9): Observable<HomeReviewsResponse> { return this.api.get('/reviews/home', { limit }); }

}