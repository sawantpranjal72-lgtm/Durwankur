// ═══════════════════════════════════════════════════════════════
// Durwankur Mobile Training Center - Type Definitions v2026
// ═══════════════════════════════════════════════════════════════

export interface ApiResponse<T> { success: boolean; message: string; data: T; }

export interface PageResponse<T> {
  content: T[]; page: number; size: number;
  totalElements: number; totalPages: number; last: boolean;
}

// ── Enums ──────────────────────────────────────────────────────
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'TECHNICIAN' | 'TRAINER' | 'USER';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'LOCKED' | 'DISABLED';
export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
export type RepairStatus = 'REQUESTED' | 'DIAGNOSING' | 'WAITING_FOR_APPROVAL' | 'IN_PROGRESS' | 'READY_FOR_PICKUP' | 'COMPLETED' | 'CANCELLED';
export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'INACTIVE' | 'REMOVED' | 'ARCHIVED';
export type CourseBatchStatus = 'DRAFT' | 'OPEN' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' | 'INACTIVE';
export type EnrollmentStatus = 'RESERVED' | 'PAID' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'CREATED' | 'PAID' | 'FAILED' | 'REFUNDED';
export type RepairPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

// ── Auth ───────────────────────────────────────────────────────
export interface AuthResponse { token: string; user: UserProfile; }

// ── User ───────────────────────────────────────────────────────
export interface UserSummary {
  id: string; fullName: string; email: string; phone?: string; avatarUrl?: string;
  role: Role; status: UserStatus; emailVerified: boolean; twoFactorEnabled: boolean;
  lastLoginAt?: string; lastLoginIp?: string; createdAt: string;
}

export interface UserProfile {
  id: string; fullName: string; email: string; phone?: string; avatarUrl?: string;
  address?: string; city?: string; state?: string; pincode?: string;
  role: Role; status: UserStatus; emailVerified: boolean; phoneVerified: boolean;
  twoFactorEnabled: boolean; createdAt: string;
}

export interface AdminUserDetail extends UserSummary {
  address?: string; city?: string; state?: string; pincode?: string;
  adminNotes?: string; failedLoginAttempts: number;
}

// ── Product ────────────────────────────────────────────────────
export interface Category {
  id: string; name: string; slug: string; description?: string;
  imageUrl?: string; active: boolean; productCount?: number;
}

// ── Product Variant ────────────────────────────────────────────
export interface ProductVariant {
  id: string; label: string; badgeColor?: string;
  price: number; comparePrice?: number;
  stockQuantity: number; sortOrder: number;
  active: boolean; images: string[];
}

export interface Product {
  id: string; name: string; slug: string; description: string;
  category: Category; price: number; comparePrice?: number;
  sku?: string; brand?: string; warrantyLabel?: string;
  stockQuantity: number; active: boolean; imageUrls: string[];
  tags?: string[]; rating?: number; reviewCount?: number;
  variants?: ProductVariant[];
}

// ── Course Module ──────────────────────────────────────────────
export interface CourseModule {
  id?: string; title: string; description?: string;
  descriptionPoints?: string[]; sortOrder: number;
  durationHours?: number; iconName?: string;
}

// ── Offline Enrollment ─────────────────────────────────────────
export type PaymentMode = 'ONLINE' | 'OFFLINE' | 'WAIVED';

export interface OfflineEnrollRequest {
  courseId: string; batchId?: string;
  userId?: string;
  studentName?: string; studentEmail?: string; studentPhone?: string;
  amount: number; paymentMode: PaymentMode;
  paymentReference?: string; note?: string;
}

// ── Cart ───────────────────────────────────────────────────────
export interface CartItem {
  id: string; productId: string; name: string;
  variantId?: string; variantLabel?: string;
  unitPrice: number; quantity: number; subtotal: number;
  imageUrl?: string; sku?: string;
}
export interface Cart { id: string; items: CartItem[]; total: number; itemCount: number; }

// ── Order ──────────────────────────────────────────────────────
export interface OrderItem { productId: string; productName: string; unitPrice: number; quantity: number; subtotal: number; imageUrl?: string; }
export interface OrderTimelineStep {
  status: OrderStatus; label: string; description: string;
  at?: string; completed: boolean; current: boolean;
}
export interface Order {
  id: string; orderNumber: string; status: OrderStatus;
  subtotalAmount?: number; taxAmount?: number; shippingAmount?: number; totalAmount: number;
  shippingAddress: string; items: OrderItem[]; trackingNumber?: string;
  courierName?: string; trackingUrl?: string; estimatedDelivery?: string; notes?: string;
  lastStatusNote?: string; paidAt?: string; packedAt?: string; shippedAt?: string;
  deliveredAt?: string; cancelledAt?: string; statusUpdatedAt?: string;
  timeline?: OrderTimelineStep[]; createdAt: string;
}

// ── Payment ────────────────────────────────────────────────────
export interface PaymentOrder {
  localPaymentId: string; keyId: string; razorpayOrderId: string;
  amount: number; amountPaise: number; currency: string;
  status: string; mode: 'DUMMY' | 'RAZORPAY'; dummy: boolean;
}

export interface PaymentSummary {
  id: string; targetType: 'ORDER' | 'COURSE_ENROLLMENT'; targetId: string;
  amount: number; amountPaise: number; currency: string; status: PaymentStatus;
  razorpayOrderId: string; razorpayPaymentId?: string; failureReason?: string;
  userName?: string; userEmail?: string; createdAt: string;
}

// ── Repair ────────────────────────────────────────────────────
export interface RepairUpdate { id: string; status: RepairStatus; note: string; createdBy: string; createdAt: string; }
export interface RepairRequest {
  id: string; requestNumber: string; deviceCategory: string; deviceModel: string;
  imeiNumber?: string; serialNumber?: string; deviceColor?: string;
  problemDescription: string; issueTypes: string[]; status: RepairStatus;
  priority: RepairPriority;
  requesterName?: string; requesterEmail?: string; requesterPhone?: string;
  technicianName?: string;
  estimatedCost?: number; finalCost?: number; estimatedDelivery?: string;
  imageUrl?: string; imageUrls?: string[]; afterImageUrl?: string;
  warrantyApplicable: boolean; warrantyPeriod?: string;
  internalNotes?: string; updates: RepairUpdate[]; createdAt: string;
}

// ── Course ────────────────────────────────────────────────────
export interface SyllabusModule { name: string; topics: string[]; }
export interface CourseBatchInfo {
  id: string; courseId: string; courseTitle: string; batchCode: string; title?: string;
  trainerName?: string; location?: string; scheduleLabel?: string;
  startDate?: string; endDate?: string;
  seatCapacity: number; seatsBooked: number; seatsAvailable: number;
  offlineSeatsBooked: number; onlineSeatsBooked: number;
  bookingAmount?: number; status: CourseBatchStatus; notes?: string; createdAt: string;
}

export interface Course {
  id: string; title: string; slug: string; summary: string;
  description?: string; price: number; bookingAmount: number;
  durationLabel?: string; certification?: string; status: CourseStatus;
  seatCapacity: number; seatsBooked?: number; seatsAvailable: number; syllabus: SyllabusModule[];
  outcomes: string[]; imageUrl?: string; rating?: number; reviewCount?: number;
  trainerName?: string; location?: string; batchCode?: string; startDate?: string; endDate?: string;
  batches?: CourseBatchInfo[];
  modules?: CourseModule[];
}

export interface Enrollment {
  id: string; enrollmentNumber?: string; courseId: string; courseTitle: string;
  batchId?: string; batchCode?: string; batchTitle?: string; course?: Course;
  status: EnrollmentStatus; statusNote?: string; amount?: number; amountPaid: number;
  createdAt?: string; enrolledAt: string; completedAt?: string;
}

export interface BatchStudent {
  enrollmentId: string; enrollmentNumber: string; studentId: string; studentName: string;
  email: string; phone?: string; batchId?: string; batchCode?: string; status: EnrollmentStatus; amount: number;
  enrolledAt: string; completedAt?: string;
}

export interface CourseBatch {
  course: Course; batches: CourseBatchInfo[]; selectedBatch?: CourseBatchInfo;
  reserved: number; paid: number; completed: number; cancelled: number;
  students: PageResponse<BatchStudent>;
}

// ── Dashboard ─────────────────────────────────────────────────
export interface DashboardMetrics {
  totalUsers: number; activeUsers: number; totalOrders: number; paidOrders: number;
  openRepairs: number; totalCourses: number; totalRevenue: number;
  totalProducts: number; lowStockProducts: number; unresolvedInquiries: number;
  todayOrders: number; todayRevenue: number; totalEnrollments: number;
}

export interface DailyRevenue { date: string; orders: number; courses: number; total: number; }
export interface RevenueAnalytics { daily: DailyRevenue[]; total: number; avgPerDay: number; ordersCount: number; enrollmentsCount: number; }

// ── Notifications ─────────────────────────────────────────────
export interface AppNotification { id: string; type: string; title: string; message: string; read: boolean; createdAt: string; }

// -- Contact ----------------------------------------------------
export interface ContactInquiry {
  id: string; name: string; email: string; phone?: string;
  subject: string; message: string; resolved: boolean;
  read: boolean; replyText?: string; repliedAt?: string; createdAt: string;
}

// ── Audit ─────────────────────────────────────────────────────
export interface AuditLog { id: string; actor: string; action: string; entityType: string; entityId?: string; detail?: string; createdAt: string; }

// ── Settings ─────────────────────────────────────────────────
export interface PublicSettings { settings: Record<string, string>; }

// ── Gallery ───────────────────────────────────────────────────
export interface GalleryItem {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO';
  url: string;
  thumbnailUrl?: string;
  title: string;
  description?: string;
  category: string;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
}

// ── Contact (enhanced) ────────────────────────────────────────
export interface ContactInquiryDetail {
  id: string; name: string; email: string; phone?: string;
  subject: string; message: string; resolved: boolean;
  read: boolean; replyText?: string; repliedAt?: string; createdAt: string;
}

// ── Visitor Analytics ─────────────────────────────────────────
export interface VisitorAnalytics {
  totalVisits: number;
  todayVisits: number;
  uniqueSessions: number;
  topPages: Array<{ page: string; visits: number }>;
  byDevice: Array<{ device: string; count: number }>;
  byBrowser: Array<{ browser: string; count: number }>;
  byOs: Array<{ os: string; count: number }>;
  byCountry: Array<{ country: string; count: number }>;
  daily: Array<{ date: string; count: number }>;
}

// ── Reviews ────────────────────────────────────────────────────
export type ReviewType = 'TRAINING' | 'SHOP' | 'REPAIR';

export interface Review {
  id: string;
  reviewerName: string;
  reviewerAvatarUrl?: string;
  reviewType: ReviewType;
  targetName?: string;
  rating: number;
  comment: string;
  source: 'SITE' | 'GOOGLE';
  createdAt: string;
}

export interface GoogleReviewItem {
  authorName: string;
  authorPhotoUrl?: string;
  rating: number;
  text: string;
  relativeTime: string;
  time: number;
}

export interface GoogleReviewSummary {
  configured: boolean;
  placeName?: string;
  rating: number;
  totalReviews: number;
  googleMapsUrl?: string;
  mapsEmbedUrl?: string;
  reviews: GoogleReviewItem[];
}

export interface RatingSummary {
  siteAverage: number;
  siteCount: number;
  googleAverage: number;
  googleCount: number;
  combinedAverage: number;
  combinedCount: number;
}

export interface HomeReviewsResponse {
  summary: RatingSummary;
  siteReviews: Review[];
  google: GoogleReviewSummary;
}