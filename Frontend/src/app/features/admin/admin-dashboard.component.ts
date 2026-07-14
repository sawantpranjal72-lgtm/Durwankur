import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminUserDetail, AuditLog, ContactInquiry, Course, CourseBatch, CourseBatchInfo, DashboardMetrics, GalleryItem, Order, PaymentSummary, Product, RepairPriority, RepairRequest, RepairStatus, RevenueAnalytics, UserSummary, VisitorAnalytics } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';
import { MATERIAL_IMPORTS } from '../../shared/material';
import { environment } from '../../../environments/environment';
import { ProductVariantsComponent } from './components/product-variants.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { AdminCoursesComponent } from './courses/admin-courses.component';
import { OfflineEnrollComponent } from './components/offline-enroll.component';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

type AdminTab = 'dashboard' | 'users' | 'orders' | 'payments' | 'repairs' | 'inquiries' | 'products' | 'courses' | 'gallery' | 'visitors' | 'content' | 'settings' | 'audit' | 'offline-enroll';

interface NavItem { tab: AdminTab; label: string; icon: string; section?: string; badge?: number; }
interface ContentField { key: string; label: string; placeholder: string; media?: boolean; }
interface ContentSection { title: string; icon: string; fields: ContentField[]; }

type RepairUpdateData = {
  status?: RepairStatus;
  priority?: RepairPriority;
  estimatedCost?: number;
  finalCost?: number;
  estimatedDelivery?: string;
  note?: string;
  internalNotes?: string;
  warrantyApplicable?: boolean;
  warrantyPeriod?: string;
  afterImageUrl?: string;
};

type OrderUpdateData = {
  status: string;
  trackingNumber?: string;
  courierName?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  note?: string;
};

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, RouterLink, ...MATERIAL_IMPORTS, ProductVariantsComponent, AdminCoursesComponent, AdminProductsComponent, OfflineEnrollComponent, MediaUrlPipe],
  template: `
  <div style="display:flex;min-height:calc(100vh - 48px);">

    <!-- ══ SIDEBAR ══════════════════════════════════════════ -->
    <aside class="sidebar" style="position:sticky;top:64px;height:calc(100vh - 64px);overflow-y:auto;flex-shrink:0;width:240px;">

      <!-- Logo & User -->
      <div class="sidebar-logo">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
          <div style="width:34px;height:34px;background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:9px;display:grid;place-items:center;flex-shrink:0;">
            <span class="material-symbols-rounded" style="font-size:17px;color:#fff;">admin_panel_settings</span>
          </div>
          <div>
            <div style="font-size:.85rem;font-weight:800;color:rgba(255,255,255,.9);">Admin Panel</div>
            <div style="font-size:.68rem;color:rgba(255,255,255,.35);">Durwankur Center</div>
          </div>
        </div>
        <div style="background:rgba(255,255,255,.06);border-radius:8px;padding:8px 10px;display:flex;align-items:center;gap:8px;">
          <div style="width:7px;height:7px;border-radius:50%;background:#22c55e;flex-shrink:0;box-shadow:0 0 0 2px rgba(34,197,94,.25);"></div>
          <div style="font-size:.72rem;color:rgba(255,255,255,.5);">{{ today | date:'EEE, d MMM yyyy' }}</div>
        </div>
      </div>

      <!-- Nav groups -->
      @for (item of sidebarItems; track item.tab) {
        @if (item.section) {
          <div class="sidebar-section">{{ item.section }}</div>
        }
        <button class="sidebar-item" [class.active]="activeTab() === item.tab" (click)="setTab(item.tab)">
          <span class="material-symbols-rounded" style="font-size:18px;flex-shrink:0;">{{ item.icon }}</span>
          <span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{{ item.label }}</span>
          @if (navBadge(item)) {
            <span class="adm-badge">{{ navBadge(item) }}</span>
          }
        </button>
      }

      <!-- Bottom: view site -->
      <div style="padding:12px;margin-top:auto;border-top:1px solid rgba(255,255,255,.06);">
        <a routerLink="/" class="sidebar-item" style="margin:0;color:rgba(255,255,255,.4);font-size:.78rem;">
          <span class="material-symbols-rounded" style="font-size:16px;">open_in_new</span>
          View Website
        </a>
      </div>
    </aside>

    <!-- ══ MAIN CONTENT ══════════════════════════════════════ -->
    <main style="flex:1;padding:24px 28px;overflow-x:hidden;background:#f1f5f9;min-width:0;">

      <!-- ══ DASHBOARD ══════════════════════════════════════ -->
      @if (activeTab() === 'dashboard') {
        <div class="fade-up">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:14px;margin-bottom:24px;">
            <div>
              <h1 style="margin:0 0 4px;font-size:1.5rem;font-weight:900;color:#0f172a;">Dashboard</h1>
              <p style="margin:0;color:#64748b;font-size:.83rem;">Real-time platform overview · {{ today | date:'EEEE, d MMMM yyyy' }}</p>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-ghost btn-sm" (click)="loadAll()" style="border:1px solid #e2e8f0;background:#fff;">
                <span class="material-symbols-rounded" style="font-size:.9rem;">refresh</span> Refresh
              </button>
              <button class="btn btn-primary btn-sm" (click)="activeTab.set('content')">
                <span class="material-symbols-rounded" style="font-size:.9rem;">edit_note</span> Edit Content
              </button>
            </div>
          </div>

          @if (metrics(); as m) {
            <!-- KPI Cards -->
            <div class="grid-auto-280" style="margin-bottom:24px;">
              @for (kpi of kpis(m); track kpi.label) {
                <div class="metric-card" [class]="kpi.color" style="cursor:pointer;" (click)="activeTab.set(kpi.tab)">
                  <div class="flex justify-between items-start">
                    <div>
                      <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin-bottom:10px;">{{ kpi.label }}</div>
                      <div style="font-size:2.2rem;font-weight:900;color:#0f172a;line-height:1;">{{ kpi.value }}</div>
                      <div style="font-size:.78rem;color:#94a3b8;margin-top:6px;">{{ kpi.sub }}</div>
                    </div>
                    <div class="icon-box" [class]="kpi.iconClass" style="width:48px;height:48px;">
                      <span class="i">{{ kpi.icon }}</span>
                    </div>
                  </div>
                  <div style="margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;display:flex;align-items:center;gap:4px;font-size:.78rem;color:#94a3b8;">
                    <span class="i sm" style="color:var(--success);">trending_up</span>
                    Today: <strong style="color:#374151;">{{ kpi.today }}</strong>
                  </div>
                </div>
              }
            </div>

            <!-- Charts Row -->
            <div class="grid-2" style="margin-bottom:24px;">
              <!-- Revenue Chart (SVG) -->
              <div class="card" style="padding:20px;">
                <div class="flex justify-between items-center" style="margin-bottom:16px;">
                  <h3 style="margin:0;font-size:1rem;font-weight:700;">Revenue (30 Days)</h3>
                  <span class="badge badge-green">₹{{ (analytics()?.total || 0) | number:'1.0-0' }}</span>
                </div>
                @if (analytics()?.daily) {
                  <svg [attr.viewBox]="'0 0 600 120'" style="width:100%;height:120px;">
                    <defs>
                      <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#3b82f6" stop-opacity=".3"/>
                        <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                      </linearGradient>
                    </defs>
                    <path [attr.d]="chartPath()" fill="url(#rev-grad)" stroke="none"/>
                    <path [attr.d]="chartLine()" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linejoin="round"/>
                    @for (pt of chartPoints(); track $index) {
                      <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="3" fill="#3b82f6"/>
                    }
                  </svg>
                } @else {
                  <div class="skeleton skeleton-card"></div>
                }
              </div>

              <!-- Status breakdown -->
              <div class="card" style="padding:20px;">
                <h3 style="margin:0 0 16px;font-size:1rem;font-weight:700;">Order Status</h3>
                @for (item of orderStatusBreakdown(m); track item.label) {
                  <div class="flex items-center gap-3" style="margin-bottom:12px;">
                    <span class="chip" [class]="'chip-' + item.status" style="width:120px;text-align:center;flex-shrink:0;">{{ item.label }}</span>
                    <div style="flex:1;height:8px;background:#f1f5f9;border-radius:99px;overflow:hidden;">
                      <div [style.width]="item.pct + '%'" [style.background]="item.color" style="height:100%;border-radius:99px;transition:width .5s ease;"></div>
                    </div>
                    <span style="font-size:.8rem;font-weight:600;color:#374151;min-width:32px;text-align:right;">{{ item.count }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Recent Activity -->
            <div class="grid-2">
              <div class="card" style="overflow:hidden;">
                <div style="padding:16px 20px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;">
                  <h3 style="margin:0;font-size:1rem;font-weight:700;">Recent Orders</h3>
                  <button class="btn btn-ghost btn-sm" (click)="activeTab.set('orders')">View all</button>
                </div>
                <table class="table">
                  <thead><tr><th>Order</th><th>Status</th><th>Amount</th><th>Date</th></tr></thead>
                  <tbody>
                    @for (o of orders().slice(0,6); track o.id) {
                      <tr>
                        <td style="font-weight:600;font-family:monospace;font-size:.8rem;">{{ o.orderNumber }}</td>
                        <td><span class="chip" [class]="'chip-' + o.status">{{ o.status }}</span></td>
                        <td style="font-weight:700;">{{ o.totalAmount | currency:'INR':'₹':'1.0-0' }}</td>
                        <td style="color:#94a3b8;font-size:.78rem;">{{ o.createdAt | date:'d MMM, h:mm a' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="card" style="overflow:hidden;">
                <div style="padding:16px 20px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;">
                  <h3 style="margin:0;font-size:1rem;font-weight:700;">Open Repairs</h3>
                  <button class="btn btn-ghost btn-sm" (click)="activeTab.set('repairs')">View all</button>
                </div>
                <table class="table">
                  <thead><tr><th>Device</th><th>Priority</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    @for (r of repairs().slice(0,6); track r.id) {
                      <tr>
                        <td>
                          <div style="font-weight:600;font-size:.875rem;">{{ r.deviceModel }}</div>
                          <div style="font-size:.75rem;color:#94a3b8;">{{ r.requestNumber }}</div>
                        </td>
                        <td><span class="chip" [class]="'chip-' + r.priority">{{ r.priority }}</span></td>
                        <td><span class="chip" [class]="'chip-' + r.status" style="font-size:.7rem;">{{ r.status }}</span></td>
                        <td style="color:#94a3b8;font-size:.78rem;">{{ r.createdAt | date:'d MMM' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          } @else {
            <!-- Skeleton loading -->
            <div class="grid-4" style="margin-bottom:24px;">
              @for (i of [1,2,3,4]; track i) {
                <div class="card" style="padding:20px;"><div class="skeleton skeleton-card"></div></div>
              }
            </div>
          }
        </div>
      }

      <!-- ══ USERS ══════════════════════════════════════════ -->
      @if (activeTab() === 'users') {
        <div class="fade-up">
          <div class="flex justify-between items-center" style="margin-bottom:20px;">
            <h1 style="margin:0;font-size:1.5rem;font-weight:800;">User Management</h1>
            <button class="btn btn-primary btn-sm" (click)="openCreateUser()">
              <span class="i sm">person_add</span> Add User
            </button>
          </div>

          <!-- Filters -->
          <div class="card" style="padding:16px 20px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <div class="input-icon-wrap" style="flex:1;min-width:200px;">
              <span class="i">search</span>
              <input class="input" style="padding-left:40px;" placeholder="Search by name, email, phone..." [(ngModel)]="userSearch" (input)="loadUsers()">
            </div>
            <select class="select" style="width:auto;" [(ngModel)]="userRoleFilter" (change)="loadUsers()">
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="ADMIN">Admin</option>
              <option value="STAFF">Staff</option>
              <option value="TECHNICIAN">Technician</option>
              <option value="TRAINER">Trainer</option>
              <option value="USER">User</option>
            </select>
            <select class="select" style="width:auto;" [(ngModel)]="userStatusFilter" (change)="loadUsers()">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="BANNED">Banned</option>
            </select>
          </div>

          <div class="card" style="overflow:hidden;">
            <table class="table">
              <thead>
                <tr>
                  <th>User</th><th>Contact</th><th>Role</th><th>Status</th>
                  <th>Verified</th><th>Last Login</th><th>Joined</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (u of users(); track u.id) {
                  <tr>
                    <td>
                      <div class="flex items-center gap-3">
                        <div class="avatar sm">{{ u.fullName.charAt(0) }}</div>
                        <div>
                          <div style="font-weight:600;font-size:.875rem;">{{ u.fullName }}</div>
                          <div style="font-size:.75rem;color:#94a3b8;">ID: {{ u.id.slice(0,8) }}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style="font-size:.82rem;">{{ u.email }}</div>
                      <div style="font-size:.75rem;color:#94a3b8;">{{ u.phone || '—' }}</div>
                    </td>
                    <td><span class="badge" [class]="u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' ? 'badge-brand' : u.role === 'STAFF' || u.role === 'TECHNICIAN' ? 'badge-purple' : 'badge-slate'">{{ u.role }}</span></td>
                    <td><span class="chip" [class]="'chip-' + u.status">{{ u.status }}</span></td>
                    <td>
                      @if (u.emailVerified) { <span class="i f sm" style="color:var(--success);" data-tooltip="Email verified">verified</span> }
                      @else { <span class="i sm" style="color:#94a3b8;" data-tooltip="Not verified">cancel</span> }
                    </td>
                    <td style="font-size:.78rem;color:#94a3b8;">{{ u.lastLoginAt ? (u.lastLoginAt | date:'d MMM, HH:mm') : 'Never' }}</td>
                    <td style="font-size:.78rem;color:#94a3b8;">{{ u.createdAt | date:'d MMM yyyy' }}</td>
                    <td>
                      <div class="flex gap-1">
                        <button class="btn btn-ghost btn-icon btn-sm" (click)="viewUser(u)" data-tooltip="View Details">
                          <span class="i sm">visibility</span>
                        </button>
                        <button class="btn btn-ghost btn-icon btn-sm" (click)="editUser(u)" data-tooltip="Edit User">
                          <span class="i sm">edit</span>
                        </button>
                        @if (u.status === 'ACTIVE') {
                          <button class="btn btn-ghost btn-icon btn-sm" (click)="disableUser(u.id)" data-tooltip="Suspend User" style="color:var(--error);">
                            <span class="i sm">block</span>
                          </button>
                        } @else {
                          <button class="btn btn-ghost btn-icon btn-sm" (click)="enableUser(u.id)" data-tooltip="Activate User" style="color:var(--success);">
                            <span class="i sm">check_circle</span>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
                @if (users().length === 0) {
                  <tr><td colspan="8">
                    <div class="empty-state"><span class="i">group</span><h3>No users found</h3><p>Try adjusting your filters</p></div>
                  </td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ══ ORDERS ══════════════════════════════════════════ -->
      @if (activeTab() === 'orders') {
        <div class="fade-up">
          <div class="flex justify-between items-center" style="margin-bottom:20px;">
            <h1 style="margin:0;font-size:1.5rem;font-weight:800;">Order Management</h1>
          </div>
          <div class="card" style="padding:16px 20px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <div class="input-icon-wrap" style="flex:1;min-width:200px;">
              <span class="i">search</span>
              <input class="input" style="padding-left:40px;" placeholder="Search order number..." [(ngModel)]="orderSearch" (input)="loadOrders()">
            </div>
            <select class="select" style="width:auto;" [(ngModel)]="orderStatusFilter" (change)="loadOrders()">
              <option value="">All Status</option>
              @for (s of orderStatuses; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
          <div class="card" style="overflow:hidden;">
            <table class="table">
              <thead><tr><th>Order #</th><th>Status</th><th>Amount</th><th>Items</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                @for (o of orders(); track o.id) {
                  <tr>
                    <td style="font-family:monospace;font-weight:700;font-size:.82rem;color:var(--brand-600);">{{ o.orderNumber }}</td>
                    <td><span class="chip" [class]="'chip-' + o.status">{{ o.status }}</span></td>
                    <td style="font-weight:700;">{{ o.totalAmount | currency:'INR':'₹':'1.0-0' }}</td>
                    <td style="color:#94a3b8;font-size:.82rem;">{{ o.items.length || 0 }} items</td>
                    <td style="color:#94a3b8;font-size:.8rem;">{{ o.createdAt | date:'d MMM yyyy, HH:mm' }}</td>
                    <td>
                      <div class="flex gap-1">
                        <button class="btn btn-ghost btn-icon btn-sm" (click)="openOrderModal(o)" data-tooltip="Update Status"><span class="i sm">edit</span></button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-tooltip="Download Invoice" style="color:var(--success);"><span class="i sm">receipt_long</span></button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ══ PAYMENTS ══════════════════════════════════════════ -->
      @if (activeTab() === 'payments') {
        <div class="fade-up">
          <h1 style="margin:0 0 20px;font-size:1.5rem;font-weight:800;">Payment Transactions</h1>

          <!-- ── Summary cards ─────────────────────────────────── -->
          @if (metrics(); as m) {
            <div class="grid-4" style="margin-bottom:24px;">
              <div class="metric-card brand">
                <div class="metric-icon" style="background:#ede9fe;"><span class="i">payments</span></div>
                <div class="metric-body">
                  <div class="metric-label">Total Revenue</div>
                  <div class="metric-val">{{ m.totalRevenue | currency:'INR':'₹':'1.0-0' }}</div>
                  <div class="metric-sub">all time</div>
                </div>
              </div>
              <div class="metric-card green">
                <div class="metric-icon" style="background:#dcfce7;"><span class="i">credit_card</span></div>
                <div class="metric-body">
                  <div class="metric-label">Online Payments</div>
                  <div class="metric-val">{{ onlinePaymentsTotal() | currency:'INR':'₹':'1.0-0' }}</div>
                  <div class="metric-sub">{{ onlinePaymentsCount() }} transactions</div>
                </div>
              </div>
              <div class="metric-card orange">
                <div class="metric-icon" style="background:#fff7ed;"><span class="i">local_atm</span></div>
                <div class="metric-body">
                  <div class="metric-label">Offline / Cash</div>
                  <div class="metric-val">{{ offlinePaymentsTotal() | currency:'INR':'₹':'1.0-0' }}</div>
                  <div class="metric-sub">{{ offlinePaymentsCount() }} transactions</div>
                </div>
              </div>
              <div class="metric-card blue">
                <div class="metric-icon" style="background:#eff6ff;"><span class="i">today</span></div>
                <div class="metric-body">
                  <div class="metric-label">Today's Revenue</div>
                  <div class="metric-val">₹{{ (+m.todayRevenue || 0) | number:'1.0-0' }}</div>
                  <div class="metric-sub">{{ m.paidOrders }} paid orders</div>
                </div>
              </div>
            </div>
          }

          <!-- ── Filter bar ──────────────────────────────────── -->
          <div class="card" style="padding:12px 16px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <div class="input-icon-wrap" style="flex:1;min-width:200px;">
              <span class="i">search</span>
              <input class="input" style="padding-left:40px;" placeholder="Search by name, email, payment ID…" [(ngModel)]="paymentSearch">
            </div>
            <select class="select" style="width:auto;" [(ngModel)]="paymentSourceFilter">
              <option value="">All Types</option>
              <option value="ONLINE">Online (Razorpay)</option>
              <option value="OFFLINE">Offline / Cash</option>
            </select>
            <select class="select" style="width:auto;" [(ngModel)]="paymentStatusFilter">
              <option value="">All Status</option>
              <option value="PAID">Paid</option>
              <option value="CREATED">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>

          <!-- ── Transactions table ──────────────────────────── -->
          <div class="card" style="overflow:hidden;">
            <div style="padding:16px 20px;border-bottom:1px solid #f1f5f9;font-weight:700;font-size:.95rem;">
              Transactions
            </div>
            <table class="table">
              <thead><tr><th>Payment</th><th>Type</th><th>Customer</th><th>Target</th><th>Status</th><th>Amount</th><th>Date</th></tr></thead>
              <tbody>
                @for (p of filteredPayments(); track p.id) {
                  <tr>
                    <td style="font-family:monospace;font-weight:600;font-size:.74rem;color:var(--brand-600);">
                      {{ p.razorpayOrderId?.startsWith('OFFLINE') ? '— Cash —' : p.razorpayOrderId }}
                    </td>
                    <td>
                      @if (p.razorpayOrderId?.startsWith('OFFLINE')) {
                        <span class="badge" style="background:#fff7ed;color:#c2410c;">Offline</span>
                      } @else {
                        <span class="badge" style="background:#f0fdf4;color:#15803d;">Online</span>
                      }
                    </td>
                    <td>
                      <div style="font-weight:600;font-size:.84rem;">{{ p.userName || 'Customer' }}</div>
                      <div style="font-size:.72rem;color:#94a3b8;">{{ p.userEmail }}</div>
                    </td>
                    <td><span class="badge badge-slate">{{ p.targetType }}</span></td>
                    <td><span class="chip" [class]="'chip-' + p.status">{{ p.status }}</span></td>
                    <td style="font-weight:700;color:var(--success);">{{ p.amount | currency:'INR':'₹':'1.0-0' }}</td>
                    <td style="color:#94a3b8;font-size:.8rem;">{{ p.createdAt | date:'d MMM yyyy, HH:mm' }}</td>
                  </tr>
                }
                @if (!filteredPayments().length) {
                  <tr><td colspan="7" style="text-align:center;padding:32px;color:#94a3b8;">No transactions found</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ══ REPAIRS ══════════════════════════════════════════ -->
      @if (activeTab() === 'repairs') {
        <div class="fade-up">
          <div class="flex justify-between items-center" style="margin-bottom:20px;">
            <h1 style="margin:0;font-size:1.5rem;font-weight:800;">Repair Management</h1>
          </div>
          <div class="card" style="padding:16px 20px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <div class="input-icon-wrap" style="flex:1;min-width:200px;">
              <span class="i">search</span>
              <input class="input" style="padding-left:40px;" placeholder="Search device, request #..." [(ngModel)]="repairSearch" (input)="loadRepairs()">
            </div>
            <select class="select" style="width:auto;" [(ngModel)]="repairStatusFilter" (change)="loadRepairs()">
              <option value="">All Status</option>
              @for (s of repairStatuses; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
          <div class="card" style="overflow:hidden;">
            <table class="table">
              <thead><tr><th>Request #</th><th>Device</th><th>Issues</th><th>Priority</th><th>Status</th><th>Est. Cost</th><th>Technician</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                @for (r of repairs(); track r.id) {
                  <tr>
                    <td style="font-family:monospace;font-weight:600;font-size:.78rem;color:var(--brand-600);">{{ r.requestNumber }}</td>
                    <td>
                      <div style="font-weight:600;font-size:.875rem;">{{ r.deviceModel }}</div>
                      <div style="font-size:.72rem;color:#94a3b8;">{{ r.deviceCategory }}</div>
                    </td>
                    <td>
                      <div class="flex flex-wrap gap-1">
                        @for (issue of r.issueTypes.slice(0,2); track issue) {
                          <span class="badge badge-slate" style="font-size:.65rem;">{{ issue }}</span>
                        }
                      </div>
                    </td>
                    <td><span class="chip" [class]="'chip-' + r.priority">{{ r.priority }}</span></td>
                    <td><span class="chip" [class]="'chip-' + r.status" style="font-size:.72rem;">{{ r.status }}</span></td>
                    <td style="font-weight:700;">{{ r.estimatedCost ? (r.estimatedCost | currency:'INR':'₹':'1.0-0') : '—' }}</td>
                    <td style="font-size:.82rem;">{{ r.technicianName || '—' }}</td>
                    <td style="color:#94a3b8;font-size:.78rem;">{{ r.createdAt | date:'d MMM' }}</td>
                    <td>
                      <button class="btn btn-ghost btn-icon btn-sm" (click)="openRepairDetail(r)" data-tooltip="View Details">
                        <span class="i sm">visibility</span>
                      </button>
                      <button class="btn btn-ghost btn-icon btn-sm" (click)="openRepairModal(r)" data-tooltip="Update Repair">
                        <span class="i sm">edit</span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ══ INQUIRIES ══════════════════════════════════════════ -->
      @if (activeTab() === 'inquiries') {
        <div class="fade-up">
          <div class="flex items-center gap-3" style="margin-bottom:20px;flex-wrap:wrap;">
            <div>
              <h1 style="margin:0 0 2px;font-size:1.5rem;font-weight:800;">Contact Inquiries</h1>
              <p style="margin:0;font-size:.82rem;color:#94a3b8;">All incoming inquiries from the Contact page</p>
            </div>
            <div style="margin-left:auto;display:flex;gap:10px;">
              <select class="select" style="width:auto;" [(ngModel)]="inquiryFilter">
                <option value="all">All</option>
                <option value="unresolved">Unresolved</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          <!-- Stats row -->
          <div class="grid-3" style="margin-bottom:20px;gap:14px;">
            <div class="card p-3" style="border-left:4px solid var(--c-error);">
              <div style="font-size:.7rem;text-transform:uppercase;font-weight:700;color:#94a3b8;">Unresolved</div>
              <div style="font-size:1.6rem;font-weight:900;color:var(--c-error);">{{ unresolvedInquiryCount() }}</div>
            </div>
            <div class="card p-3" style="border-left:4px solid var(--c-success);">
              <div style="font-size:.7rem;text-transform:uppercase;font-weight:700;color:#94a3b8;">Resolved</div>
              <div style="font-size:1.6rem;font-weight:900;color:var(--c-success);">{{ resolvedInquiryCount() }}</div>
            </div>
            <div class="card p-3" style="border-left:4px solid var(--c-brand);">
              <div style="font-size:.7rem;text-transform:uppercase;font-weight:700;color:#94a3b8;">Total</div>
              <div style="font-size:1.6rem;font-weight:900;color:var(--c-ink-900);">{{ inquiries().length }}</div>
            </div>
          </div>

          <!-- Inquiry cards -->
          <div style="display:flex;flex-direction:column;gap:14px;">
            @for (q of filteredInquiries(); track q.id) {
              <div class="card" [style.border-left]="q.resolved ? '4px solid var(--c-success)' : '4px solid var(--c-error)'"
                style="padding:18px 20px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:.92rem;">{{ q.name }}</strong>
                      <span class="chip" [class]="q.resolved ? 'chip-ACTIVE' : 'chip-SUSPENDED'" style="font-size:.65rem;">
                        {{ q.resolved ? 'Resolved' : 'Open' }}
                      </span>
                      @if (!q.read) {
                        <span style="background:#fef08a;color:#854d0e;font-size:.65rem;font-weight:700;padding:2px 7px;border-radius:10px;">NEW</span>
                      }
                    </div>
                    <div style="font-size:.78rem;color:#64748b;margin-top:3px;">
                      {{ q.email }} @if (q.phone) { · {{ q.phone }} }
                      · {{ q.createdAt | date:'d MMM yyyy, h:mm a' }}
                    </div>
                  </div>
                  <div style="display:flex;gap:8px;">
                    @if (!q.resolved) {
                      <button class="btn btn-outline btn-sm" (click)="openInquiryReply(q)">
                        <span class="i xs">reply</span> Reply
                      </button>
                      <button class="btn btn-ghost btn-sm" (click)="markInquiryResolved(q.id)">
                        <span class="i xs">check_circle</span> Resolve
                      </button>
                    }
                  </div>
                </div>
                <div style="margin-top:10px;padding:10px 14px;background:#f8fafc;border-radius:8px;">
                  <div style="font-size:.72rem;font-weight:700;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">{{ q.subject }}</div>
                  <p style="margin:0;font-size:.85rem;color:#334155;line-height:1.6;white-space:pre-wrap;">{{ q.message }}</p>
                </div>
                @if (q.replyText) {
                  <div style="margin-top:10px;padding:10px 14px;background:#f0fdf4;border-left:3px solid var(--c-success);border-radius:0 8px 8px 0;">
                    <div style="font-size:.72rem;font-weight:700;color:#16a34a;margin-bottom:4px;">Your Reply · {{ q.repliedAt | date:'d MMM yyyy' }}</div>
                    <p style="margin:0;font-size:.84rem;color:#166534;white-space:pre-wrap;">{{ q.replyText }}</p>
                  </div>
                }
              </div>
            }
            @if (filteredInquiries().length === 0) {
              <div class="card" style="padding:48px;text-align:center;color:#94a3b8;">
                <span class="i" style="font-size:2.5rem;display:block;margin-bottom:12px;">mark_email_read</span>
                No {{ inquiryFilter === 'unresolved' ? 'unresolved' : inquiryFilter === 'resolved' ? 'resolved' : '' }} inquiries found.
              </div>
            }
          </div>
        </div>
      }

      <!-- ══ INQUIRY REPLY MODAL ═══════════════════════════════════ -->
      @if (replyingInquiry()) {
        <div class="modal-overlay" (click)="replyingInquiry.set(null)">
          <div class="modal bounce-in" style="max-width:520px;" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <h3 style="margin:0;font-size:1rem;font-weight:700;">Reply to {{ replyingInquiry()!.name }}</h3>
                <div style="font-size:.75rem;color:#94a3b8;">{{ replyingInquiry()!.email }}</div>
              </div>
              <button class="btn btn-ghost btn-icon btn-sm" (click)="replyingInquiry.set(null)"><span class="i sm">close</span></button>
            </div>
            <div class="modal-body">
              <div style="padding:12px;background:#f8fafc;border-radius:8px;margin-bottom:14px;font-size:.83rem;color:#334155;">
                <strong>Subject:</strong> {{ replyingInquiry()!.subject }}<br>
                <span style="color:#64748b;">{{ replyingInquiry()!.message }}</span>
              </div>
              <div class="field">
                <label class="label">Your Reply</label>
                <textarea class="input" [(ngModel)]="inquiryReplyText" rows="5"
                  placeholder="Type your reply to {{ replyingInquiry()!.name }}…" style="resize:vertical;"></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-sm" (click)="replyingInquiry.set(null)">Cancel</button>
              <button class="btn btn-primary btn-sm" (click)="sendInquiryReply()" [disabled]="!inquiryReplyText.trim() || sendingReply()">
                @if (sendingReply()) { <div class="spinner white sm"></div> } @else { <span class="i sm">send</span> }
                Send Reply
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ══ PRODUCTS ══════════════════════════════════════════ -->
      @if (activeTab() === 'products') {
        <div class="fade-up">
          <app-admin-products></app-admin-products>
        </div>
      }

      <!-- ══ OFFLINE ENROLL ════════════════════════════════════ -->
      @if (activeTab() === 'offline-enroll') {
        <div class="section-wrap">
          <div class="section-head">
            <h2 class="section-title"><span class="i sm">how_to_reg</span>Offline / Walk-in Enrollment</h2>
            <p class="section-sub">Add a student manually and record cash or offline payment</p>
          </div>
          <app-offline-enroll></app-offline-enroll>
        </div>
      }

      <!-- ══ COURSES ══════════════════════════════════════════ -->
      @if (activeTab() === 'courses') {
        <div class="fade-up">
          <app-admin-courses></app-admin-courses>
        </div>
      }

      <!-- ══ CONTENT EDITOR ══════════════════════════════════ -->
      @if (activeTab() === 'content') {
        <div class="fade-up">
          <h1 style="margin:0 0 6px;font-size:1.5rem;font-weight:800;">Content Management</h1>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:.875rem;">Changes are saved instantly and reflect on public pages in real-time.</p>

          <div class="grid-2">
            @for (section of contentSections; track section.title) {
              <div class="card" style="padding:24px;">
                <div class="flex items-center gap-3" style="margin-bottom:16px;">
                  <div class="icon-box brand" style="width:36px;height:36px;"><span class="i sm">{{ section.icon }}</span></div>
                  <h3 style="margin:0;font-size:.95rem;font-weight:700;">{{ section.title }}</h3>
                </div>
                <div style="display:flex;flex-direction:column;gap:10px;">
                  @for (field of section.fields; track field.key) {
                    <div class="field">
                      <label class="label">{{ field.label }}</label>
                      <input class="input" [value]="contentSettings()[field.key] || ''"
                             (blur)="saveContent(field.key, $any($event.target).value)"
                             [placeholder]="field.placeholder">
                      @if (field.media) {
                        <label style="display:inline-flex;align-items:center;gap:5px;margin-top:8px;padding:6px 12px;border:1px solid #e2e8f0;border-radius:var(--r-xs);cursor:pointer;font-size:.78rem;background:#f8fafc;position:relative;overflow:hidden;">
                          <span class="i xs">upload_file</span> Upload Media
                          <input type="file" accept="image/*,video/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;" (change)="uploadContentMedia($event, field.key)">
                        </label>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- ══ SETTINGS ══════════════════════════════════════════ -->
      @if (activeTab() === 'settings') {
        <div class="fade-up">
          <h1 style="margin:0 0 20px;font-size:1.5rem;font-weight:800;">System Settings</h1>
          <div class="grid-2">
            <div class="card" style="padding:24px;">
              <h2 style="margin:0 0 16px;font-size:1rem;font-weight:700;">Add / Update Setting</h2>
              <form [formGroup]="settingForm" (ngSubmit)="saveSetting()" style="display:flex;flex-direction:column;gap:12px;">
                <div class="field"><label class="label">Key *</label><input class="input" formControlName="key" placeholder="e.g. contact.phone.primary"></div>
                <div class="field"><label class="label">Value *</label><input class="input" formControlName="value"></div>
                <div class="field"><label class="label">Visibility</label>
                  <select class="select" formControlName="publicSetting">
                    <option [ngValue]="true">Public (shown on frontend)</option>
                    <option [ngValue]="false">Internal only</option>
                  </select>
                </div>
                <button class="btn btn-primary" [disabled]="settingForm.invalid"><span class="i sm">save</span> Save Setting</button>
              </form>
            </div>
            <div class="card" style="padding:24px;">
              <h2 style="margin:0 0 16px;font-size:1rem;font-weight:700;">About This Platform</h2>
              <div style="display:flex;flex-direction:column;gap:10px;font-size:.875rem;">
                @for (info of platformInfo; track info.label) {
                  <div class="flex justify-between" style="padding:10px 0;border-bottom:1px solid #f8fafc;">
                    <span style="color:#94a3b8;">{{ info.label }}</span>
                    <span style="font-weight:600;color:#374151;">{{ info.value }}</span>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ══ AUDIT ══════════════════════════════════════════ -->
      @if (activeTab() === 'audit') {
        <div class="fade-up">
          <h1 style="margin:0 0 20px;font-size:1.5rem;font-weight:800;">Audit Trail</h1>
          <div class="card" style="overflow:hidden;">
            <table class="table">
              <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>Detail</th></tr></thead>
              <tbody>
                @for (log of auditLogs(); track log.id) {
                  <tr>
                    <td style="font-size:.78rem;white-space:nowrap;color:#94a3b8;">{{ log.createdAt | date:'d MMM, HH:mm:ss' }}</td>
                    <td style="font-weight:600;font-size:.875rem;">{{ log.actor }}</td>
                    <td><span class="badge badge-brand" style="font-size:.65rem;">{{ log.action }}</span></td>
                    <td style="font-size:.82rem;color:#64748b;">{{ log.entityType }}</td>
                    <td style="font-family:monospace;font-size:.72rem;color:#94a3b8;" class="truncate" style="max-width:100px;">{{ log.entityId || '—' }}</td>
                    <td style="font-size:.8rem;color:#64748b;" class="truncate" style="max-width:150px;">{{ log.detail || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (activeTab() === 'visitors') {
        <div class="fade-up">
          <div class="flex items-center justify-between mb-6 stack-mobile gap-3">
            <div>
              <h1 style="margin:0;font-size:1.5rem;font-weight:800;">Website Visitors</h1>
              <p style="color:#64748b;font-size:.85rem;margin:4px 0 0;">Anonymous visitor tracking — IP hashed for privacy.</p>
            </div>
            <div class="flex gap-2 items-center">
              <select class="select" style="font-size:.82rem;padding:6px 10px;" [(ngModel)]="visitorDaysValue" (change)="onVisitorDaysChange($event)">
                <option value="7">Last 7 days</option>
                <option value="30" selected>Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
              <button class="btn btn-outline btn-sm" (click)="loadVisitorStats()">
                <span class="i sm" [style.animation]="visitorLoading() ? 'spin .7s linear infinite' : 'none'">refresh</span>
              </button>
            </div>
          </div>

          @if (visitorLoading() && !visitorStats()) {
            <div style="text-align:center;padding:60px;color:#94a3b8;">
              <span class="i xl" style="font-size:3rem;display:block;margin-bottom:12px;animation:spin .7s linear infinite;">sync</span>
              Loading visitor data…
            </div>
          }
          @if (visitorStats(); as v) {
            <!-- KPI row -->
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:24px;" class="grid-2-mobile">
              <div class="card p-5 text-center" style="border-top:3px solid var(--brand-600);">
                <div style="font-size:2rem;font-weight:900;color:var(--brand-600);">{{ v.totalVisits.toLocaleString() }}</div>
                <div style="font-size:.75rem;color:#64748b;margin-top:4px;">Total Visits</div>
              </div>
              <div class="card p-5 text-center" style="border-top:3px solid #22c55e;">
                <div style="font-size:2rem;font-weight:900;color:#22c55e;">{{ v.todayVisits.toLocaleString() }}</div>
                <div style="font-size:.75rem;color:#64748b;margin-top:4px;">Today's Visits</div>
              </div>
              <div class="card p-5 text-center" style="border-top:3px solid #a855f7;">
                <div style="font-size:2rem;font-weight:900;color:#a855f7;">{{ v.uniqueSessions.toLocaleString() }}</div>
                <div style="font-size:.75rem;color:#64748b;margin-top:4px;">Unique Sessions</div>
              </div>
              <div class="card p-5 text-center" style="border-top:3px solid var(--warning);">
                <div style="font-size:2rem;font-weight:900;color:var(--warning);">{{ v.byDevice[0]?.device || '—' }}</div>
                <div style="font-size:.75rem;color:#64748b;margin-top:4px;">Top Device</div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;" class="stack-mobile">
              <!-- Top pages -->
              <div class="card" style="padding:20px;">
                <h3 style="font-size:.9rem;font-weight:700;margin-bottom:14px;color:#0f172a;">Top Pages</h3>
                @for (p of v.topPages; track p.page) {
                  <div class="flex justify-between items-center py-2" style="border-bottom:1px solid #f1f5f9;font-size:.82rem;">
                    <span style="color:#374151;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px;">{{ p.page }}</span>
                    <span style="font-weight:700;color:var(--brand-600);flex-shrink:0;margin-left:8px;">{{ p.visits }}</span>
                  </div>
                }
                @if (v.topPages.length === 0) {
                  <div style="color:#94a3b8;font-size:.82rem;text-align:center;padding:20px 0;">No data yet</div>
                }
              </div>

              <!-- Browser & OS -->
              <div class="card" style="padding:20px;">
                <h3 style="font-size:.9rem;font-weight:700;margin-bottom:14px;color:#0f172a;">Browser Distribution</h3>
                @for (b of v.byBrowser; track b.browser) {
                  <div class="flex justify-between items-center mb-3">
                    <span style="font-size:.82rem;color:#374151;">{{ b.browser }}</span>
                    <div class="flex items-center gap-2">
                      <div style="width:80px;height:6px;background:#f1f5f9;border-radius:3px;overflow:hidden;">
                        <div [style.width]="browserPct(v, b.count) + '%'" style="height:100%;background:var(--brand-600);border-radius:3px;transition:width .5s ease;"></div>
                      </div>
                      <span style="font-size:.75rem;font-weight:700;color:#0f172a;min-width:28px;text-align:right;">{{ b.count }}</span>
                    </div>
                  </div>
                }
                <h3 style="font-size:.9rem;font-weight:700;margin:14px 0;color:#0f172a;">Device Type</h3>
                @for (d of v.byDevice; track d.device) {
                  <div class="flex justify-between items-center mb-2">
                    <div class="flex items-center gap-2">
                      <span class="i xs" style="color:var(--brand-600);">
                        {{ d.device === 'MOBILE' ? 'smartphone' : d.device === 'TABLET' ? 'tablet' : 'computer' }}
                      </span>
                      <span style="font-size:.82rem;color:#374151;">{{ d.device }}</span>
                    </div>
                    <span style="font-size:.82rem;font-weight:700;color:#0f172a;">{{ d.count }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- OS + Country -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;" class="stack-mobile">
              <div class="card" style="padding:20px;">
                <h3 style="font-size:.9rem;font-weight:700;margin-bottom:14px;">Operating System</h3>
                @for (o of v.byOs; track o.os) {
                  <div class="flex justify-between items-center py-2" style="border-bottom:1px solid #f1f5f9;font-size:.82rem;">
                    <span style="color:#374151;">{{ o.os }}</span>
                    <span style="font-weight:700;color:#0f172a;">{{ o.count }}</span>
                  </div>
                }
              </div>
              <div class="card" style="padding:20px;">
                <h3 style="font-size:.9rem;font-weight:700;margin-bottom:14px;">Top Countries</h3>
                @for (c of v.byCountry; track c.country) {
                  <div class="flex justify-between items-center py-2" style="border-bottom:1px solid #f1f5f9;font-size:.82rem;">
                    <span style="color:#374151;">{{ c.country }}</span>
                    <span style="font-weight:700;color:#0f172a;">{{ c.count }}</span>
                  </div>
                }
                @if (v.byCountry.length === 0) {
                  <div style="color:#94a3b8;font-size:.82rem;text-align:center;padding:20px 0;">No geo data available</div>
                }
              </div>
            </div>

            <!-- Daily trend bar chart -->
            <div class="card" style="padding:20px;margin-top:16px;">
              <h3 style="font-size:.9rem;font-weight:700;margin-bottom:16px;">Daily Visits Trend</h3>
              <div style="display:flex;align-items:flex-end;gap:3px;height:80px;">
                @for (day of v.daily; track day.date) {
                  <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;">
                    <div [style.height]="dailyBarH(v.daily, day.count) + 'px'"
                         style="width:100%;background:var(--brand-600);border-radius:3px 3px 0 0;transition:height .4s ease;min-height:2px;"
                         [title]="day.date + ': ' + day.count + ' visits'">
                    </div>
                  </div>
                }
              </div>
              <div class="flex justify-between" style="margin-top:6px;">
                <span style="font-size:.65rem;color:#94a3b8;">{{ v.daily[0]?.date | date:'MMM d' }}</span>
                <span style="font-size:.65rem;color:#94a3b8;">{{ v.daily[v.daily.length-1]?.date | date:'MMM d' }}</span>
              </div>
            </div>

          } @else {
            <div class="card" style="padding:48px;text-align:center;color:#94a3b8;">
              <span class="i xl" style="font-size:3rem;display:block;margin-bottom:12px;opacity:.3;">analytics</span>
              <p>No visitor data yet. Data is collected as visitors browse the site.</p>
            </div>
          }
        </div>
      }


      @if (activeTab() === 'gallery') {
        <div class="fade-up">
          <div class="flex items-center justify-between" style="margin-bottom:20px;">
            <h1 style="margin:0;font-size:1.5rem;font-weight:800;">Gallery Management</h1>
            <button class="btn btn-primary btn-sm" (click)="showGalleryForm.set(true)">
              <span class="i sm">add</span> Add Item
            </button>
          </div>

          <!-- Add/Edit form -->
          @if (showGalleryForm()) {
            <div class="card" style="padding:20px;margin-bottom:20px;background:#f8fafc;">
              <h3 style="font-size:.95rem;font-weight:700;margin-bottom:16px;">{{ editingGalleryItem() ? 'Edit Gallery Item' : 'Add New Gallery Item' }}</h3>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;" class="stack-mobile">
                <div class="field">
                  <label class="label">Title *</label>
                  <input class="input" [(ngModel)]="galleryForm.title" placeholder="e.g. iPhone Screen Repair">
                </div>
                <div class="field">
                  <label class="label">Category *</label>
                  <input class="input" [(ngModel)]="galleryForm.category" placeholder="e.g. Repair, Training, Accessories">
                </div>
                <div class="field" style="grid-column:1/-1;">
                  <label class="label">Media URL *</label>
                  <div class="flex gap-2">
                    <input class="input" [(ngModel)]="galleryForm.url" placeholder="https://... or /api/files/...">
                    <div style="display:flex;gap:6px;">
                      <!-- File/Gallery upload -->
                      <label class="btn btn-outline btn-sm" style="cursor:pointer;white-space:nowrap;position:relative;overflow:hidden;">
                        @if (uploadingMedia()) {
                          <span style="width:14px;height:14px;border:2px solid var(--ink-500);border-top-color:transparent;border-radius:50%;animation:spin .7s linear infinite;display:inline-block;"></span>
                          Uploading…
                        } @else {
                          <span class="i xs">upload_file</span> Upload File
                        }
                        <input type="file" accept="image/*,video/*"
                          style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;"
                          (change)="uploadGalleryMedia($event)"
                          [disabled]="uploadingMedia()">
                      </label>
                      <!-- Camera capture -->
                      <button type="button" class="btn btn-outline btn-sm" title="Take photo with camera"
                        style="cursor:pointer;white-space:nowrap;"
                        (click)="cameraInput.click()" [disabled]="uploadingMedia()">
                        <span class="i xs">photo_camera</span>
                      </button>
                      <input #cameraInput type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null"
                        style="display:none;"
                        (change)="uploadGalleryMedia($event)">
                    </div>
                  </div>
                  <!-- Live preview after upload -->
                  @if (galleryForm.url) {
                    <div style="margin-top:10px;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;max-height:180px;background:#f8fafc;display:flex;align-items:center;justify-content:center;position:relative;">
                      @if (galleryForm.mediaType === 'VIDEO') {
                        <video [src]="galleryForm.url" controls muted style="max-width:100%;max-height:180px;display:block;"></video>
                      } @else {
                        <img [src]="resolveUrl(galleryForm.url)" alt="Preview" style="max-width:100%;max-height:180px;object-fit:contain;display:block;">
                      }
                      <div style="position:absolute;top:6px;left:6px;background:rgba(22,163,74,.9);color:#fff;border-radius:6px;padding:2px 8px;font-size:.65rem;font-weight:800;">
                        <span class="i xs" style="vertical-align:middle;">check_circle</span> Uploaded
                      </div>
                    </div>
                  }
                </div>
                <div class="field">
                  <label class="label">Thumbnail URL</label>
                  <input class="input" [(ngModel)]="galleryForm.thumbnailUrl" placeholder="For videos — poster image URL">
                </div>
                <div class="field">
                  <label class="label">Description</label>
                  <input class="input" [(ngModel)]="galleryForm.description" placeholder="Short caption (optional)">
                </div>
                <div class="field">
                  <label class="label">Type</label>
                  <select class="select" [(ngModel)]="galleryForm.mediaType">
                    <option value="IMAGE">Image</option>
                    <option value="VIDEO">Video</option>
                  </select>
                </div>
                <div class="field">
                  <label class="label">Sort Order</label>
                  <input class="input" type="number" [(ngModel)]="galleryForm.sortOrder" placeholder="0">
                </div>
              </div>
              <div class="flex items-center gap-3 mt-3">
                <label style="display:flex;align-items:center;gap:6px;font-size:.85rem;cursor:pointer;">
                  <input type="checkbox" [(ngModel)]="galleryForm.featured"> Featured item
                </label>
              </div>
              <div class="flex gap-2 mt-4">
                <button class="btn btn-primary btn-sm" (click)="saveGalleryItem()" [disabled]="!galleryForm.title || !galleryForm.url || !galleryForm.category">
                  <span class="i xs">save</span> {{ editingGalleryItem() ? 'Update' : 'Save' }}
                </button>
                <button class="btn btn-outline btn-sm" (click)="cancelGalleryEdit()">Cancel</button>
              </div>
            </div>
          }

          <!-- Gallery grid -->
          @if (galleryLoading()) {
            <div style="text-align:center;padding:40px;color:#94a3b8;">Loading gallery…</div>
          } @else if (galleryItems().length === 0) {
            <div class="card" style="padding:48px;text-align:center;color:#94a3b8;">
              <span class="i xl" style="font-size:3rem;display:block;margin-bottom:12px;opacity:.3;">photo_library</span>
              <p>No gallery items yet. Add your first image or video.</p>
            </div>
          } @else {
            <div class="gallery-admin-grid">
              @for (item of galleryItems(); track item.id) {
                <div class="gallery-admin-card">
                  <div class="gallery-admin-thumb" style="background:#f1f5f9;display:flex;align-items:center;justify-content:center;position:relative;">
                    <img [src]="resolveUrl(item.thumbnailUrl || item.url)" [alt]="item.title"
                      style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;"
                      (error)="asImg($event.target).style.display='none'"
                      (load)="asImg($event.target).style.display='block'">
                    <span class="i xl" style="color:#94a3b8;font-size:2.5rem;z-index:0;">image</span>
                    @if (item.mediaType === 'VIDEO') {
                      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
                        <span class="i md" style="color:#fff;background:rgba(0,0,0,.5);border-radius:50%;padding:4px;">play_arrow</span>
                      </div>
                    }
                  </div>
                  <div class="gallery-admin-actions">
                    <button class="btn btn-white btn-icon" style="box-shadow:var(--sh-sm);" (click)="startEditGallery(item)" title="Edit">
                      <span class="i xs">edit</span>
                    </button>
                    <button class="btn btn-error btn-icon" style="opacity:.85;" (click)="deleteGalleryItem(item.id)" title="Delete">
                      <span class="i xs">delete</span>
                    </button>
                  </div>
                  <div style="padding:8px 10px 10px;">
                    <div style="font-weight:700;font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{{ item.title }}</div>
                    <div class="flex gap-1 mt-1 flex-wrap">
                      <span style="font-size:.65rem;background:#f1f5f9;color:#64748b;border-radius:99px;padding:1px 7px;">{{ item.category }}</span>
                      @if (item.featured) { <span style="font-size:.65rem;background:var(--brand-50);color:var(--brand-600);border-radius:99px;padding:1px 7px;">★ Featured</span> }
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }


    </main>
  </div>

  <!-- ══ ORDER UPDATE MODAL ══════════════════════════════════ -->
  @if (selectedOrder()) {
    <div class="modal-overlay" (click)="selectedOrder.set(null)">
      <div class="modal bounce-in" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3 style="margin:0;font-size:1rem;font-weight:700;">Update Order Status</h3>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="selectedOrder.set(null)"><span class="i sm">close</span></button>
        </div>
        <div class="modal-body">
          <div style="background:#f8fafc;border-radius:var(--radius-sm);padding:12px;margin-bottom:16px;font-size:.875rem;">
            Order: <strong>{{ selectedOrder()!.orderNumber }}</strong> &nbsp;·&nbsp; Amount: <strong>{{ selectedOrder()!.totalAmount | currency:'INR':'₹':'1.0-0' }}</strong>
          </div>
          <div class="field">
            <label class="label">New Status</label>
            <select class="select" [(ngModel)]="orderUpdateData.status">
              @for (s of orderStatuses; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
          <div class="grid-2" style="gap:12px;margin-top:12px;">
            <div class="field"><label class="label">Courier</label><input class="input" [(ngModel)]="orderUpdateData.courierName" placeholder="Blue Dart, Delhivery..."></div>
            <div class="field"><label class="label">Tracking #</label><input class="input" [(ngModel)]="orderUpdateData.trackingNumber" placeholder="AWB / tracking number"></div>
          </div>
          <div class="grid-2" style="gap:12px;margin-top:12px;">
            <div class="field"><label class="label">Tracking URL</label><input class="input" [(ngModel)]="orderUpdateData.trackingUrl" placeholder="https://..."></div>
            <div class="field"><label class="label">Expected Delivery</label><input class="input" type="date" [(ngModel)]="orderUpdateData.estimatedDelivery"></div>
          </div>
          <div class="field" style="margin-top:12px;">
            <label class="label">Customer Message</label>
            <textarea class="textarea" rows="2" [(ngModel)]="orderUpdateData.note" placeholder="This message is emailed to the customer"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary btn-sm" (click)="selectedOrder.set(null)">Cancel</button>
          <button class="btn btn-primary btn-sm" (click)="confirmOrderUpdate()">Update Status</button>
        </div>
      </div>
    </div>
  }

  <!-- ══ USER VIEW / EDIT / CREATE MODAL ══════════════════════ -->
  @if (userModalMode()) {
    <div class="modal-overlay" (click)="closeUserModal()">
      <div class="modal bounce-in" style="max-width:520px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3 style="margin:0;font-size:1rem;font-weight:700;">
            {{ userModalMode() === 'create' ? 'Add User' : userModalMode() === 'edit' ? 'Edit User' : 'User Details' }}
          </h3>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="closeUserModal()"><span class="i sm">close</span></button>
        </div>

        @if (userModalMode() === 'view') {
          @if (!userModalDetail()) {
            <div class="modal-body" style="text-align:center;padding:30px;"><div class="spinner"></div></div>
          } @else {
            <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;font-size:.85rem;">
              <div><strong>{{ userModalDetail()!.fullName }}</strong></div>
              <div>{{ userModalDetail()!.email }} {{ userModalDetail()!.emailVerified ? '✅' : '(unverified)' }}</div>
              <div>{{ userModalDetail()!.phone || '—' }}</div>
              <div class="grid-2" style="gap:8px;">
                <div>Role: <strong>{{ userModalDetail()!.role }}</strong></div>
                <div>Status: <span class="chip" [class]="'chip-' + userModalDetail()!.status">{{ userModalDetail()!.status }}</span></div>
              </div>
              <div>Address: {{ userModalDetail()!.address || '—' }}, {{ userModalDetail()!.city || '' }} {{ userModalDetail()!.state || '' }} {{ userModalDetail()!.pincode || '' }}</div>
              <div style="color:#94a3b8;font-size:.78rem;">Last login: {{ userModalDetail()!.lastLoginAt ? (userModalDetail()!.lastLoginAt | date:'d MMM yyyy, h:mm a') : 'Never' }} · Joined {{ userModalDetail()!.createdAt | date:'d MMM yyyy' }}</div>
              @if (userModalDetail()!.adminNotes) {
                <div><div class="section-label">Admin Notes</div><p style="margin:0;">{{ userModalDetail()!.adminNotes }}</p></div>
              }
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary btn-sm" (click)="closeUserModal()">Close</button>
              <button class="btn btn-primary btn-sm" (click)="switchToEdit()"><span class="i sm">edit</span> Edit</button>
            </div>
          }
        } @else {
          <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;">
            <div class="field"><label class="label">Full Name *</label><input class="input" [(ngModel)]="userModalForm.fullName"></div>
            <div class="field"><label class="label">Email *</label><input class="input" type="email" [(ngModel)]="userModalForm.email" [disabled]="userModalMode()==='edit'"></div>
            <div class="field"><label class="label">Phone</label><input class="input" [(ngModel)]="userModalForm.phone"></div>
            <div class="grid-2" style="gap:12px;">
              <div class="field"><label class="label">Role</label>
                <select class="select" [(ngModel)]="userModalForm.role">
                  <option value="USER">User</option><option value="TECHNICIAN">Technician</option>
                  <option value="TRAINER">Trainer</option><option value="STAFF">Staff</option>
                  <option value="ADMIN">Admin</option><option value="SUPER_ADMIN">Super Admin</option>
                </select>
              </div>
              <div class="field"><label class="label">Status</label>
                <select class="select" [(ngModel)]="userModalForm.status">
                  <option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="BANNED">Banned</option>
                </select>
              </div>
            </div>
            <div class="field"><label class="label">Address</label><input class="input" [(ngModel)]="userModalForm.address"></div>
            <div class="grid-2" style="gap:12px;">
              <div class="field"><label class="label">City</label><input class="input" [(ngModel)]="userModalForm.city"></div>
              <div class="field"><label class="label">State</label><input class="input" [(ngModel)]="userModalForm.state"></div>
            </div>
            <div class="field"><label class="label">Pincode</label><input class="input" [(ngModel)]="userModalForm.pincode"></div>
            @if (userModalMode() === 'create') {
              <div style="font-size:.78rem;color:#94a3b8;">The new user will receive an email to verify their email/mobile number and set their own password.</div>
            }
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary btn-sm" (click)="closeUserModal()" [disabled]="userModalSaving()">Cancel</button>
            <button class="btn btn-primary btn-sm" (click)="saveUserModal()" [disabled]="userModalSaving()">
              @if (userModalSaving()) { <div class="spinner white sm"></div> } @else { <span class="i sm">save</span> }
              {{ userModalMode() === 'create' ? 'Create User' : 'Save Changes' }}
            </button>
          </div>
        }
      </div>
    </div>
  }

  <!-- ══ REPAIR DETAIL MODAL (verify damage/issue from customer-submitted info+photos) ══ -->
  @if (viewingRepair()) {
    <div class="modal-overlay" (click)="viewingRepair.set(null)">
      <div class="modal bounce-in" style="max-width:680px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3 style="margin:0 0 2px;font-size:1rem;font-weight:700;">Repair Request Details</h3>
            <div style="font-size:.78rem;color:#94a3b8;">{{ viewingRepair()!.requestNumber }} · {{ viewingRepair()!.createdAt | date:'d MMM yyyy, h:mm a' }}</div>
          </div>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="viewingRepair.set(null)"><span class="i sm">close</span></button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
          <div>
            <div class="section-label">Submitted By</div>
            <div class="grid-2" style="gap:8px;font-size:.85rem;">
              <div><strong>{{ viewingRepair()!.requesterName || '—' }}</strong></div>
              <div>{{ viewingRepair()!.requesterEmail || '—' }}</div>
              <div>{{ viewingRepair()!.requesterPhone || '—' }}</div>
              <div><span class="chip" [class]="'chip-' + viewingRepair()!.priority">{{ viewingRepair()!.priority }}</span></div>
            </div>
          </div>
          <div>
            <div class="section-label">Device</div>
            <div class="grid-2" style="gap:8px;font-size:.85rem;">
              <div><strong>{{ viewingRepair()!.deviceModel }}</strong> ({{ viewingRepair()!.deviceCategory }})</div>
              <div>Color: {{ viewingRepair()!.deviceColor || '—' }}</div>
              <div>IMEI: {{ viewingRepair()!.imeiNumber || '—' }}</div>
              <div>Serial: {{ viewingRepair()!.serialNumber || '—' }}</div>
            </div>
          </div>
          <div>
            <div class="section-label">Reported Issues</div>
            <div class="flex flex-wrap gap-1">
              @for (issue of viewingRepair()!.issueTypes; track issue) {
                <span class="badge badge-slate" style="font-size:.7rem;">{{ issue }}</span>
              }
            </div>
          </div>
          <div>
            <div class="section-label">Problem Description</div>
            <p style="font-size:.85rem;color:var(--c-ink-700);white-space:pre-wrap;">{{ viewingRepair()!.problemDescription }}</p>
          </div>
          @if (repairDetailImages(viewingRepair()!).length) {
            <div>
              <div class="section-label">Photos Submitted by Customer</div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                @for (img of repairDetailImages(viewingRepair()!); track img) {
                  <a [href]="img | mediaUrl" target="_blank" rel="noopener">
                    <img [src]="img | mediaUrl" alt="Damage photo" style="width:120px;height:120px;object-fit:cover;border-radius:var(--r-md);border:1px solid var(--c-ink-200);">
                  </a>
                }
              </div>
            </div>
          } @else {
            <div style="font-size:.8rem;color:#94a3b8;">No photos were submitted with this request.</div>
          }
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary btn-sm" (click)="viewingRepair.set(null)">Close</button>
          <button class="btn btn-primary btn-sm" (click)="viewingRepair.set(null); openRepairModal(viewingRepair()!)">
            <span class="i sm">edit</span> Update Repair
          </button>
        </div>
      </div>
    </div>
  }

  <!-- ══ REPAIR UPDATE MODAL ══════════════════════════════════ -->
  @if (selectedRepair()) {
    <div class="modal-overlay" (click)="selectedRepair.set(null)">
      <div class="modal bounce-in" style="max-width:560px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3 style="margin:0 0 2px;font-size:1rem;font-weight:700;">Update Repair</h3>
            <div style="font-size:.78rem;color:#94a3b8;">{{ selectedRepair()!.requestNumber }} · {{ selectedRepair()!.deviceModel }}</div>
          </div>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="selectedRepair.set(null)"><span class="i sm">close</span></button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div class="grid-2" style="gap:12px;">
            <div class="field"><label class="label">Status</label>
              <select class="select" [(ngModel)]="repairUpdateData.status">
                @for (s of repairStatuses; track s) { <option [value]="s">{{ s }}</option> }
              </select>
            </div>
            <div class="field"><label class="label">Priority</label>
              <select class="select" [(ngModel)]="repairUpdateData.priority">
                <option value="LOW">Low</option><option value="NORMAL">Normal</option>
                <option value="HIGH">High</option><option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>
          <div class="grid-2" style="gap:12px;">
            <div class="field"><label class="label">Estimated Cost (₹)</label><input class="input" type="number" [(ngModel)]="repairUpdateData.estimatedCost"></div>
            <div class="field"><label class="label">Final Cost (₹)</label><input class="input" type="number" [(ngModel)]="repairUpdateData.finalCost"></div>
          </div>
          <div class="field"><label class="label">Expected Delivery</label><input class="input" [(ngModel)]="repairUpdateData.estimatedDelivery" placeholder="e.g. 3-5 business days"></div>
          <div class="field">
            <label class="label">After Repair Image <span class="caption">(optional)</span></label>
            <div style="display:flex;gap:6px;">
                            <input class="input" [(ngModel)]="repairUpdateData.afterImageUrl" placeholder="/api/files/repairs/...">
                            <label class="btn btn-outline btn-sm" style="cursor:pointer;white-space:nowrap;position:relative;overflow:hidden;">
                              <span class="i xs">photo_camera</span> Photo
                              <input type="file" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;"
                                (change)="uploadRepairImage($event)">
                            </label>
                          </div>
            <div class="flex gap-2 flex-wrap" style="margin-top:8px;">
              <label class="btn btn-outline btn-sm">
                <span class="i sm">upload</span> Upload
                <input type="file" accept="image/*" (change)="uploadRepairAfterImage($event)" style="display:none;">
              </label>
              <label class="btn btn-ghost btn-sm">
                <span class="i sm">photo_camera</span> Capture
                <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" (change)="uploadRepairAfterImage($event)" style="display:none;">
              </label>
            </div>
            @if (repairUpdateData.afterImageUrl) {
              <img [src]="repairUpdateData.afterImageUrl | mediaUrl" alt="After repair" style="width:100%;max-height:180px;object-fit:cover;border-radius:var(--radius-sm);margin-top:10px;border:1px solid #f1f5f9;">
            }
          </div>
          <div class="field"><label class="label">Customer Note <span class="caption">(visible to customer)</span></label><textarea class="textarea" [(ngModel)]="repairUpdateData.note" rows="2"></textarea></div>
          <div class="field"><label class="label">Internal Notes <span class="caption">(admin only)</span></label><textarea class="textarea" [(ngModel)]="repairUpdateData.internalNotes" rows="2"></textarea></div>
          <div class="flex items-center gap-2">
            <input type="checkbox" [(ngModel)]="repairUpdateData.warrantyApplicable" id="warranty" style="width:16px;height:16px;">
            <label for="warranty" class="label" style="margin:0;">Apply warranty</label>
            @if (repairUpdateData.warrantyApplicable) {
              <input class="input" style="flex:1;" [(ngModel)]="repairUpdateData.warrantyPeriod" placeholder="e.g. 30 days">
            }
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary btn-sm" (click)="selectedRepair.set(null)">Cancel</button>
          <button class="btn btn-primary btn-sm" (click)="confirmRepairUpdate()">
            <span class="i sm">save</span> Update Repair
          </button>
        </div>
      </div>
    </div>
  }

  @if (selectedBatch()) {
    <div class="modal-overlay" (click)="selectedBatch.set(null)">
      <div class="modal bounce-in" style="max-width:1120px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3 style="margin:0 0 2px;font-size:1rem;font-weight:700;">Batch Planner</h3>
            <div style="font-size:.78rem;color:#94a3b8;">{{ selectedBatch()!.course.title }} · {{ selectedBatch()!.course.batchCode || selectedBatch()!.course.slug }}</div>
          </div>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="selectedBatch.set(null)"><span class="i sm">close</span></button>
        </div>
        <div class="modal-body">
          <div class="grid-4" style="gap:10px;margin-bottom:16px;">
            <div class="metric-card"><div class="caption">Reserved</div><strong>{{ selectedBatch()!.reserved }}</strong></div>
            <div class="metric-card green"><div class="caption">Paid</div><strong>{{ selectedBatch()!.paid }}</strong></div>
            <div class="metric-card brand"><div class="caption">Completed</div><strong>{{ selectedBatch()!.completed }}</strong></div>
            <div class="metric-card orange"><div class="caption">Cancelled</div><strong>{{ selectedBatch()!.cancelled }}</strong></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1.25fr;gap:16px;margin-bottom:16px;align-items:start;">
            <div class="card" style="padding:16px;">
              <div class="flex justify-between items-center" style="margin-bottom:12px;">
                <h4 style="margin:0;font-size:.9rem;font-weight:800;">Batches</h4>
                <button class="btn btn-primary btn-xs" (click)="newBatch()"><span class="i xs">add</span> New Batch</button>
              </div>
              <div class="grid-2" style="gap:8px;">
                @for (b of selectedBatch()!.batches; track b.id) {
                  <button class="btn btn-ghost" style="justify-content:flex-start;text-align:left;border:1px solid #f1f5f9;padding:10px;border-radius:var(--radius-sm);"
                          [style.background]="selectedBatch()!.selectedBatch?.id === b.id ? 'var(--brand-50)' : ''"
                          (click)="selectBatch(b.id)">
                    <span class="i sm">event</span>
                    <span style="flex:1;">
                      <span style="display:block;font-weight:800;font-size:.78rem;">{{ b.batchCode }}</span>
                      <span style="display:block;font-size:.7rem;color:#94a3b8;">{{ b.status }} · {{ b.seatsAvailable }}/{{ b.seatCapacity }} seats</span>
                    </span>
                  </button>
                }
                @if (selectedBatch()!.batches.length === 0) {
                  <div class="empty-state" style="padding:16px;"><span class="i">event_busy</span><h3>No batches yet</h3></div>
                }
              </div>
            </div>
            <div class="card" style="padding:16px;">
              <div class="flex justify-between items-center" style="margin-bottom:12px;">
                <h4 style="margin:0;font-size:.9rem;font-weight:800;">{{ editingBatch() ? 'Edit Batch' : 'Create Batch' }}</h4>
                @if (editingBatch()) { <button class="btn btn-secondary btn-xs" (click)="newBatch()">Cancel</button> }
              </div>
              <form [formGroup]="batchForm" (ngSubmit)="saveBatch()" style="display:flex;flex-direction:column;gap:10px;">
                <div class="grid-3" style="gap:8px;">
                  <div class="field"><label class="label">Code *</label><input class="input" formControlName="batchCode"></div>
                  <div class="field"><label class="label">Status</label><select class="select" formControlName="status">@for (s of batchStatuses; track s) { <option [value]="s">{{ s }}</option> }</select></div>
                  <div class="field"><label class="label">Seats</label><input class="input" type="number" formControlName="seatCapacity"></div>
                </div>
                <div class="grid-2" style="gap:8px;">
                  <div class="field"><label class="label">Title</label><input class="input" formControlName="title"></div>
                  <div class="field"><label class="label">Trainer</label><input class="input" formControlName="trainerName"></div>
                </div>
                <div class="grid-3" style="gap:8px;">
                  <div class="field"><label class="label">Start</label><input class="input" type="date" formControlName="startDate"></div>
                  <div class="field"><label class="label">End</label><input class="input" type="date" formControlName="endDate"></div>
                  <div class="field"><label class="label">Booking ₹</label><input class="input" type="number" formControlName="bookingAmount"></div>
                </div>
                <div class="grid-2" style="gap:8px;">
                  <div class="field"><label class="label">Location</label><input class="input" formControlName="location"></div>
                  <div class="field"><label class="label">Schedule</label><input class="input" formControlName="scheduleLabel" placeholder="Sat-Sun, 10 AM - 5 PM"></div>
                </div>
                <div class="field"><label class="label">Notes</label><textarea class="textarea" rows="2" formControlName="notes"></textarea></div>
                <div class="flex justify-end">
                  <button class="btn btn-primary btn-sm" [disabled]="batchForm.invalid"><span class="i sm">save</span> {{ editingBatch() ? 'Update Batch' : 'Create Batch' }}</button>
                </div>
              </form>
            </div>
          </div>
          @if (selectedBatch()!.selectedBatch) {
            <div class="card" style="padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div>
                <div style="font-weight:800;font-size:.9rem;">Selected: {{ selectedBatch()!.selectedBatch!.batchCode }}</div>
                <div style="font-size:.74rem;color:#94a3b8;">{{ selectedBatch()!.selectedBatch!.status }} · {{ selectedBatch()!.selectedBatch!.seatsAvailable }}/{{ selectedBatch()!.selectedBatch!.seatCapacity }} seats available</div>
              </div>
              <div class="flex gap-2 flex-wrap">
                @for (s of batchStatuses; track s) {
                  <button class="btn btn-xs" [class]="selectedBatch()!.selectedBatch!.status === s ? 'btn-primary' : 'btn-secondary'" (click)="changeBatchStatus(selectedBatch()!.selectedBatch!, s)">
                    {{ s }}
                  </button>
                }
              </div>
            </div>
          }
          <div class="card" style="overflow:hidden;">
            <div style="padding:14px 16px;border-bottom:1px solid #f1f5f9;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
              <div class="input-icon-wrap" style="flex:1;min-width:220px;">
                <span class="i">search</span>
                <input class="input" style="padding-left:40px;" placeholder="Search students, email, phone, enrollment..."
                       [(ngModel)]="batchStudentSearch" (input)="reloadBatchStudents()">
              </div>
              <select class="select" style="width:auto;" [(ngModel)]="batchStudentStatusFilter" (change)="reloadBatchStudents()">
                <option value="">All Status</option>
                @for (status of enrollmentStatuses; track status) { <option [value]="status">{{ status }}</option> }
              </select>
              <input class="input" style="width:240px;" [(ngModel)]="enrollmentStatusNote" placeholder="Optional student note">
              <button class="btn btn-secondary btn-sm" (click)="exportBatchStudents()">
                <span class="i sm">download</span> Export CSV
              </button>
            </div>
            <table class="table">
              <thead><tr><th>Student</th><th>Contact</th><th>Batch</th><th>Status</th><th>Amount</th><th>Enrolled</th><th>Action</th></tr></thead>
              <tbody>
                @for (s of selectedBatch()!.students.content; track s.enrollmentId) {
                  <tr>
                    <td>
                      <div style="font-weight:700;font-size:.875rem;">{{ s.studentName }}</div>
                      <div style="font-size:.72rem;color:#94a3b8;">{{ s.enrollmentNumber }}</div>
                    </td>
                    <td style="font-size:.82rem;">
                      <div>{{ s.email }}</div>
                      <div style="font-size:.72rem;color:#94a3b8;">{{ s.phone || 'No phone' }}</div>
                    </td>
                    <td><span class="badge badge-slate">{{ s.batchCode || 'Unassigned' }}</span></td>
                    <td><span class="chip" [class]="'chip-' + s.status">{{ s.status }}</span></td>
                    <td style="font-weight:700;">{{ s.amount | currency:'INR':'₹':'1.0-0' }}</td>
                    <td style="font-size:.78rem;color:#94a3b8;">{{ s.enrolledAt | date:'d MMM yyyy' }}</td>
                    <td>
                      <div class="flex gap-2 flex-wrap">
                        <select class="select" style="width:auto;padding:6px 8px;font-size:.78rem;" [ngModel]="s.status" (ngModelChange)="changeEnrollmentStatus(s.enrollmentId, $event)">
                          @for (status of enrollmentStatuses; track status) { <option [value]="status">{{ status }}</option> }
                        </select>
                        <select class="select" style="width:auto;padding:6px 8px;font-size:.78rem;" [ngModel]="s.batchId || ''" (ngModelChange)="changeEnrollmentBatch(s.enrollmentId, $event)">
                          @for (b of selectedBatch()!.batches; track b.id) { <option [value]="b.id">{{ b.batchCode }}</option> }
                        </select>
                      </div>
                    </td>
                  </tr>
                }
                @if (selectedBatch()!.students.content.length === 0) {
                  <tr><td colspan="7"><div class="empty-state"><span class="i">groups</span><h3>No students found</h3></div></td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  }
  `
})
export class AdminDashboardComponent implements OnInit {
  private readonly platform = inject(PlatformService);
  private readonly fb       = inject(FormBuilder);
  private readonly snack    = inject(MatSnackBar);
  private readonly route    = inject(ActivatedRoute);

  readonly isMobile = (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
  readonly activeTab    = signal<AdminTab>('dashboard');
  readonly metrics      = signal<DashboardMetrics | null>(null);
  // Gallery
  readonly galleryItems    = signal<GalleryItem[]>([]);
  readonly visitorStats    = signal<VisitorAnalytics | null>(null);
  readonly visitorDays     = signal(30);
  readonly visitorLoading  = signal(false);
  readonly galleryLoading  = signal(false);
  readonly showGalleryForm = signal(false);
  readonly editingGalleryItem = signal<GalleryItem | null>(null);
  galleryForm: { title: string; url: string; thumbnailUrl: string; description: string; category: string; mediaType: 'IMAGE'|'VIDEO'; featured: boolean; sortOrder: number } = { title:'', url:'', thumbnailUrl:'', description:'', category:'', mediaType:'IMAGE', featured:false, sortOrder:0 };
  readonly analytics    = signal<RevenueAnalytics | null>(null);
  readonly users        = signal<UserSummary[]>([]);
  readonly orders       = signal<Order[]>([]);
  readonly repairs      = signal<RepairRequest[]>([]);
  readonly products     = signal<Product[]>([]);
  readonly courses      = signal<Course[]>([]);
  readonly payments     = signal<PaymentSummary[]>([]);
  readonly inquiries    = signal<ContactInquiry[]>([]);
  inquiryFilter         = 'all';
  readonly replyingInquiry = signal<ContactInquiry | null>(null);
  readonly sendingReply    = signal(false);
  inquiryReplyText         = '';

  readonly filteredInquiries = computed(() => {
    const f = this.inquiryFilter;
    return this.inquiries().filter(q =>
      f === 'all' ? true : f === 'unresolved' ? !q.resolved : q.resolved
    );
  });

  readonly unresolvedInquiryCount = computed(() => this.inquiries().filter(q => !q.resolved).length);
  readonly resolvedInquiryCount   = computed(() => this.inquiries().filter(q => q.resolved).length);
  readonly auditLogs    = signal<AuditLog[]>([]);
  readonly categories   = signal<any[]>([]);
  readonly contentSettings = signal<Record<string,string>>({});
  readonly selectedOrder   = signal<Order | null>(null);
  readonly selectedRepair  = signal<RepairRequest | null>(null);
  readonly viewingRepair   = signal<RepairRequest | null>(null);

  paymentSearch       = '';
  paymentSourceFilter = '';
  paymentStatusFilter = '';

  readonly filteredPayments = computed(() => {
    const search = this.paymentSearch.toLowerCase();
    const source = this.paymentSourceFilter;
    const status = this.paymentStatusFilter;
    return this.payments().filter(p => {
      const matchSearch = !search ||
        (p.userName || '').toLowerCase().includes(search) ||
        (p.userEmail || '').toLowerCase().includes(search) ||
        (p.razorpayOrderId || '').toLowerCase().includes(search) ||
        (p.razorpayPaymentId || '').toLowerCase().includes(search);
      const isOffline = (p.razorpayOrderId || '').startsWith('OFFLINE');
      const matchSource = !source ||
        (source === 'OFFLINE' && isOffline) ||
        (source === 'ONLINE' && !isOffline);
      const matchStatus = !status || p.status === status;
      return matchSearch && matchSource && matchStatus;
    });
  });

  readonly onlinePaymentsCount = computed(() =>
    this.payments().filter(p => !(p.razorpayOrderId || '').startsWith('OFFLINE')).length);
  readonly onlinePaymentsTotal = computed(() =>
    this.payments().filter(p => !(p.razorpayOrderId || '').startsWith('OFFLINE'))
      .reduce((sum, p) => sum + (p.amount || 0), 0));
  readonly offlinePaymentsCount = computed(() =>
    this.payments().filter(p => (p.razorpayOrderId || '').startsWith('OFFLINE')).length);
  readonly offlinePaymentsTotal = computed(() =>
    this.payments().filter(p => (p.razorpayOrderId || '').startsWith('OFFLINE'))
      .reduce((sum, p) => sum + (p.amount || 0), 0));
  readonly selectedBatch   = signal<CourseBatch | null>(null);
  readonly editingBatch    = signal<CourseBatchInfo | null>(null);

  // Filters
  userSearch = ''; userRoleFilter = ''; userStatusFilter = '';
  orderSearch = ''; orderStatusFilter = '';
  repairSearch = ''; repairStatusFilter = '';
  batchStudentSearch = ''; batchStudentStatusFilter = ''; enrollmentStatusNote = '';
  newOrderStatus = '';
  orderUpdateData: OrderUpdateData = { status: 'PENDING_PAYMENT' };
  repairUpdateData: RepairUpdateData = {};
  readonly today = new Date();

  readonly orderStatuses = ['PENDING_PAYMENT','PAID','PACKED','SHIPPED','DELIVERED','CANCELLED','REFUNDED'];
  readonly repairStatuses = ['REQUESTED','DIAGNOSING','WAITING_FOR_APPROVAL','IN_PROGRESS','READY_FOR_PICKUP','COMPLETED','CANCELLED'];
  readonly courseStatuses = ['DRAFT','PUBLISHED','INACTIVE','REMOVED','ARCHIVED'];
  readonly batchStatuses = ['DRAFT','OPEN','RUNNING','COMPLETED','CANCELLED','INACTIVE'];
  readonly enrollmentStatuses = ['RESERVED','PAID','COMPLETED','CANCELLED'];

  readonly sidebarItems: NavItem[] = [
    { tab: 'dashboard', label: 'Dashboard', icon: 'dashboard', section: 'Overview' },
    { tab: 'users', label: 'Users', icon: 'group' },
    { tab: 'orders', label: 'Orders', icon: 'receipt_long', section: 'Commerce' },
    { tab: 'payments', label: 'Payments', icon: 'payments' },
    { tab: 'repairs', label: 'Repairs', icon: 'build', section: 'Services' },
    { tab: 'inquiries', label: 'Inquiries', icon: 'mark_email_unread' },
    { tab: 'products', label: 'Products', icon: 'inventory_2', section: 'Catalog' },
    { tab: 'courses', label: 'Courses', icon: 'school' },
    { tab: 'offline-enroll', label: 'Offline Enroll', icon: 'how_to_reg' },
    { tab: 'gallery', label: 'Gallery', icon: 'photo_library' },
    { tab: 'visitors', label: 'Visitors', icon: 'analytics' },
    { tab: 'content', label: 'Content Editor', icon: 'edit_note', section: 'CMS' },
    { tab: 'settings', label: 'Settings', icon: 'settings' },
    { tab: 'audit', label: 'Audit Logs', icon: 'history' },
  ];

  readonly contentSections: ContentSection[] = [
    { title: 'Homepage Hero', icon: 'home', fields: [
      { key: 'hero.badge', label: 'Hero Badge', placeholder: "India's Trusted Platform" },
      { key: 'hero.title', label: 'Title Line 1', placeholder: 'Expert Repair.' },
      { key: 'hero.title2', label: 'Title Line 2 (gradient)', placeholder: 'Professional Training.' },
      { key: 'hero.subtitle', label: 'Hero Subtitle', placeholder: 'Describe your services...' },
    ]},
    { title: 'Hero Offer Gallery', icon: 'collections', fields: [
      { key: 'hero.media.1.url', label: 'Media 1 URL', placeholder: '/api/files/media/offer-1.jpg', media: true },
      { key: 'hero.media.1.type', label: 'Media 1 Type', placeholder: 'image or video' },
      { key: 'hero.media.1.caption', label: 'Media 1 Caption', placeholder: 'Limited-time repair offer' },
      { key: 'hero.media.2.url', label: 'Media 2 URL', placeholder: '/api/files/media/offer-video.mp4', media: true },
      { key: 'hero.media.2.type', label: 'Media 2 Type', placeholder: 'image or video' },
      { key: 'hero.media.2.caption', label: 'Media 2 Caption', placeholder: 'Workshop video' },
      { key: 'hero.media.3.url', label: 'Media 3 URL', placeholder: '/api/files/media/offer-3.webp', media: true },
      { key: 'hero.media.3.type', label: 'Media 3 Type', placeholder: 'image or video' },
      { key: 'hero.media.3.caption', label: 'Media 3 Caption', placeholder: 'Student success story' },
    ]},
    { title: 'Brand & Contact', icon: 'business', fields: [
      { key: 'brand.name', label: 'Brand Name', placeholder: 'Durwankur Mobile Training Center' },
      { key: 'contact.phone.primary', label: 'Phone Number', placeholder: '+91 90287 70001' },
      { key: 'contact.email', label: 'Email Address', placeholder: 'info@durwankurtraining.in' },
      { key: 'contact.address', label: 'Address', placeholder: 'Shop No. 1, Pune...' },
    ]},
    { title: 'Social Links', icon: 'share', fields: [
      { key: 'social.whatsapp.primary', label: 'WhatsApp URL', placeholder: 'https://wa.me/91...' },
      { key: 'social.instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
      { key: 'social.youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/...' },
    ]},
    { title: 'Announcement & CTA', icon: 'campaign', fields: [
      { key: 'announce.text', label: 'Announcement Bar', placeholder: 'New batch starting soon!' },
      { key: 'cta.subtitle', label: 'CTA Subtitle', placeholder: 'Join thousands of technicians...' },
      { key: 'whychoose.title', label: '"Why Us" Heading', placeholder: 'Trusted by 5000+ Technicians' },
      { key: 'brand.footer.description', label: 'Footer Description', placeholder: 'Professional mobile repair...' },
    ]},
    { title: 'Live Class App Links', icon: 'video_call', fields: [
      { key: 'liveclass.title', label: 'Section Title', placeholder: 'Join Live Classes' },
      { key: 'liveclass.subtitle', label: 'Section Subtitle', placeholder: 'Download our app for live training sessions' },
      { key: 'liveclass.android.url', label: 'Android App URL (Play Store)', placeholder: 'https://play.google.com/store/apps/details?id=...' },
      { key: 'liveclass.android.label', label: 'Android Button Label', placeholder: 'Get it on Google Play' },
      { key: 'liveclass.ios.url', label: 'iOS App URL (App Store)', placeholder: 'https://apps.apple.com/app/...' },
      { key: 'liveclass.ios.label', label: 'iOS Button Label', placeholder: 'Download on App Store' },
      { key: 'liveclass.web.url', label: 'Web App / Direct Link', placeholder: 'https://classes.yourplatform.com' },
      { key: 'liveclass.note', label: 'Note below buttons', placeholder: 'Free with any course enrollment' },
    ]},
  ];

  readonly platformInfo = [
    { label: 'Platform Version', value: 'v2026.1.0' },
    { label: 'Stack', value: 'Angular 19 + Spring Boot 4' },
    { label: 'Database', value: 'PostgreSQL 16' },
    { label: 'Auth', value: 'JWT + OTP' },
    { label: 'Payments', value: 'Razorpay' },
  ];

  readonly batchForm = this.fb.nonNullable.group({
    batchCode: ['', Validators.required],
    title: [''],
    trainerName: [''],
    location: [''],
    scheduleLabel: [''],
    startDate: [''],
    endDate: [''],
    seatCapacity: [20, Validators.required],
    bookingAmount: [0],
    status: ['DRAFT', Validators.required],
    notes: ['']
  });

  readonly settingForm = this.fb.nonNullable.group({
    key: ['', Validators.required], value: ['', Validators.required], publicSetting: [true]
  });

  ngOnInit(): void {
    this.loadAll();
    // Deep-link support: /admin?tab=inquiries (from notification clicks)
    const tabParam = this.route.snapshot.queryParamMap.get('tab') as AdminTab | null;
    if (tabParam) this.setTab(tabParam);
  }

  /** Set active tab and reset relevant badge counts */
  setTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    if (tab === 'inquiries') {
      this.loadInquiries();
      // Mark all notifications as read when admin opens inquiries
      this.platform.markAllRead().subscribe({ next: () => {}, error: () => {} });
      // Reset unresolved count in metrics locally
      this.metrics.update(m => m ? { ...m, unresolvedInquiries: 0 } : m);
    }
    if (tab === 'visitors') this.loadVisitorStats();
    if (tab === 'dashboard') this.loadAll();
  }

  loadAll(): void {
    this.platform.dashboard().subscribe({
      next: m => this.metrics.set(m),
      error: e => console.error('[Admin] Dashboard load error', e)
    });
    this.platform.revenueAnalytics(30).subscribe({
      next: a => this.analytics.set(a),
      error: () => {}
    });
    this.platform.publicSettings().subscribe({
      next: v => this.contentSettings.set(v.settings),
      error: () => {}
    });
    this.platform.categories().subscribe({
      next: c => this.categories.set(c),
      error: () => {}
    });
    this.loadUsers(); this.loadOrders(); this.loadRepairs();
    this.platform.adminProducts().subscribe({
      next: p => this.products.set(p.content),
      error: () => {}
    });
    this.platform.adminCourses().subscribe({
      next: c => this.courses.set(c.content),
      error: () => {}
    });
    this.platform.adminPayments().subscribe({
      next: p => this.payments.set(p.content),
      error: () => {}
    });
    this.loadInquiries();
    this.platform.auditLogs().subscribe({
      next: a => this.auditLogs.set(a.content),
      error: () => {}
    });
    this.loadGallery();
    this.loadVisitorStats();
  }

  loadUsers(): void { this.platform.adminUsers({ keyword: this.userSearch, role: this.userRoleFilter, status: this.userStatusFilter }).subscribe({ next: p => this.users.set(p.content), error: () => {} }); }
  loadOrders(): void { this.platform.adminOrders({ keyword: this.orderSearch, status: this.orderStatusFilter }).subscribe({ next: p => this.orders.set(p.content), error: () => {} }); }
  loadRepairs(): void { this.platform.adminRepairs({ keyword: this.repairSearch, status: this.repairStatusFilter }).subscribe({ next: p => this.repairs.set(p.content), error: () => {} }); }
  loadInquiries(): void { this.platform.adminContactInquiries({ size: 50 }).subscribe({ next: p => this.inquiries.set(p.content), error: () => {} }); }

  navBadge(item: NavItem): number | null {
    if (item.tab === 'inquiries') return this.metrics()?.unresolvedInquiries || null;
    if (item.tab === 'visitors')  return this.visitorStats()?.todayVisits || null;
    return item.badge || null;
  }

  kpis(m: DashboardMetrics) {
    const rev = parseFloat(String(m.totalRevenue || 0));
    const todayRev = parseFloat(String(m.todayRevenue || 0));
    return [
      { label: 'Total Revenue', value: rev >= 1000 ? '₹' + (rev/1000).toFixed(1)+'K' : '₹'+rev.toFixed(0), sub: m.paidOrders + ' paid orders', icon: 'payments', color: 'brand', iconClass: 'icon-box brand', tab: 'payments' as AdminTab, today: '₹' + todayRev.toFixed(0) },
      { label: 'Total Users', value: (m.totalUsers||0).toLocaleString(), sub: (m.activeUsers||0) + ' active', icon: 'group', color: 'green', iconClass: 'icon-box green', tab: 'users' as AdminTab, today: (m.activeUsers||0) },
      { label: 'Total Orders', value: (m.totalOrders||0).toLocaleString(), sub: 'Pending: ' + ((m.totalOrders||0) - (m.paidOrders||0)), icon: 'receipt_long', color: 'purple', iconClass: 'icon-box purple', tab: 'orders' as AdminTab, today: (m.todayOrders||0) },
      { label: 'Open Repairs', value: (m.openRepairs||0).toLocaleString(), sub: (m.unresolvedInquiries||0) + ' inquiries', icon: 'build', color: 'orange', iconClass: 'icon-box orange', tab: 'repairs' as AdminTab, today: (m.openRepairs||0) },
      { label: 'Contact Inquiries', value: (m.unresolvedInquiries||0).toLocaleString(), sub: 'Unresolved · click to view', icon: 'mark_email_unread', color: 'red', iconClass: 'icon-box red', tab: 'inquiries' as AdminTab, today: (m.unresolvedInquiries||0) },
    ];
  }

  orderStatusBreakdown(m: DashboardMetrics) {
    const total = m.totalOrders || 1;
    return [
      { status: 'PAID', label: 'Paid', count: m.paidOrders, pct: (m.paidOrders / total * 100).toFixed(0), color: 'var(--success)' },
      { status: 'PENDING_PAYMENT', label: 'Pending', count: m.totalOrders - m.paidOrders, pct: ((m.totalOrders - m.paidOrders) / total * 100).toFixed(0), color: 'var(--warning)' },
    ];
  }

  courseOpsStats() {
    const courses = this.courses();
    const batches = courses.flatMap(c => c.batches || []);
    const openBatches = batches.filter(b => b.status === 'OPEN' || b.status === 'RUNNING');
    const seats = batches.reduce((sum, b) => sum + b.seatCapacity, 0);
    const available = batches.reduce((sum, b) => sum + b.seatsAvailable, 0);
    return [
      { label: 'Courses', value: courses.length, sub: courses.filter(c => c.status === 'PUBLISHED').length + ' published', color: 'brand' },
      { label: 'Batches', value: batches.length, sub: openBatches.length + ' open/running', color: 'green' },
      { label: 'Seats', value: seats, sub: available + ' available', color: 'purple' },
      { label: 'Drafts', value: courses.filter(c => c.status === 'DRAFT').length, sub: 'Need publishing', color: 'orange' },
    ];
  }

  // SVG Chart helpers
  chartPoints = computed(() => {
    const data = this.analytics()?.daily ?? [];
    if (!data.length) return [];
    const max = Math.max(...data.map(d => d.total), 1);
    return data.map((d, i) => ({
      x: (i / (data.length - 1)) * 580 + 10,
      y: 110 - (d.total / max) * 100
    }));
  });

  chartLine = computed(() => {
    const pts = this.chartPoints();
    if (!pts.length) return '';
    return 'M ' + pts.map(p => `${p.x},${p.y}`).join(' L ');
  });

  chartPath = computed(() => {
    const pts = this.chartPoints();
    if (!pts.length) return '';
    const line = pts.map(p => `${p.x},${p.y}`).join(' L ');
    const last = pts[pts.length - 1];
    const first = pts[0];
    return `M ${first.x},${first.y} L ${line} L ${last.x},120 L ${first.x},120 Z`;
  });

  openOrderModal(o: Order): void {
    this.selectedOrder.set(o);
    this.newOrderStatus = o.status;
    this.orderUpdateData = {
      status: o.status,
      trackingNumber: o.trackingNumber || '',
      courierName: o.courierName || '',
      trackingUrl: o.trackingUrl || '',
      estimatedDelivery: o.estimatedDelivery || '',
      note: ''
    };
  }
  confirmOrderUpdate(): void {
    if (!this.selectedOrder()) return;
    const body = Object.fromEntries(Object.entries(this.orderUpdateData).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    this.platform.updateOrderStatus(this.selectedOrder()!.id, body).subscribe(updated => {
      this.orders.update(list => list.map(o => o.id === updated.id ? updated : o));
      this.snack.open('Order status updated', 'Close', { duration: 3000 });
      this.selectedOrder.set(null);
    });
  }

  openRepairDetail(r: RepairRequest): void {
    this.viewingRepair.set(r);
  }

  repairDetailImages(r: RepairRequest): string[] {
    if (r.imageUrls && r.imageUrls.length) return r.imageUrls;
    return r.imageUrl ? [r.imageUrl] : [];
  }

  openRepairModal(r: RepairRequest): void {
    this.selectedRepair.set(r);
    this.repairUpdateData = { status: r.status, priority: r.priority, estimatedCost: r.estimatedCost, finalCost: r.finalCost, estimatedDelivery: r.estimatedDelivery, note: '', internalNotes: r.internalNotes, warrantyApplicable: r.warrantyApplicable, warrantyPeriod: r.warrantyPeriod, afterImageUrl: r.afterImageUrl };
  }
  confirmRepairUpdate(): void {
    if (!this.selectedRepair()) return;
    this.platform.updateRepair(this.selectedRepair()!.id, this.repairUpdateData).subscribe(updated => {
      this.repairs.update(list => list.map(r => r.id === updated.id ? updated : r));
      this.snack.open('Repair updated', 'Close', { duration: 3000 });
      this.selectedRepair.set(null);
    });
  }















  uploadRepairAfterImage(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.platform.uploadFile('repair', file).subscribe(res => this.repairUpdateData.afterImageUrl = res.url);
  }

  uploadContentMedia(event: Event, key: string): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.platform.uploadFile('media', file).subscribe(res => {
      this.saveContent(key, res.url);
      const typeKey = key.replace(/\.url$/, '.type');
      this.saveContent(typeKey, file.type.startsWith('video/') ? 'video' : 'image');
    });
  }

  changeCourseStatus(course: Course, status: string): void {
    if (course.status === status) return;
    this.platform.updateCourseStatus(course.id, { status }).subscribe(updated => {
      this.courses.update(list => list.map(c => c.id === updated.id ? updated : c));
      this.snack.open('Course status updated', 'Close', { duration: 2500 });
    });
  }

  openBatch(course: Course): void {
    this.batchStudentSearch = '';
    this.batchStudentStatusFilter = '';
    this.platform.courseBatch(course.id, this.batchQuery()).subscribe(batch => {
      this.selectedBatch.set(batch);
      if (batch.selectedBatch) this.editBatch(batch.selectedBatch);
      else this.newBatch();
    });
  }

  selectBatch(batchId: string): void {
    const current = this.selectedBatch();
    if (!current) return;
    this.platform.courseBatch(current.course.id, this.batchQuery(batchId)).subscribe(batch => {
      this.selectedBatch.set(batch);
      if (batch.selectedBatch) this.editBatch(batch.selectedBatch);
    });
  }

  reloadBatchStudents(): void {
    const batch = this.selectedBatch();
    if (!batch) return;
    const selectedId = batch.selectedBatch?.id;
    this.platform.courseBatch(batch.course.id, this.batchQuery(selectedId)).subscribe(updated => {
      this.selectedBatch.set(updated);
      if (updated.selectedBatch) this.editBatch(updated.selectedBatch);
    });
  }

  newBatch(): void {
    this.editingBatch.set(null);
    const course = this.selectedBatch()?.course;
    this.batchForm.reset({
      batchCode: '',
      title: '',
      trainerName: course?.trainerName || '',
      location: course?.location || '',
      scheduleLabel: course?.durationLabel || '',
      startDate: '',
      endDate: '',
      seatCapacity: 20,
      bookingAmount: course?.bookingAmount || 0,
      status: 'DRAFT',
      notes: ''
    });
  }

  editBatch(batch: CourseBatchInfo): void {
    this.editingBatch.set(batch);
    this.batchForm.patchValue({
      batchCode: batch.batchCode,
      title: batch.title || '',
      trainerName: batch.trainerName || '',
      location: batch.location || '',
      scheduleLabel: batch.scheduleLabel || '',
      startDate: batch.startDate || '',
      endDate: batch.endDate || '',
      seatCapacity: batch.seatCapacity,
      bookingAmount: batch.bookingAmount || 0,
      status: batch.status,
      notes: batch.notes || ''
    });
  }

  saveBatch(): void {
    const current = this.selectedBatch();
    if (!current || this.batchForm.invalid) return;
    const v = this.batchForm.getRawValue();
    const body = {
      ...v,
      startDate: v.startDate || null,
      endDate: v.endDate || null,
      bookingAmount: v.bookingAmount && v.bookingAmount > 0 ? v.bookingAmount : null
    };
    const request = this.editingBatch()
      ? this.platform.updateCourseBatch(current.course.id, this.editingBatch()!.id, body)
      : this.platform.createCourseBatch(current.course.id, body);
    request.subscribe(batch => {
      this.snack.open('Batch saved', 'Close', { duration: 2500 });
      this.platform.adminCourses().subscribe(courses => this.courses.set(courses.content));
      this.selectBatch(batch.id);
    });
  }

  changeBatchStatus(batch: CourseBatchInfo, status: string): void {
    if (batch.status === status) return;
    this.platform.updateCourseBatchStatus(batch.id, { status }).subscribe(updated => {
      this.snack.open('Batch status updated', 'Close', { duration: 2500 });
      this.selectBatch(updated.id);
      this.platform.adminCourses().subscribe(courses => this.courses.set(courses.content));
    });
  }

  changeEnrollmentStatus(enrollmentId: string, status: string): void {
    this.platform.updateEnrollmentStatus(enrollmentId, { status, note: this.enrollmentStatusNote || null }).subscribe(() => {
      this.reloadBatchStudents();
      this.snack.open('Student enrollment updated', 'Close', { duration: 2500 });
    });
  }

  changeEnrollmentBatch(enrollmentId: string, batchId: string): void {
    if (!batchId) return;
    this.platform.transferEnrollmentBatch(enrollmentId, { batchId, note: this.enrollmentStatusNote || null }).subscribe(() => {
      this.reloadBatchStudents();
      this.platform.adminCourses().subscribe(courses => this.courses.set(courses.content));
      this.snack.open('Student moved to selected batch', 'Close', { duration: 2500 });
    });
  }

  exportBatchStudents(): void {
    const batch = this.selectedBatch();
    if (!batch) return;
    const rows = batch.students.content.map(student => [
      student.enrollmentNumber,
      student.studentName,
      student.email,
      student.phone || '',
      student.batchCode || '',
      student.status,
      student.amount,
      student.enrolledAt
    ]);
    const csv = [
      ['Enrollment', 'Student', 'Email', 'Phone', 'Batch', 'Status', 'Amount', 'Enrolled At'],
      ...rows
    ].map(row => row.map(value => this.csvCell(value)).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${batch.course.slug || 'course'}-${batch.selectedBatch?.batchCode || 'students'}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private batchQuery(batchId?: string): Record<string, unknown> {
    return {
      size: 100,
      ...(batchId ? { batchId } : {}),
      ...(this.batchStudentSearch ? { keyword: this.batchStudentSearch } : {}),
      ...(this.batchStudentStatusFilter ? { status: this.batchStudentStatusFilter } : {})
    };
  }

  private csvCell(value: unknown): string {
    return '"' + String(value ?? '').replace(/"/g, '""') + '"';
  }



  saveSetting(): void {
    this.platform.saveSetting(this.settingForm.getRawValue()).subscribe(() => {
      this.snack.open('Setting saved', 'Close', { duration: 3000 });
      this.settingForm.reset({ publicSetting: true });
    });
  }

  resolveInquiry(id: string): void {
    this.platform.resolveContactInquiry(id).subscribe(() => {
      this.inquiries.update(list => list.map(q => q.id === id ? { ...q, resolved: true } : q));
      this.metrics.update(m => m ? { ...m, unresolvedInquiries: Math.max(0, m.unresolvedInquiries - 1) } : m);
      this.snack.open('Inquiry marked resolved', 'Close', { duration: 2500 });
    });
  }

  markInquiryResolved(id: string): void { this.resolveInquiry(id); }

  openInquiryReply(q: ContactInquiry): void {
    this.replyingInquiry.set(q);
    this.inquiryReplyText = '';
  }

  sendInquiryReply(): void {
    const q = this.replyingInquiry();
    if (!q || !this.inquiryReplyText.trim()) return;
    this.sendingReply.set(true);
    this.platform.replyContactInquiry(q.id, this.inquiryReplyText).subscribe({
      next: () => {
        this.sendingReply.set(false);
        const wasUnresolved = !q.resolved;
        this.inquiries.update(list => list.map(i => i.id === q.id
          ? { ...i, resolved: true, read: true, replyText: this.inquiryReplyText, repliedAt: new Date().toISOString() }
          : i));
        if (wasUnresolved) {
          this.metrics.update(m => m ? { ...m, unresolvedInquiries: Math.max(0, m.unresolvedInquiries - 1) } : m);
        }
        this.replyingInquiry.set(null);
        this.snack.open('Reply sent via email!', 'Close', { duration: 3000 });
      },
      error: e => { this.sendingReply.set(false); this.snack.open(e?.error?.message || 'Failed to send reply', 'Close', { duration: 4000 }); }
    });
  }



  saveContent(key: string, value: string): void {
    this.platform.saveSetting({ key, value, publicSetting: true }).subscribe(() => {
      this.contentSettings.update(s => ({ ...s, [key]: value }));
      this.snack.open(`"${key}" saved`, 'Close', { duration: 2000 });
    });
  }

  readonly userModalMode   = signal<'view' | 'edit' | 'create' | null>(null);
  readonly userModalDetail = signal<AdminUserDetail | null>(null);
  readonly userModalSaving = signal(false);
  userModalForm: { fullName: string; email: string; phone: string; role: string; status: string; address: string; city: string; state: string; pincode: string } =
    { fullName: '', email: '', phone: '', role: 'USER', status: 'ACTIVE', address: '', city: '', state: '', pincode: '' };

  openCreateUser(): void {
    this.userModalForm = { fullName: '', email: '', phone: '', role: 'USER', status: 'ACTIVE', address: '', city: '', state: '', pincode: '' };
    this.userModalDetail.set(null);
    this.userModalMode.set('create');
  }

  viewUser(u: UserSummary): void {
    this.userModalMode.set('view');
    this.userModalDetail.set(null);
    this.platform.adminUserDetail(u.id).subscribe({
      next: d => this.userModalDetail.set(d),
      error: e => { this.snack.open(e?.error?.message || 'Could not load user details', 'Close', { duration: 3500 }); this.userModalMode.set(null); }
    });
  }

  editUser(u: UserSummary): void {
    this.userModalMode.set('edit');
    this.userModalDetail.set(null);
    this.platform.adminUserDetail(u.id).subscribe({
      next: d => {
        this.userModalDetail.set(d);
        this.userModalForm = {
          fullName: d.fullName, email: d.email, phone: d.phone || '', role: d.role, status: d.status,
          address: d.address || '', city: d.city || '', state: d.state || '', pincode: d.pincode || '',
        };
      },
      error: e => { this.snack.open(e?.error?.message || 'Could not load user details', 'Close', { duration: 3500 }); this.userModalMode.set(null); }
    });
  }

  closeUserModal(): void {
    if (this.userModalSaving()) return;
    this.userModalMode.set(null);
    this.userModalDetail.set(null);
  }

  switchToEdit(): void {
    if (!this.userModalDetail()) return;
    const d = this.userModalDetail()!;
    this.userModalForm = {
      fullName: d.fullName, email: d.email, phone: d.phone || '', role: d.role, status: d.status,
      address: d.address || '', city: d.city || '', state: d.state || '', pincode: d.pincode || '',
    };
    this.userModalMode.set('edit');
  }

  saveUserModal(): void {
    const f = this.userModalForm;
    if (!f.fullName.trim() || !f.email.trim()) {
      this.snack.open('Name and email are required', 'Close', { duration: 3000 }); return;
    }
    this.userModalSaving.set(true);
    if (this.userModalMode() === 'create') {
      this.platform.createUser({ ...f }).subscribe({
        next: created => {
          this.userModalSaving.set(false);
          this.users.update(list => [created, ...list]);
          this.snack.open(`User "${created.fullName}" created. They'll receive an email to verify and set their password.`, 'Close', { duration: 5000 });
          this.closeUserModal();
        },
        error: e => { this.userModalSaving.set(false); this.snack.open(e?.error?.message || 'Could not create user', 'Close', { duration: 4000 }); }
      });
    } else {
      const id = this.userModalDetail()!.id;
      this.platform.updateUser(id, { ...f }).subscribe({
        next: updated => {
          this.userModalSaving.set(false);
          this.users.update(list => list.map(u => u.id === id ? updated : u));
          this.snack.open('User updated', 'Close', { duration: 3000 });
          this.closeUserModal();
        },
        error: e => { this.userModalSaving.set(false); this.snack.open(e?.error?.message || 'Could not update user', 'Close', { duration: 4000 }); }
      });
    }
  }

  disableUser(id: string): void {
    this.platform.disableUser(id).subscribe(() => {
      this.users.update(list => list.map(u => u.id === id ? { ...u, status: 'SUSPENDED' as any } : u));
      this.snack.open('User suspended', 'Close', { duration: 3000 });
    });
  }
  enableUser(id: string): void {
    this.platform.updateUser(id, { status: 'ACTIVE' }).subscribe(() => {
      this.users.update(list => list.map(u => u.id === id ? { ...u, status: 'ACTIVE' as any } : u));
      this.snack.open('User activated', 'Close', { duration: 3000 });
    });
  }

  // ── Gallery methods ───────────────────────────────────────────
  visitorDaysValue = '30';

  onVisitorDaysChange(e: Event): void {
    this.visitorDays.set(parseInt((e.target as HTMLSelectElement).value));
    this.loadVisitorStats();
  }

  browserPct(v: VisitorAnalytics, count: number): number {
    const max = Math.max(...v.byBrowser.map(b => b.count), 1);
    return Math.round((count / max) * 100);
  }

  dailyBarH(daily: Array<{count: number}>, count: number): number {
    const max = Math.max(...daily.map(d => d.count), 1);
    return Math.round((count / max) * 76);
  }

  loadVisitorStats(): void {
    this.visitorLoading.set(true);
    this.platform.visitorAnalytics(this.visitorDays()).subscribe({
      next: v => { this.visitorStats.set(v); this.visitorLoading.set(false); },
      error: () => this.visitorLoading.set(false)
    });
  }

  loadGallery(): void {
    this.galleryLoading.set(true);
    this.platform.adminGalleryList({ size: 50 }).subscribe({
      next: r => { this.galleryItems.set(r.content); this.galleryLoading.set(false); },
      error: () => this.galleryLoading.set(false)
    });
  }

  /** Strips the /api suffix to get the server root, then prefixes relative URLs */
  private readonly mediaBaseUrl = environment.apiUrl.replace(/\/api$/, '');
  resolveUrl(url: string): string {
    if (!url) return '';
    return url.startsWith('/') ? this.mediaBaseUrl + url : url;
  }

  asImg(t: EventTarget | null): HTMLImageElement { return t as HTMLImageElement; }

  startEditGallery(item: GalleryItem): void {
    this.editingGalleryItem.set(item);
    this.galleryForm = { title: item.title, url: item.url, thumbnailUrl: item.thumbnailUrl||'', description: item.description||'', category: item.category, mediaType: item.mediaType, featured: item.featured, sortOrder: item.sortOrder };
    this.showGalleryForm.set(true);
  }

  cancelGalleryEdit(): void {
    this.editingGalleryItem.set(null);
    this.galleryForm = { title:'', url:'', thumbnailUrl:'', description:'', category:'', mediaType:'IMAGE', featured:false, sortOrder:0 };
    this.showGalleryForm.set(false);
  }

  saveGalleryItem(): void {
    const body = { ...this.galleryForm };
    const req = this.editingGalleryItem()
      ? this.platform.adminUpdateGalleryItem(this.editingGalleryItem()!.id, body)
      : this.platform.adminCreateGalleryItem(body);
    req.subscribe({
      next: item => {
        if (this.editingGalleryItem()) {
          this.galleryItems.update(list => list.map(i => i.id === item.id ? item : i));
        } else {
          this.galleryItems.update(list => [item, ...list]);
        }
        this.cancelGalleryEdit();
        this.snack.open('Gallery item saved', 'Close', { duration: 3000 });
      },
      error: () => this.snack.open('Failed to save gallery item', 'Close', { duration: 3000 })
    });
  }

  deleteGalleryItem(id: string): void {
    if (!confirm('Delete this gallery item?')) return;
    this.platform.adminDeleteGalleryItem(id).subscribe({
      next: () => { this.galleryItems.update(list => list.filter(i => i.id !== id)); this.snack.open('Deleted', 'Close', { duration: 2000 }); },
      error: () => this.snack.open('Failed to delete', 'Close', { duration: 3000 })
    });
  }

  readonly uploadingMedia = signal(false);
  readonly uploadingRepairImage = signal(false);

  uploadRepairImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingRepairImage.set(true);
    this.platform.uploadFile('repair', file).subscribe({
      next: res => {
        this.repairUpdateData.afterImageUrl = res.url;
        this.uploadingRepairImage.set(false);
        this.snack.open('✓ Image uploaded!', 'Close', { duration: 2500 });
      },
      error: () => {
        this.uploadingRepairImage.set(false);
        this.snack.open('Image upload failed', 'Close', { duration: 3000 });
      }
    });
    input.value = '';
  }

  uploadGalleryMedia(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    // Validate size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      this.snack.open('File too large. Maximum size is 50MB.', 'Close', { duration: 4000 });
      return;
    }
    this.uploadingMedia.set(true);
    this.platform.uploadFile('media', file).subscribe({
      next: res => {
        this.galleryForm.url = res.url;
        this.galleryForm.mediaType = file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE';
        this.uploadingMedia.set(false);
        this.snack.open('✓ File uploaded successfully!', 'Close', { duration: 3000 });
      },
      error: (err) => {
        this.uploadingMedia.set(false);
        const msg = err?.error?.message || 'Upload failed. Check file type/size and try again.';
        this.snack.open(msg, 'Close', { duration: 5000 });
      }
    });
    // Reset so same file can be reselected
    input.value = '';
  }
}