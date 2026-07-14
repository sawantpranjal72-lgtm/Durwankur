import {
  Component, OnInit, inject, signal, computed, ViewChild, ElementRef
} from '@angular/core';
import { MediaUrlPipe } from '../../../core/pipes/media-url.pipe';
import { CommonModule, DecimalPipe, DatePipe, CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormArray, FormControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MATERIAL_IMPORTS } from '../../../shared/material';
import { PlatformService } from '../../../core/services/platform.service';
import {
  Course, CourseBatchInfo, CourseBatch, BatchStudent,
  CourseModule, Enrollment, EnrollmentStatus, CourseBatchStatus
} from '../../../core/models';

// ── Types ─────────────────────────────────────────────────────
type AdminView = 'list' | 'create' | 'edit' | 'batch';

const MODULE_ICONS = [
  'book','build','code','devices','network_wifi','battery_charging_full',
  'hardware','memory','settings','electrical_services','handyman','phone_android',
  'construction','science','school','auto_fix_high','biotech','smartphone',
  'cable','computer','integration_instructions','precision_manufacturing'
];

const BATCH_STATUSES: CourseBatchStatus[] = ['DRAFT','OPEN','RUNNING','COMPLETED','CANCELLED','INACTIVE'];
const ENROLL_STATUSES: EnrollmentStatus[] = ['RESERVED','PAID','COMPLETED','CANCELLED'];

@Component({
  selector: 'app-admin-courses',
  standalone: true,
  imports: [CommonModule, DecimalPipe, DatePipe, CurrencyPipe, FormsModule, ReactiveFormsModule, MediaUrlPipe, ...MATERIAL_IMPORTS],
  styles: [`
    :host {
      display:block;
      --brand:#6366f1; --brand-light:#eef2ff; --brand-mid:rgba(99,102,241,.12);
      --ink:#0f172a; --ink-2:#334155; --ink-3:#64748b; --ink-4:#94a3b8;
      --line:#e8edf4; --surface:#fff; --bg:#f4f6fb;
      --r:16px; --r-sm:10px; --r-lg:20px;
    }
    /* ── Layout ──────────────────────────────────────────── */
    .page-head { display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:28px;flex-wrap:wrap; }
    .page-title { margin:0;font-size:1.45rem;font-weight:900;color:var(--ink);display:flex;align-items:center;gap:10px; }
    .page-title-icon { width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,var(--brand),#8b5cf6);display:grid;place-items:center;flex-shrink:0; }
    .page-sub { margin:4px 0 0;font-size:.83rem;color:var(--ink-3); }
    /* ── Stats row ───────────────────────────────────────── */
    .stats-row { display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:26px; }
    @media(max-width:768px){ .stats-row{grid-template-columns:repeat(2,1fr);} }
    .stat-card { background:var(--surface);border:1.5px solid var(--line);border-radius:var(--r);padding:18px 20px;position:relative;overflow:hidden;transition:box-shadow .2s,transform .2s; }
    .stat-card:hover { box-shadow:0 4px 20px rgba(99,102,241,.1);transform:translateY(-1px); }
    .stat-card::before { content:'';position:absolute;top:0;left:0;right:0;height:3px;border-radius:3px 3px 0 0; }
    .stat-card.blue::before { background:linear-gradient(90deg,#2563eb,#3b82f6); }
    .stat-card.green::before { background:linear-gradient(90deg,#16a34a,#22c55e); }
    .stat-card.amber::before { background:linear-gradient(90deg,#d97706,#f59e0b); }
    .stat-card.purple::before { background:linear-gradient(90deg,#7c3aed,#8b5cf6); }
    .stat-val { font-size:1.85rem;font-weight:900;color:var(--ink);line-height:1;margin-bottom:4px; }
    .stat-lbl { font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-4); }
    .stat-sub { font-size:.74rem;color:var(--ink-3);margin-top:5px; }
    /* ── Course list ─────────────────────────────────────── */
    .course-row { background:var(--surface);border:1.5px solid var(--line);border-radius:var(--r);padding:20px 22px;transition:all .22s;margin-bottom:12px; }
    .course-row:hover { border-color:#c7d2fe;box-shadow:0 6px 24px rgba(99,102,241,.1);transform:translateY(-1px); }
    .course-title { font-size:1rem;font-weight:800;color:var(--ink);margin:0 0 4px; }
    .course-meta { display:flex;flex-wrap:wrap;gap:10px;font-size:.76rem;color:var(--ink-3); }
    .course-meta .mi { display:flex;align-items:center;gap:3px; }
    .course-meta .mi .material-symbols-rounded { font-size:.9rem; }
    /* Seat bar */
    .seat-bar { height:7px;border-radius:4px;background:var(--bg);overflow:hidden;margin-top:6px; }
    .seat-fill { height:100%;border-radius:4px;transition:width .4s ease; }
    .seat-fill.green { background:linear-gradient(90deg,#22c55e,#16a34a); }
    .seat-fill.amber { background:linear-gradient(90deg,#f59e0b,#d97706); }
    .seat-fill.red   { background:linear-gradient(90deg,#ef4444,#dc2626); }
    /* Batch pills */
    .batch-pill { display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:20px;font-size:.68rem;font-weight:700;border:1.5px solid;cursor:pointer;transition:all .15s; }
    .batch-pill:hover { transform:translateY(-1px); }
    .batch-pill.OPEN,.batch-pill.RUNNING { border-color:#bbf7d0;background:#f0fdf4;color:#16a34a; }
    .batch-pill.DRAFT { border-color:var(--line);background:var(--bg);color:var(--ink-3); }
    .batch-pill.COMPLETED { border-color:#c7d2fe;background:#eef2ff;color:#4f46e5; }
    .batch-pill.CANCELLED,.batch-pill.INACTIVE { border-color:#fecaca;background:#fff7f7;color:#dc2626; }
    /* ── Form panels ─────────────────────────────────────── */
    .form-panel { background:var(--surface);border:1.5px solid var(--line);border-radius:var(--r-lg);overflow:hidden; }
    .form-panel-head { padding:16px 22px;border-bottom:1.5px solid var(--line);display:flex;align-items:center;justify-content:space-between;background:#fafbff; }
    .form-panel-head h2 { margin:0;font-size:.9rem;font-weight:800;color:var(--ink);display:flex;align-items:center;gap:10px; }
    .form-panel-head h2 .head-icon { width:34px;height:34px;border-radius:10px;background:var(--brand-light);display:grid;place-items:center;flex-shrink:0; }
    .form-body { padding:22px; }
    .section-label { font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-4);margin:0 0 10px; }
    .form-grid-2 { display:grid;grid-template-columns:1fr 1fr;gap:14px; }
    .form-grid-3 { display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px; }
    @media(max-width:640px){ .form-grid-2,.form-grid-3{grid-template-columns:1fr;} }
    .form-divider { border:none;border-top:1px solid var(--line);margin:20px 0; }

    /* ── Material field overrides for light NextGen look ──── */
    ::ng-deep .form-body .mat-mdc-form-field { width:100%; }
    ::ng-deep .form-body .mat-mdc-text-field-wrapper {
      background:#f8faff !important; border-radius:12px !important;
    }
    ::ng-deep .form-body .mdc-notched-outline__leading,
    ::ng-deep .form-body .mdc-notched-outline__notch,
    ::ng-deep .form-body .mdc-notched-outline__trailing {
      border-color:var(--line) !important; border-width:1.5px !important;
    }
    ::ng-deep .form-body .mat-mdc-form-field.mat-focused .mdc-notched-outline__leading,
    ::ng-deep .form-body .mat-mdc-form-field.mat-focused .mdc-notched-outline__notch,
    ::ng-deep .form-body .mat-mdc-form-field.mat-focused .mdc-notched-outline__trailing {
      border-color:var(--brand) !important; border-width:2px !important;
    }
    ::ng-deep .form-body .mat-mdc-form-field-label,
    ::ng-deep .form-body .mdc-floating-label { font-weight:700 !important; color:var(--ink-3) !important; font-size:.85rem !important; }
    ::ng-deep .form-body .mat-mdc-input-element { font-family:inherit !important; color:var(--ink) !important; }
    ::ng-deep .form-body .mat-mdc-form-field-hint { color:var(--ink-4) !important; font-size:.72rem !important; }
    /* ── Modules editor ─────────────────────────────────── */
    .mod-editor { border:1.5px solid var(--line);border-radius:14px;overflow:hidden; }
    .mod-editor-head { background:var(--bg);padding:13px 16px;display:flex;align-items:center;justify-content:space-between; }
    .mod-item { border-top:1px solid var(--line);background:var(--surface); }
    .mod-item-head { display:flex;align-items:center;gap:10px;padding:13px 16px;cursor:pointer;user-select:none;transition:background .15s; }
    .mod-item-head:hover { background:#fafbff; }
    .mod-num { width:28px;height:28px;border-radius:50%;background:var(--brand-light);color:#4f46e5;display:grid;place-items:center;font-size:.74rem;font-weight:900;flex-shrink:0; }
    .mod-item-title { flex:1;font-size:.86rem;font-weight:700;color:var(--ink-2); }
    .mod-item-hrs { font-size:.72rem;color:var(--ink-4); }
    .mod-body { padding:16px 16px 16px 54px;border-top:1px solid var(--bg);background:#fafbff; }
    .pt-row { display:flex;align-items:center;gap:6px;margin-bottom:6px; }
    .pt-input { flex:1;border:1.5px solid var(--line);border-radius:9px;padding:7px 11px;font-size:.83rem;outline:none;background:var(--surface);transition:all .15s;font-family:inherit; }
    .pt-input:focus { border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-mid);background:#fff; }
    .add-pt-btn { border:1.5px dashed var(--line);border-radius:9px;padding:7px 12px;font-size:.78rem;color:var(--brand);cursor:pointer;background:none;width:100%;transition:all .15s;font-weight:600; }
    .add-pt-btn:hover { border-color:var(--brand);background:var(--brand-light); }
    .quick-count { width:38px;height:38px;border:1.5px solid var(--line);border-radius:50%;font-size:.82rem;font-weight:800;cursor:pointer;background:var(--surface);color:var(--ink-2);transition:all .15s; }
    .quick-count:hover { border-color:var(--brand);background:var(--brand-light);color:var(--brand); }
    /* ── Batch view ─────────────────────────────────────── */
    .batch-layout { display:grid;grid-template-columns:300px 1fr;gap:20px;align-items:start; }
    @media(max-width:900px){ .batch-layout{grid-template-columns:1fr;} }
    .batch-sidebar { background:var(--surface);border:1.5px solid var(--line);border-radius:var(--r);overflow:hidden;position:sticky;top:80px; }
    .batch-sbar-head { padding:15px 16px;background:var(--bg);border-bottom:1.5px solid var(--line); }
    .batch-item { padding:13px 16px;border-bottom:1px solid var(--bg);cursor:pointer;transition:all .15s; }
    .batch-item:hover { background:#fafbff; }
    .batch-item.active { background:var(--brand-light);border-left:3px solid var(--brand); }
    .seat-summary { display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px; }
    .seat-box { padding:12px;border-radius:12px;text-align:center;border:1.5px solid;transition:transform .15s; }
    .seat-box:hover { transform:translateY(-1px); }
    .seat-box.total { border-color:#c7d2fe;background:var(--brand-light); }
    .seat-box.booked { border-color:#fde68a;background:#fffbeb; }
    .seat-box.avail { border-color:#bbf7d0;background:#f0fdf4; }
    .seat-box .val { font-size:1.35rem;font-weight:900; }
    .seat-box .lbl { font-size:.65rem;font-weight:700;text-transform:uppercase;color:var(--ink-4);margin-top:2px; }
    /* Student table */
    .stu-table { width:100%;border-collapse:collapse;font-size:.82rem; }
    .stu-table th { padding:11px 14px;text-align:left;font-size:.66rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-4);background:var(--bg);border-bottom:1.5px solid var(--line);white-space:nowrap; }
    .stu-table td { padding:11px 14px;border-bottom:1px solid #f5f7fb;vertical-align:middle; }
    .stu-table tr:last-child td { border:none; }
    .stu-table tr:hover td { background:#fafbff; }
    .status-chip { display:inline-block;padding:3px 9px;border-radius:20px;font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em; }
    .status-chip.RESERVED { background:#fffbeb;color:#d97706;border:1px solid #fde68a; }
    .status-chip.PAID { background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0; }
    .status-chip.COMPLETED { background:var(--brand-light);color:#4f46e5;border:1px solid #c7d2fe; }
    .status-chip.CANCELLED { background:#fff7f7;color:#dc2626;border:1px solid #fecaca; }
    /* Modal */
    .modal-overlay { position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);animation:fadeinov .15s ease; }
    @keyframes fadeinov { from{opacity:0} to{opacity:1} }
    .modal-box { background:var(--surface);border-radius:20px;width:100%;max-width:560px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.2);animation:slideUp .2s ease; }
    @keyframes slideUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
    .modal-head { padding:18px 22px;border-bottom:1.5px solid var(--line);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--surface);z-index:1;border-radius:20px 20px 0 0; }
    .modal-head h3 { margin:0;font-size:.92rem;font-weight:800;color:var(--ink); }
    .modal-body { padding:22px; }
    /* Chips/badges */
    .chip-DRAFT { background:#f1f5f9;color:#64748b; }
    .chip-PUBLISHED { background:#dcfce7;color:#16a34a; }
    .chip-INACTIVE { background:#fef9c3;color:#92400e; }
    .chip-REMOVED,.chip-ARCHIVED { background:#fee2e2;color:#991b1b; }
    /* Utils */
    .w-full { width:100%; }
    .flex { display:flex; }
    .items-center { align-items:center; }
    .gap-2 { gap:8px; }
    .gap-3 { gap:12px; }
    .flex-wrap { flex-wrap:wrap; }
    .justify-between { justify-content:space-between; }
    .text-muted { color:#64748b; }
    .font-bold { font-weight:700; }
    .font-900 { font-weight:900; }
    .truncate { overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
    .skel { background:linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:6px;height:14px; }
    @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
    /* Enrollment badge suggestion box */
    .suggest-box { background:linear-gradient(135deg,#eff6ff,#faf5ff);border:1.5px solid #c7d2fe;border-radius:12px;padding:14px 16px; }
  `],
  template: `
<!-- ════════════════════════════════════════════════════════════
     LIST VIEW
════════════════════════════════════════════════════════════ -->
@if (view() === 'list') {
  <div>
    <!-- Page head -->
    <div class="page-head">
      <div>
        <h1 class="page-title">
          <div class="page-title-icon"><span class="material-symbols-rounded" style="color:#fff;font-size:1.1rem;">school</span></div>
          Course Management
        </h1>
        <p class="page-sub">Create courses, manage batches, track seats and student enrollments</p>
      </div>
      <div class="flex gap-2 flex-wrap">
        <button class="btn btn-ghost btn-sm" (click)="loadCourses()">
          <span class="material-symbols-rounded" style="font-size:1rem;">refresh</span> Refresh
        </button>
        <button class="btn btn-primary btn-sm" (click)="startCreate()">
          <span class="material-symbols-rounded" style="font-size:1rem;">add</span> New Course
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-row">
      <div class="stat-card blue">
        <div class="stat-val">{{ stats().total }}</div>
        <div class="stat-lbl">Total Courses</div>
        <div class="stat-sub">{{ stats().published }} published</div>
      </div>
      <div class="stat-card green">
        <div class="stat-val">{{ stats().openBatches }}</div>
        <div class="stat-lbl">Open Batches</div>
        <div class="stat-sub">{{ stats().totalBatches }} total batches</div>
      </div>
      <div class="stat-card amber">
        <div class="stat-val">{{ stats().seatsAvailable }}</div>
        <div class="stat-lbl">Seats Available</div>
        <div class="stat-sub">{{ stats().seatsBooked }} booked</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-val">{{ stats().paidEnrollments }}</div>
        <div class="stat-lbl">Paid Students</div>
        <div class="stat-sub">This month</div>
      </div>
    </div>

    <!-- Search / filter bar -->
    <div class="flex gap-3 items-center flex-wrap" style="margin-bottom:16px;">
      <div style="flex:1;min-width:200px;position:relative;">
        <span class="material-symbols-rounded" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:1rem;color:#94a3b8;">search</span>
        <input class="input" style="padding-left:38px;" placeholder="Search courses…"
          [(ngModel)]="searchQ" (input)="applyFilter()">
      </div>
      <select class="select" style="width:140px;" [(ngModel)]="filterStatus" (change)="applyFilter()">
        <option value="">All Status</option>
        @for (s of ['DRAFT','PUBLISHED','INACTIVE','ARCHIVED']; track s) {
          <option [value]="s">{{ s }}</option>
        }
      </select>
    </div>

    <!-- Loading -->
    @if (loading()) {
      <div style="display:flex;flex-direction:column;gap:10px;">
        @for (i of [1,2,3]; track i) {
          <div style="background:#fff;border-radius:14px;padding:18px 20px;border:1.5px solid #f1f5f9;">
            <div class="skel" style="width:40%;height:16px;margin-bottom:10px;"></div>
            <div class="skel" style="width:70%;height:10px;margin-bottom:8px;"></div>
            <div class="skel" style="width:30%;height:10px;"></div>
          </div>
        }
      </div>
    } @else if (filteredCourses().length === 0) {
      <div style="text-align:center;padding:60px 20px;background:#f8fafc;border-radius:16px;border:2px dashed #e2e8f0;">
        <span class="material-symbols-rounded" style="font-size:3rem;color:#cbd5e1;display:block;margin-bottom:12px;">school</span>
        <h3 style="margin:0 0 8px;color:#374151;">No courses found</h3>
        <p style="color:#94a3b8;margin:0 0 16px;">Create your first course to get started</p>
        <button class="btn btn-primary" (click)="startCreate()">
          <span class="material-symbols-rounded" style="font-size:1rem;">add</span> Create Course
        </button>
      </div>
    } @else {
      @for (c of filteredCourses(); track c.id) {
        <div class="course-row">
          <div class="flex justify-between items-start gap-3">
            <div style="flex:1;min-width:0;">
              <div class="flex items-center gap-2 flex-wrap" style="margin-bottom:6px;">
                <h3 class="course-title truncate">{{ c.title }}</h3>
                <span class="badge" [class]="'chip-'+c.status" style="font-size:.65rem;padding:2px 8px;border-radius:20px;font-weight:800;">{{ c.status }}</span>
                @if (c.modules && c.modules.length > 0) {
                  <span style="font-size:.65rem;padding:2px 7px;border-radius:20px;background:#eef2ff;color:#4f46e5;font-weight:700;border:1px solid #c7d2fe;">
                    {{ c.modules.length }} modules
                  </span>
                }
              </div>
              <div class="course-meta">
                <span class="mi"><span class="material-symbols-rounded">payments</span> ₹{{ c.price | number:'1.0-0' }}</span>
                <span class="mi"><span class="material-symbols-rounded">book_online</span> Booking ₹{{ c.bookingAmount | number:'1.0-0' }}</span>
                <span class="mi"><span class="material-symbols-rounded">person</span> {{ c.trainerName || 'TBD' }}</span>
                <span class="mi"><span class="material-symbols-rounded">location_on</span> {{ c.location || 'TBD' }}</span>
                @if (c.durationLabel) { <span class="mi"><span class="material-symbols-rounded">schedule</span> {{ c.durationLabel }}</span> }
              </div>

              <!-- Seat progress -->
              <div style="margin-top:10px;">
                <div class="flex justify-between" style="font-size:.72rem;color:#64748b;margin-bottom:3px;">
                  <span>{{ c.seatsBooked }} / {{ c.seatCapacity }} seats booked</span>
                  <span>{{ c.seatsAvailable }} available</span>
                </div>
                <div class="seat-bar">
                  <div class="seat-fill" [class]="seatColor(c)"
                    [style.width]="seatPct(c) + '%'"></div>
                </div>
              </div>

              <!-- Batch pills -->
              @if (c.batches && c.batches.length > 0) {
                <div class="flex flex-wrap gap-2" style="margin-top:10px;">
                  @for (b of c.batches; track b.id) {
                    <span class="batch-pill" [class]="b.status" (click)="openBatchView(c, b.id)">
                      <span class="material-symbols-rounded" style="font-size:.75rem;">group</span>
                      {{ b.batchCode }} · {{ b.seatsAvailable }}/{{ b.seatCapacity }}
                      @if (b.startDate) { · {{ b.startDate | date:'d MMM' }} }
                    </span>
                  }
                </div>
              }
            </div>

            <!-- Actions -->
            <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;align-items:flex-end;">
              <div class="flex gap-2">
                <button class="btn btn-primary btn-sm" (click)="openBatchView(c)">
                  <span class="material-symbols-rounded" style="font-size:.9rem;">groups</span> Batches
                </button>
                <button class="btn btn-outline btn-sm" (click)="startEdit(c)">
                  <span class="material-symbols-rounded" style="font-size:.9rem;">edit</span> Edit
                </button>
              </div>
              <!-- Status quick change -->
              <div class="flex gap-1 flex-wrap">
                @for (s of ['DRAFT','PUBLISHED','INACTIVE']; track s) {
                  <button class="btn btn-xs" [class]="c.status === s ? 'btn-dark' : 'btn-ghost'"
                    style="font-size:.65rem;padding:2px 8px;"
                    [disabled]="c.status === s"
                    (click)="changeStatus(c, s)">
                    {{ s }}
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      }
    }
  </div>
}

<!-- ════════════════════════════════════════════════════════════
     CREATE / EDIT VIEW
════════════════════════════════════════════════════════════ -->
@if (view() === 'create' || view() === 'edit') {
  <div>
    <!-- Back + head -->
    <div class="page-head">
      <div>
        <button class="btn btn-ghost btn-sm" style="margin-bottom:8px;" (click)="view.set('list')">
          <span class="material-symbols-rounded" style="font-size:.9rem;">arrow_back</span> Back to Courses
        </button>
        <h1 class="page-title" style="font-size:1.25rem;">
          <div class="page-title-icon" style="width:34px;height:34px;"><span class="material-symbols-rounded" style="color:#fff;font-size:.95rem;">{{ view() === 'create' ? 'add' : 'edit' }}</span></div>
          {{ view() === 'create' ? 'Create New Course' : 'Edit Course' }}
        </h1>
        <p class="page-sub">{{ view() === 'create' ? 'Set up course details and add structured modules' : 'Updating: ' + (editingCourse()?.title || '') }}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-ghost btn-sm" (click)="view.set('list')">Cancel</button>
        <button class="btn btn-primary btn-sm" (click)="submitCourse()" [disabled]="saving() || courseForm.invalid">
          @if (saving()) { <mat-spinner diameter="16" style="margin-right:6px;"></mat-spinner> }
          <span class="material-symbols-rounded" style="font-size:.9rem;">save</span>
          {{ view() === 'create' ? 'Create Course' : 'Update Course' }}
        </button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 400px;gap:20px;align-items:start;">

      <!-- Left: Course details + modules -->
      <div style="display:flex;flex-direction:column;gap:16px;">

        <!-- Basic info -->
        <div class="form-panel">
          <div class="form-panel-head">
            <h2><span class="head-icon" style="background:#eef2ff;"><span class="material-symbols-rounded" style="color:#6366f1;font-size:1.1rem;">info</span></span> Basic Information</h2>
          </div>
          <div class="form-body">
            <form [formGroup]="courseForm">
              <div class="form-grid-2" style="margin-bottom:14px;">
                <mat-form-field appearance="outline">
                  <mat-label>Course Title *</mat-label>
                  <input matInput formControlName="title" (blur)="autoSlug()">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Slug (URL) *</mat-label>
                  <input matInput formControlName="slug">
                </mat-form-field>
              </div>
              <mat-form-field appearance="outline" class="w-full" style="margin-bottom:14px;">
                <mat-label>Course Summary *</mat-label>
                <textarea matInput formControlName="summary" rows="3" placeholder="Describe what this course is about and who it's for…"></textarea>
              </mat-form-field>
              <div class="form-grid-3" style="margin-bottom:14px;">
                <mat-form-field appearance="outline">
                  <mat-label>Course Price (₹) *</mat-label>
                  <input matInput type="number" formControlName="price" min="0">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Booking Amount (₹)</mat-label>
                  <input matInput type="number" formControlName="bookingAmount" min="0">
                  <mat-hint>Amount to pay at enrollment</mat-hint>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Duration</mat-label>
                  <input matInput formControlName="durationLabel" placeholder="e.g. 30 Days, 6 Weeks">
                </mat-form-field>
              </div>
              <div class="form-grid-2" style="margin-bottom:14px;">
                <mat-form-field appearance="outline">
                  <mat-label>Head Trainer</mat-label>
                  <input matInput formControlName="trainerName">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Location</mat-label>
                  <input matInput formControlName="location" placeholder="Pune / Online / Hybrid">
                </mat-form-field>
              </div>
              <div class="form-grid-2" style="margin-bottom:14px;">
                <mat-form-field appearance="outline">
                  <mat-label>Certification</mat-label>
                  <input matInput formControlName="certification" placeholder="e.g. Industry Certified">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Status</mat-label>
                  <mat-select formControlName="status">
                    @for (s of ['DRAFT','PUBLISHED','INACTIVE','ARCHIVED']; track s) {
                      <mat-option [value]="s">{{ s }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              <div class="form-grid-2" style="margin-bottom:14px;">
                <mat-form-field appearance="outline">
                  <mat-label>Course Start Date</mat-label>
                  <input matInput type="date" formControlName="startDate">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Course End Date</mat-label>
                  <input matInput type="date" formControlName="endDate">
                </mat-form-field>
              </div>

              <!-- Image -->
              <mat-form-field appearance="outline" class="w-full" style="margin-bottom:8px;">
                <mat-label>Course Image URL</mat-label>
                <input matInput formControlName="imageUrl" placeholder="https://... or upload below">
              </mat-form-field>
              <div class="flex gap-2 flex-wrap">
                <label style="display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border:1.5px solid #e2e8f0;border-radius:8px;cursor:pointer;font-size:.78rem;background:#f8fafc;position:relative;overflow:hidden;">
                  <span class="material-symbols-rounded" style="font-size:1rem;">upload_file</span> Upload Image
                  <input type="file" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;" (change)="uploadCourseImage($event)">
                </label>
                <label style="display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border:1.5px solid #e2e8f0;border-radius:8px;cursor:pointer;font-size:.78rem;background:#f8fafc;position:relative;overflow:hidden;">
                  <span class="material-symbols-rounded" style="font-size:1rem;">photo_camera</span> Take Photo
                  <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" style="position:absolute;inset:0;opacity:0;cursor:pointer;" (change)="uploadCourseImage($event)">
                </label>
                @if (courseForm.get('imageUrl')?.value) {
                  <img [src]="courseForm.get('imageUrl')!.value | mediaUrl" style="height:40px;width:60px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;" onerror="this.style.display='none'">
                }
              </div>
            </form>
          </div>
        </div>

        <!-- What students will learn -->
        <div class="form-panel">
          <div class="form-panel-head">
            <h2><span class="head-icon" style="background:#f0fdf4;"><span class="material-symbols-rounded" style="color:#16a34a;font-size:1.1rem;">check_circle</span></span> What Students Will Learn</h2>
          </div>
          <div class="form-body">
            <div class="section-label">Outcomes (one per line)</div>
            <textarea class="input" rows="5" style="font-family:inherit;resize:vertical;width:100%;box-sizing:border-box;"
              [formControl]="outcomesCtrl"
              placeholder="Learn chip-level repair&#10;Diagnose motherboard faults&#10;Get industry-recognized certificate&#10;Start your own repair business"></textarea>
            <p style="font-size:.72rem;color:#94a3b8;margin:6px 0 0;">Each line becomes a bullet point shown to students before they enroll.</p>
          </div>
        </div>

        <!-- Course Modules -->
        <div class="form-panel">
          <div class="form-panel-head">
            <h2><span class="head-icon" style="background:#f5f3ff;"><span class="material-symbols-rounded" style="color:#7c3aed;font-size:1.1rem;">view_module</span></span> Course Modules</h2>
            <div style="font-size:.75rem;color:#64748b;">{{ modulesArray.length }} modules · {{ totalModuleHours() }}h total</div>
          </div>
          <div class="form-body">
            <p style="font-size:.82rem;color:#475569;margin:0 0 14px;">Define each module covered in this course. Students see this before enrolling. Click a module to expand and add topics.</p>

            <!-- Quick add by count -->
            @if (modulesArray.length === 0) {
              <div style="background:#eff6ff;border:1.5px dashed #bfdbfe;border-radius:12px;padding:18px;margin-bottom:14px;text-align:center;">
                <p style="font-size:.85rem;font-weight:700;color:#1d4ed8;margin:0 0 12px;">How many modules does this course have?</p>
                <div class="flex gap-2 items-center flex-wrap" style="justify-content:center;">
                  @for (n of [3,4,5,6,8,10,12]; track n) {
                    <button class="quick-count" (click)="addModules(n)">{{ n }}</button>
                  }
                  <input type="number" class="input" style="width:70px;padding:7px;text-align:center;" [(ngModel)]="customModuleCount" min="1" max="50" placeholder="N">
                  <button class="btn btn-primary btn-sm" (click)="addModules(customModuleCount)" [disabled]="!customModuleCount">
                    Add {{ customModuleCount || '' }}
                  </button>
                </div>
              </div>
            }

            <!-- Module list -->
            <div class="mod-editor">
              <div class="mod-editor-head">
                <span style="font-size:.75rem;font-weight:700;color:#64748b;">{{ modulesArray.length }} Module(s)</span>
                <button class="btn btn-outline btn-sm" (click)="addOneModule()" style="font-size:.75rem;padding:4px 10px;">
                  <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> Add Module
                </button>
              </div>
              @for (ctrl of modulesArray.controls; track $index; let i = $index) {
                <div class="mod-item" [formGroup]="getModuleGroup(i)">
                  <div class="mod-item-head" (click)="toggleModuleOpen(i)">
                    <div class="mod-num">{{ i + 1 }}</div>
                    <input class="input" style="flex:1;border:none;background:transparent;padding:4px 0;font-weight:700;font-size:.85rem;outline:none;"
                      formControlName="title" placeholder="Module {{ i+1 }} title…"
                      (click)="$event.stopPropagation()">
                    <div class="flex items-center gap-2">
                      <input type="number" class="input" style="width:55px;padding:4px;text-align:center;font-size:.78rem;"
                        formControlName="durationHours" placeholder="hrs" min="0"
                        (click)="$event.stopPropagation()" title="Duration in hours">
                      <button type="button" style="background:none;border:none;cursor:pointer;color:#94a3b8;padding:2px;" (click)="$event.stopPropagation();moveModule(i,-1)" [disabled]="i===0" title="Move up">
                        <span class="material-symbols-rounded" style="font-size:1rem;">arrow_upward</span>
                      </button>
                      <button type="button" style="background:none;border:none;cursor:pointer;color:#94a3b8;padding:2px;" (click)="$event.stopPropagation();moveModule(i,1)" [disabled]="i===modulesArray.length-1" title="Move down">
                        <span class="material-symbols-rounded" style="font-size:1rem;">arrow_downward</span>
                      </button>
                      <button type="button" style="background:none;border:none;cursor:pointer;color:#ef4444;padding:2px;" (click)="$event.stopPropagation();removeModule(i)" title="Remove module">
                        <span class="material-symbols-rounded" style="font-size:1rem;">delete</span>
                      </button>
                      <span class="material-symbols-rounded" style="font-size:1rem;color:#94a3b8;transition:transform .2s;" [style.transform]="openModules.has(i) ? 'rotate(180deg)' : ''">expand_more</span>
                    </div>
                  </div>

                  @if (openModules.has(i)) {
                    <div class="mod-body">
                      <!-- Description -->
                      <mat-form-field appearance="outline" class="w-full" style="margin-bottom:10px;">
                        <mat-label>Module Description</mat-label>
                        <textarea matInput formControlName="description" rows="2"
                          placeholder="Brief overview of what's covered in this module…"></textarea>
                      </mat-form-field>

                      <!-- Icon -->
                      <mat-form-field appearance="outline" style="width:200px;margin-bottom:10px;">
                        <mat-label>Module Icon</mat-label>
                        <mat-select formControlName="iconName">
                          @for (ic of icons; track ic) {
                            <mat-option [value]="ic">
                              <span class="material-symbols-rounded" style="font-size:1rem;vertical-align:middle;margin-right:6px;">{{ ic }}</span>{{ ic }}
                            </mat-option>
                          }
                        </mat-select>
                      </mat-form-field>

                      <!-- Topic bullet points -->
                      <div style="margin-top:2px;">
                        <div class="section-label" style="margin-bottom:6px;">Topics (bullet points students see)</div>
                        @for (ptCtrl of getPoints(i).controls; track $index; let j = $index) {
                          <div class="pt-row">
                            <span style="color:#6366f1;font-weight:900;flex-shrink:0;">•</span>
                            <input class="pt-input" [formControl]="getPointCtrl(i,j)"
                              placeholder="e.g. Understanding circuit boards and components">
                            <button type="button" style="background:none;border:none;cursor:pointer;color:#94a3b8;padding:4px;flex-shrink:0;" (click)="removePoint(i,j)">
                              <span class="material-symbols-rounded" style="font-size:.9rem;">close</span>
                            </button>
                          </div>
                        }
                        <button type="button" class="add-pt-btn" (click)="addPoint(i)">
                          <span class="material-symbols-rounded" style="font-size:.9rem;vertical-align:middle;">add</span>
                          Add Topic
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }
              @if (modulesArray.length === 0) {
                <div style="padding:20px;text-align:center;color:#94a3b8;font-size:.82rem;">
                  No modules yet. Use the quick-add above or click "Add Module".
                </div>
              }
            </div>

            <!-- Module total summary -->
            @if (modulesArray.length > 0) {
              <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;font-size:.78rem;color:#64748b;">
                <span>{{ modulesArray.length }} modules · {{ totalModuleHours() }} total hours</span>
                <button type="button" style="background:none;border:none;color:#ef4444;font-size:.75rem;cursor:pointer;" (click)="clearAllModules()">Clear all</button>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Right: Sidebar -->
      <div style="display:flex;flex-direction:column;gap:14px;position:sticky;top:80px;">
        <!-- Save card -->
        <div class="form-panel">
          <div class="form-panel-head">
            <h2><span class="head-icon" style="background:#f0fdf4;"><span class="material-symbols-rounded" style="color:#16a34a;font-size:1.1rem;">publish</span></span> Publish</h2>
          </div>
          <div class="form-body" style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:.78rem;color:#64748b;">
              Status: <strong [class]="'chip-'+courseForm.get('status')?.value" style="padding:1px 6px;border-radius:4px;">{{ courseForm.get('status')?.value }}</strong>
            </div>
            <button class="btn btn-primary w-full justify-center" (click)="submitCourse()" [disabled]="saving() || courseForm.invalid">
              @if (saving()) { <mat-spinner diameter="16" style="margin-right:6px;"></mat-spinner> }
              <span class="material-symbols-rounded" style="font-size:.9rem;">save</span>
              {{ view() === 'create' ? 'Create Course' : 'Save Changes' }}
            </button>
            @if (view() === 'edit') {
              <button class="btn btn-outline w-full justify-center" (click)="openBatchView(editingCourse()!)">
                <span class="material-symbols-rounded" style="font-size:.9rem;">groups</span> Manage Batches
              </button>
            }
            <button class="btn btn-ghost w-full justify-center" (click)="view.set('list')">Cancel</button>
          </div>
        </div>

        <!-- Default batch on create -->
        @if (view() === 'create') {
          <div class="form-panel">
            <div class="form-panel-head">
              <h2><span class="head-icon" style="background:#fffbeb;"><span class="material-symbols-rounded" style="color:#d97706;font-size:1.1rem;">event</span></span> Initial Batch</h2>
            </div>
            <div class="form-body">
              <p style="font-size:.78rem;color:#64748b;margin:0 0 12px;">Optionally create a first batch when saving. You can add more batches after.</p>
              <div style="display:flex;flex-direction:column;gap:10px;" [formGroup]="initBatchForm">
                <mat-form-field appearance="outline">
                  <mat-label>Batch Code</mat-label>
                  <input matInput formControlName="batchCode" placeholder="BATCH-JUN-01">
                </mat-form-field>
                <div class="form-grid-2">
                  <mat-form-field appearance="outline">
                    <mat-label>Total Seats</mat-label>
                    <input matInput type="number" formControlName="seatCapacity" min="1">
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Status</mat-label>
                    <mat-select formControlName="status">
                      <mat-option value="DRAFT">DRAFT</mat-option>
                      <mat-option value="OPEN">OPEN</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
                <div class="form-grid-2">
                  <mat-form-field appearance="outline">
                    <mat-label>Start Date</mat-label>
                    <input matInput type="date" formControlName="startDate">
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>End Date</mat-label>
                    <input matInput type="date" formControlName="endDate">
                  </mat-form-field>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Course checklist -->
        <div class="form-panel">
          <div class="form-panel-head">
            <h2><span class="head-icon" style="background:#f0fdfa;"><span class="material-symbols-rounded" style="color:#0891b2;font-size:1.1rem;">checklist</span></span> Readiness</h2>
          </div>
          <div class="form-body">
            <div style="display:flex;flex-direction:column;gap:6px;">
              @for (check of readiness(); track check.label) {
                <div class="flex items-center gap-2" style="font-size:.8rem;">
                  <span class="material-symbols-rounded" style="font-size:1rem;" [style.color]="check.ok ? '#16a34a' : '#94a3b8'">
                    {{ check.ok ? 'check_circle' : 'radio_button_unchecked' }}
                  </span>
                  <span [style.color]="check.ok ? '#374151' : '#94a3b8'">{{ check.label }}</span>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
}

<!-- ════════════════════════════════════════════════════════════
     BATCH MANAGEMENT VIEW
════════════════════════════════════════════════════════════ -->
@if (view() === 'batch') {
  <div>
    <!-- Header -->
    <div class="page-head">
      <div>
        <button class="btn btn-ghost btn-sm" style="margin-bottom:8px;" (click)="view.set('list')">
          <span class="material-symbols-rounded" style="font-size:.9rem;">arrow_back</span> Back to Courses
        </button>
        <h1 class="page-title">{{ batchData()?.course?.title }}</h1>
        <p class="page-sub">Batch management · Seat tracking · Student enrollments</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-ghost btn-sm" (click)="reloadBatch()">
          <span class="material-symbols-rounded" style="font-size:.9rem;">refresh</span>
        </button>
        <button class="btn btn-primary btn-sm" (click)="openBatchModal(null)">
          <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> New Batch
        </button>
        <button class="btn btn-outline btn-sm" (click)="startEdit(batchData()!.course)">
          <span class="material-symbols-rounded" style="font-size:.9rem;">edit</span> Edit Course
        </button>
      </div>
    </div>

    @if (batchLoading()) {
      <div style="text-align:center;padding:60px;color:#94a3b8;">
        <mat-spinner diameter="36" style="margin:0 auto;"></mat-spinner>
        <p style="margin-top:12px;">Loading batch data…</p>
      </div>
    } @else if (batchData()) {
      <div class="batch-layout">

        <!-- Sidebar: batch list -->
        <div class="batch-sidebar">
          <div class="batch-sbar-head">
            <div style="font-size:.75rem;font-weight:800;text-transform:uppercase;color:#64748b;">
              Batches ({{ batchData()!.batches.length }})
            </div>
          </div>
          @for (b of batchData()!.batches; track b.id) {
            <div class="batch-item" [class.active]="activeBatchId() === b.id" (click)="selectBatch(b.id)">
              <div class="flex justify-between items-start">
                <div>
                  <div style="font-size:.85rem;font-weight:700;color:#1e293b;">{{ b.batchCode }}</div>
                  @if (b.title) { <div style="font-size:.72rem;color:#64748b;">{{ b.title }}</div> }
                </div>
                <span class="batch-pill" [class]="b.status" style="pointer-events:none;">{{ b.status }}</span>
              </div>
              <!-- Mini seat bar -->
              <div style="margin-top:7px;">
                <div style="font-size:.68rem;color:#94a3b8;margin-bottom:2px;">{{ b.seatsBooked }}/{{ b.seatCapacity }} seats</div>
                <div class="seat-bar" style="height:4px;">
                  <div class="seat-fill" [class]="seatColorBatch(b)" [style.width]="batchSeatPct(b) + '%'"></div>
                </div>
              </div>
              @if (b.startDate) {
                <div style="font-size:.68rem;color:#94a3b8;margin-top:4px;">
                  {{ b.startDate | date:'d MMM yyyy' }}
                  @if (b.endDate) { → {{ b.endDate | date:'d MMM yyyy' }} }
                </div>
              }
            </div>
          }
          @if (batchData()!.batches.length === 0) {
            <div style="padding:20px;text-align:center;color:#94a3b8;font-size:.8rem;">No batches yet</div>
          }
        </div>

        <!-- Main: selected batch details -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          @if (activeBatch()) {
            <!-- Batch header -->
            <div class="form-panel">
              <div class="form-panel-head">
                <h2>
                  <span class="material-symbols-rounded" style="color:#d97706;">event</span>
                  {{ activeBatch()!.batchCode }}
                  @if (activeBatch()!.title) { — {{ activeBatch()!.title }} }
                </h2>
                <div class="flex gap-2">
                  <button class="btn btn-outline btn-sm" (click)="openBatchModal(activeBatch()!)">
                    <span class="material-symbols-rounded" style="font-size:.9rem;">edit</span> Edit
                  </button>
                  <button class="btn btn-ghost btn-sm" (click)="exportStudents()">
                    <span class="material-symbols-rounded" style="font-size:.9rem;">download</span> Export
                  </button>
                </div>
              </div>
              <div class="form-body">
                <!-- Seat summary -->
                <div class="seat-summary">
                  <div class="seat-box total">
                    <div class="val" style="color:#4f46e5;">{{ activeBatch()!.seatCapacity }}</div>
                    <div class="lbl">Total</div>
                  </div>
                  <div class="seat-box booked">
                    <div class="val" style="color:#d97706;">{{ activeBatch()!.seatsBooked }}</div>
                    <div class="lbl">Booked</div>
                  </div>
                  <div class="seat-box avail">
                    <div class="val" style="color:#16a34a;">{{ activeBatch()!.seatsAvailable }}</div>
                    <div class="lbl">Available</div>
                  </div>
                </div>

                <!-- Online / Offline breakdown -->
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
                  <div style="background:#fff7ed;border:1.5px solid #fed7aa;border-radius:10px;padding:10px 12px;display:flex;align-items:center;gap:8px;">
                    <span class="material-symbols-rounded" style="color:#ea580c;font-size:1.2rem;">person_pin</span>
                    <div>
                      <div style="font-size:1.1rem;font-weight:900;color:#ea580c;">{{ activeBatch()!.offlineSeatsBooked || 0 }}</div>
                      <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;color:#9a3412;">Offline / Walk-in</div>
                    </div>
                  </div>
                  <div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:10px;padding:10px 12px;display:flex;align-items:center;gap:8px;">
                    <span class="material-symbols-rounded" style="color:#2563eb;font-size:1.2rem;">language</span>
                    <div>
                      <div style="font-size:1.1rem;font-weight:900;color:#2563eb;">{{ activeBatch()!.onlineSeatsBooked || 0 }}</div>
                      <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;color:#1e40af;">Online Students</div>
                    </div>
                  </div>
                </div>

                <!-- Seat progress bar -->
                <div style="margin-bottom:14px;">
                  <div style="font-size:.72rem;color:#64748b;margin-bottom:4px;">
                    {{ batchSeatPct(activeBatch()!) }}% filled
                    @if (activeBatch()!.seatsAvailable === 0) {
                      <span style="color:#ef4444;font-weight:700;margin-left:6px;">🔴 FULL — Auto-suggest next batch enabled</span>
                    } @else if (activeBatch()!.seatsAvailable <= 3) {
                      <span style="color:#f59e0b;font-weight:700;margin-left:6px;">⚠ Only {{ activeBatch()!.seatsAvailable }} seats left</span>
                    }
                  </div>
                  <div class="seat-bar" style="height:10px;">
                    <div class="seat-fill" [class]="seatColorBatch(activeBatch()!)"
                      [style.width]="batchSeatPct(activeBatch()!) + '%'"></div>
                  </div>
                </div>

                <!-- Batch details grid -->
                <div class="form-grid-3" style="font-size:.8rem;">
                  <div><div class="section-label">Trainer</div><strong>{{ activeBatch()!.trainerName || '—' }}</strong></div>
                  <div><div class="section-label">Location</div><strong>{{ activeBatch()!.location || '—' }}</strong></div>
                  <div><div class="section-label">Schedule</div><strong>{{ activeBatch()!.scheduleLabel || '—' }}</strong></div>
                  <div><div class="section-label">Start Date</div><strong>{{ (activeBatch()!.startDate | date:'d MMM yyyy') || '—' }}</strong></div>
                  <div><div class="section-label">End Date</div><strong>{{ (activeBatch()!.endDate | date:'d MMM yyyy') || '—' }}</strong></div>
                  <div><div class="section-label">Booking Amt</div><strong>{{ activeBatch()!.bookingAmount ? '₹' + (activeBatch()!.bookingAmount | number:'1.0-0') : '—' }}</strong></div>
                </div>

                <!-- Batch status change -->
                <div style="margin-top:14px;padding-top:14px;border-top:1px solid #f1f5f9;">
                  <div class="section-label" style="margin-bottom:8px;">Change Status</div>
                  <div class="flex gap-2 flex-wrap">
                    @for (s of BATCH_STATUSES; track s) {
                      <button class="btn btn-sm" [class]="activeBatch()!.status === s ? 'btn-dark' : 'btn-ghost'"
                        [disabled]="activeBatch()!.status === s || saving()"
                        (click)="changeBatchStatus(activeBatch()!, s)">{{ s }}</button>
                    }
                  </div>
                </div>

                <!-- Suggest next batch if full -->
                @if (activeBatch()!.seatsAvailable === 0) {
                  <div class="suggest-box" style="margin-top:14px;">
                    <div style="font-weight:800;font-size:.85rem;color:#1e40af;margin-bottom:6px;">
                      <span class="material-symbols-rounded" style="font-size:1rem;vertical-align:middle;">lightbulb</span>
                      This batch is full! Create a next batch.
                    </div>
                    <p style="font-size:.78rem;color:#3730a3;margin:0 0 10px;">Students enrolling now will be automatically shown the next available batch.</p>
                    <button class="btn btn-primary btn-sm" (click)="suggestNextBatch()">
                      <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> Create Next Batch
                    </button>
                  </div>
                }
              </div>
            </div>

            <!-- Stats -->
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
              @for (st of batchStats(); track st.label) {
                <div style="background:#fff;border:1.5px solid #f1f5f9;border-radius:12px;padding:12px 14px;text-align:center;">
                  <div style="font-size:1.4rem;font-weight:900;" [style.color]="st.color">{{ st.value }}</div>
                  <div style="font-size:.68rem;font-weight:700;text-transform:uppercase;color:#94a3b8;margin-top:2px;">{{ st.label }}</div>
                </div>
              }
            </div>

            <!-- Students table -->
            <div class="form-panel">
              <div class="form-panel-head">
                <h2><span class="head-icon" style="background:#f0fdfa;"><span class="material-symbols-rounded" style="color:#0891b2;font-size:1.1rem;">group</span></span> Students ({{ batchData()!.students.totalElements }})</h2>
                <div class="flex gap-2">
                  <input class="input" style="width:180px;padding:6px 10px;font-size:.8rem;" placeholder="Search students…" [(ngModel)]="studentSearch" (input)="reloadStudents()">
                  <select class="select" style="width:130px;font-size:.8rem;padding:6px;" [(ngModel)]="studentStatusFilter" (change)="reloadStudents()">
                    <option value="">All Status</option>
                    @for (s of ENROLL_STATUSES; track s) { <option [value]="s">{{ s }}</option> }
                  </select>
                </div>
              </div>
              <div style="overflow-x:auto;">
                <table class="stu-table">
                  <thead>
                    <tr>
                      <th>Enrollment #</th>
                      <th>Student</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Batch</th>
                      <th>Enrolled</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (stu of batchData()!.students.content; track stu.enrollmentId) {
                      <tr>
                        <td style="font-family:monospace;font-size:.72rem;color:#64748b;">{{ stu.enrollmentNumber }}</td>
                        <td style="font-weight:700;">{{ stu.studentName }}</td>
                        <td style="color:#64748b;font-size:.78rem;">{{ stu.email }}</td>
                        <td style="color:#64748b;font-size:.78rem;">{{ stu.phone || '—' }}</td>
                        <td style="font-weight:700;">₹{{ stu.amount | number:'1.0-0' }}</td>
                        <td><span class="status-chip" [class]="stu.status">{{ stu.status }}</span></td>
                        <td style="font-size:.75rem;color:#64748b;">{{ stu.batchCode || '—' }}</td>
                        <td style="font-size:.72rem;color:#94a3b8;">{{ stu.enrolledAt | date:'d MMM yy' }}</td>
                        <td>
                          <div class="flex gap-1">
                            <select class="select" style="font-size:.72rem;padding:3px 6px;width:110px;"
                              [ngModel]="stu.status" (ngModelChange)="changeStudentStatus(stu.enrollmentId, $event)">
                              @for (s of ENROLL_STATUSES; track s) { <option [value]="s">{{ s }}</option> }
                            </select>
                            @if (batchData()!.batches.length > 1) {
                              <select class="select" style="font-size:.72px;padding:3px 6px;width:110px;"
                                [ngModel]="stu.batchId || ''"
                                (ngModelChange)="moveStudentBatch(stu.enrollmentId, $event)">
                                <option value="">Move to…</option>
                                @for (b of batchData()!.batches; track b.id) {
                                  <option [value]="b.id" [disabled]="b.id === stu.batchId">{{ b.batchCode }}</option>
                                }
                              </select>
                            }
                          </div>
                        </td>
                      </tr>
                    } @empty {
                      <tr><td colspan="9" style="text-align:center;padding:30px;color:#94a3b8;">No students enrolled in this batch yet.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          } @else {
            <div style="text-align:center;padding:60px 20px;background:#fff;border-radius:16px;border:1.5px solid #f1f5f9;color:#94a3b8;">
              <span class="material-symbols-rounded" style="font-size:3rem;display:block;margin-bottom:12px;">event</span>
              <p>Select a batch from the list or create a new one</p>
              <button class="btn btn-primary btn-sm" (click)="openBatchModal(null)">
                <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> Create First Batch
              </button>
            </div>
          }
        </div>
      </div>
    }
  </div>
}

<!-- ── BATCH CREATE / EDIT MODAL ───────────────────────────── -->
@if (batchModalOpen()) {
  <div class="modal-overlay" (click)="batchModalOpen.set(false)">
    <div class="modal-box" style="max-width:600px;" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <h3>{{ editingBatch() ? 'Edit Batch: ' + editingBatch()!.batchCode : 'Create New Batch' }}</h3>
        <button class="btn btn-ghost btn-icon btn-sm" (click)="batchModalOpen.set(false)"><span class="i sm">close</span></button>
      </div>
      <div class="modal-body">
        <form [formGroup]="batchForm" (ngSubmit)="submitBatch()" style="display:flex;flex-direction:column;gap:14px;">
          <div class="form-grid-2">
            <div class="field">
              <label class="label">Batch Code *</label>
              <input class="input" formControlName="batchCode" placeholder="BATCH-JUN-01">
            </div>
            <div class="field">
              <label class="label">Batch Title</label>
              <input class="input" formControlName="title" placeholder="June 2025 Batch">
            </div>
          </div>
          <div class="form-grid-3">
            <div class="field">
              <label class="label">Total Seats *</label>
              <input class="input" type="number" formControlName="seatCapacity" min="1">
              <span style="font-size:.7rem;color:var(--ink-3);">Online + offline combined</span>
            </div>
            <div class="field">
              <label class="label">Booking Amount (₹)</label>
              <input class="input" type="number" formControlName="bookingAmount" min="0">
              <span style="font-size:.7rem;color:var(--ink-3);">Overrides course default</span>
            </div>
            <div class="field">
              <label class="label">Status</label>
              <select class="select" formControlName="status">
                @for (s of BATCH_STATUSES; track s) { <option [value]="s">{{ s }}</option> }
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label class="label">Trainer Name</label>
              <input class="input" formControlName="trainerName">
            </div>
            <div class="field">
              <label class="label">Location</label>
              <input class="input" formControlName="location" placeholder="Classroom / Online">
            </div>
          </div>
          <div class="field">
            <label class="label">Schedule Label</label>
            <input class="input" formControlName="scheduleLabel" placeholder="Mon–Fri 10am–5pm">
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label class="label">Start Date</label>
              <input class="input" type="date" formControlName="startDate">
            </div>
            <div class="field">
              <label class="label">End Date</label>
              <input class="input" type="date" formControlName="endDate">
            </div>
          </div>
          <div class="field">
            <label class="label">Notes (internal)</label>
            <textarea class="input" formControlName="notes" rows="2" placeholder="Internal notes about this batch…" style="resize:vertical;"></textarea>
          </div>

          <!-- Seat info note -->
          <div style="background:#f0f9ff;border-radius:8px;padding:10px 12px;font-size:.78rem;color:#0369a1;">
            <strong>Seat Tracking:</strong> Total seats here covers both online AND offline students combined. To reserve offline seats, use the "Offline Enroll" tab in the sidebar. Online students book via the website. Seats update automatically as students enroll.
          </div>

          <div class="modal-footer" style="padding:0;border-top:none;">
            <button type="button" class="btn btn-secondary btn-sm" (click)="batchModalOpen.set(false)">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving() || batchForm.invalid">
              @if (saving()) { <div class="spinner white sm"></div> } @else { <span class="i sm">save</span> }
              {{ editingBatch() ? 'Update Batch' : 'Create Batch' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
}
  `
})
export class AdminCoursesComponent implements OnInit {
  private svc   = inject(PlatformService);
  private fb    = inject(FormBuilder);
  private snack = inject(MatSnackBar);

  // ── State ──────────────────────────────────────────────────
  readonly isMobile = (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
  readonly view          = signal<AdminView>('list');
  readonly courses       = signal<Course[]>([]);
  readonly filteredCourses = signal<Course[]>([]);
  readonly loading       = signal(false);
  readonly saving        = signal(false);
  readonly batchLoading  = signal(false);
  readonly batchData     = signal<CourseBatch | null>(null);
  readonly activeBatchId = signal<string | null>(null);
  readonly editingCourse = signal<Course | null>(null);
  readonly editingBatch  = signal<CourseBatchInfo | null>(null);
  readonly batchModalOpen= signal(false);

  searchQ = ''; filterStatus = '';
  studentSearch = ''; studentStatusFilter = '';
  customModuleCount = 4;
  openModules = new Set<number>();

  readonly BATCH_STATUSES = BATCH_STATUSES;
  readonly ENROLL_STATUSES = ENROLL_STATUSES;
  readonly icons = MODULE_ICONS;

  // ── Forms ───────────────────────────────────────────────────
  readonly outcomesCtrl = new FormControl('');

  readonly courseForm = this.fb.group({
    title:        ['', Validators.required],
    slug:         ['', Validators.required],
    summary:      ['', Validators.required],
    price:        [0,  Validators.required],
    bookingAmount:[0],
    durationLabel:[''],
    trainerName:  [''],
    location:     [''],
    certification:[''],
    imageUrl:     [''],
    startDate:    [''],
    endDate:      [''],
    status:       ['DRAFT', Validators.required],
    modules:      this.fb.array([]),
  });

  readonly initBatchForm = this.fb.group({
    batchCode:   [''],
    seatCapacity:[20, [Validators.required, Validators.min(1)]],
    status:      ['DRAFT'],
    startDate:   [''],
    endDate:     [''],
  });

  readonly batchForm = this.fb.group({
    batchCode:    ['', Validators.required],
    title:        [''],
    trainerName:  [''],
    location:     [''],
    scheduleLabel:[''],
    startDate:    [''],
    endDate:      [''],
    seatCapacity: [20, [Validators.required, Validators.min(1)]],
    bookingAmount:[null as number | null],
    status:       ['DRAFT', Validators.required],
    notes:        [''],
  });

  get modulesArray(): FormArray { return this.courseForm.get('modules') as FormArray; }

  // ── Computed ────────────────────────────────────────────────
  readonly stats = computed(() => {
    const list = this.courses();
    const batches = list.flatMap(c => c.batches || []);
    return {
      total:        list.length,
      published:    list.filter(c => c.status === 'PUBLISHED').length,
      totalBatches: batches.length,
      openBatches:  batches.filter(b => b.status === 'OPEN' || b.status === 'RUNNING').length,
      seatsBooked:  list.reduce((s, c) => s + (c.seatsBooked || 0), 0),
      seatsAvailable: list.reduce((s, c) => s + (c.seatsAvailable || 0), 0),
      paidEnrollments: 0,
    };
  });

  readonly activeBatch = computed((): CourseBatchInfo | null => {
    const data = this.batchData();
    if (!data) return null;
    return data.batches.find(b => b.id === this.activeBatchId()) || data.selectedBatch || null;
  });

  readonly batchStats = computed(() => {
    const d = this.batchData();
    if (!d) return [];
    return [
      { label: 'Reserved', value: d.reserved,  color: '#d97706' },
      { label: 'Paid',     value: d.paid,       color: '#16a34a' },
      { label: 'Completed',value: d.completed,  color: '#4f46e5' },
      { label: 'Cancelled',value: d.cancelled,  color: '#ef4444' },
    ];
  });

  readonly readiness = computed(() => {
    const f = this.courseForm.getRawValue();
    return [
      { label: 'Course title set',       ok: !!f.title },
      { label: 'Slug defined',           ok: !!f.slug },
      { label: 'Summary written',        ok: !!f.summary },
      { label: 'Price set',              ok: (f.price ?? 0) > 0 },
      { label: 'Course image added',     ok: !!f.imageUrl },
      { label: 'Trainer assigned',       ok: !!f.trainerName },
      { label: 'Modules defined',        ok: this.modulesArray.length > 0 },
      { label: 'Learning outcomes added',ok: !!this.outcomesCtrl.value?.trim() },
    ];
  });

  // ── Lifecycle ───────────────────────────────────────────────
  ngOnInit() { this.loadCourses(); }

  loadCourses() {
    this.loading.set(true);
    this.svc.adminCourses({ size: 100 }).subscribe({
      next: p => { this.courses.set(p.content); this.filteredCourses.set(p.content); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  applyFilter() {
    let list = [...this.courses()];
    if (this.searchQ) {
      const q = this.searchQ.toLowerCase();
      list = list.filter(c => c.title.toLowerCase().includes(q) || c.trainerName?.toLowerCase().includes(q));
    }
    if (this.filterStatus) list = list.filter(c => c.status === this.filterStatus);
    this.filteredCourses.set(list);
  }

  // ── Course Create / Edit ────────────────────────────────────
  startCreate() {
    this.editingCourse.set(null);
    this.courseForm.reset({ title:'', slug:'', summary:'', price:0, bookingAmount:0, durationLabel:'', trainerName:'', location:'', certification:'', imageUrl:'', startDate:'', endDate:'', status:'DRAFT' });
    this.clearAllModules();
    this.outcomesCtrl.setValue('');
    this.openModules.clear();
    this.initBatchForm.reset({ batchCode:'', seatCapacity:20, status:'DRAFT', startDate:'', endDate:'' });
    this.view.set('create');
  }

  startEdit(c: Course) {
    this.editingCourse.set(c);
    this.courseForm.patchValue({
      title: c.title, slug: c.slug, summary: c.summary,
      price: c.price, bookingAmount: c.bookingAmount || 0,
      durationLabel: c.durationLabel || '', trainerName: c.trainerName || '',
      location: c.location || '', certification: c.certification || '',
      imageUrl: c.imageUrl || '', startDate: c.startDate || '', endDate: c.endDate || '',
      status: c.status,
    });
    this.outcomesCtrl.setValue((c.outcomes || []).join('\n'));
    // Load modules
    while (this.modulesArray.length) this.modulesArray.removeAt(0);
    (c.modules || []).forEach(m => this.modulesArray.push(this.buildModuleGroup(m)));
    this.openModules.clear();
    this.view.set('edit');
  }

  autoSlug() {
    if (!this.courseForm.get('slug')?.value) {
      const slug = (this.courseForm.get('title')?.value || '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      this.courseForm.patchValue({ slug });
    }
  }

  submitCourse() {
    if (this.courseForm.invalid) { this.snack.open('Please fill all required fields', 'Dismiss', { duration: 3000 }); return; }
    const f = this.courseForm.getRawValue();
    const modules = this.modulesArray.controls.map((ctrl, idx) => ({
      title:             ctrl.get('title')!.value,
      description:       ctrl.get('description')!.value || undefined,
      durationHours:     +(ctrl.get('durationHours')!.value || 0),
      sortOrder:         idx + 1,
      iconName:          ctrl.get('iconName')!.value || undefined,
      descriptionPoints: (this.getPoints(idx).controls as FormControl[])
                           .map(c => c.value as string).filter(s => !!s?.trim()),
    }));
    const body: Record<string, unknown> = {
      title: f.title, slug: f.slug, summary: f.summary,
      price: f.price, bookingAmount: f.bookingAmount || 0,
      durationLabel: f.durationLabel || null, trainerName: f.trainerName || null,
      location: f.location || null, certification: f.certification || null,
      imageUrl: f.imageUrl || null, startDate: f.startDate || null, endDate: f.endDate || null,
      seatCapacity: this.view() === 'create' ? (this.initBatchForm.getRawValue().seatCapacity || 20) : (this.editingCourse()?.seatCapacity || 20), status: f.status,
      outcomes: (this.outcomesCtrl.value || '').split('\n').map((s: string) => s.trim()).filter(Boolean),
      modules,
    };

    // NOTE: we intentionally do NOT set body['batchCode']/body['seatCapacity'] here even when an
    // initial batch is configured below — the backend auto-creates a batch from those fields, which
    // combined with the explicit createCourseBatch() call further down used to create TWO batches
    // with the same code for every new course. The explicit call below is the single source of truth.
const ib = this.initBatchForm.getRawValue();
    if (this.view() === 'create' && ib.batchCode) {
      body['batchCode'] = ib.batchCode;
      body['seatCapacity'] = ib.seatCapacity;
    }
    
    this.saving.set(true);
    const req = this.editingCourse()
      ? this.svc.updateCourse(this.editingCourse()!.id, body)
      : this.svc.createCourse(body);

    req.subscribe({
      next: saved => {
        // After saving course, create batch separately if on create view and batch code provided
        const createBatch$ = (this.view() === 'create' && ib.batchCode)
          ? this.svc.createCourseBatch(saved.id, {
              batchCode:   ib.batchCode,
              seatCapacity:ib.seatCapacity,
              status:      ib.status,
              startDate:   ib.startDate || null,
              endDate:     ib.endDate || null,
              bookingAmount: saved.bookingAmount || 0,
            })
          : null;

        const finish = (c: Course) => {
          this.courses.update(list => this.editingCourse()
            ? list.map(x => x.id === c.id ? c : x)
            : [c, ...list]);
          this.filteredCourses.update(list => this.editingCourse()
            ? list.map(x => x.id === c.id ? c : x)
            : [c, ...list]);
          this.saving.set(false);
          this.snack.open(`Course "${c.title}" ${this.view() === 'create' ? 'created' : 'updated'}!`, 'OK', { duration: 3000 });
          this.view.set('list');
        };

        if (createBatch$) {
          createBatch$.subscribe({ next: () => finish(saved), error: () => finish(saved) });
        } else {
          finish(saved);
        }
      },
      error: e => { this.saving.set(false); this.snack.open(e?.error?.message || 'Save failed', 'Dismiss', { duration: 4000 }); },
    });
  }

  changeStatus(c: Course, status: string) {
    this.svc.updateCourseStatus(c.id, { status }).subscribe({
      next: updated => {
        this.courses.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.filteredCourses.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.snack.open('Status updated', 'OK', { duration: 2000 });
      },
      error: e => this.snack.open(e?.error?.message || 'Error', 'Dismiss', { duration: 3000 }),
    });
  }

  uploadCourseImage(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.svc.uploadFile('course', file).subscribe({
      next: r => { this.courseForm.patchValue({ imageUrl: r.url }); this.snack.open('Image uploaded', 'OK', { duration: 2000 }); },
      error: () => this.snack.open('Upload failed', 'Dismiss', { duration: 3000 }),
    });
    (event.target as HTMLInputElement).value = '';
  }

  // ── Modules ─────────────────────────────────────────────────
  private buildModuleGroup(m?: Partial<CourseModule>) {
    return this.fb.group({
      title:             [m?.title || '',    Validators.required],
      description:       [m?.description || ''],
      durationHours:     [m?.durationHours || 0],
      sortOrder:         [m?.sortOrder || this.modulesArray.length + 1],
      iconName:          [m?.iconName || 'book'],
      descriptionPoints: this.fb.array((m?.descriptionPoints || []).map(p => this.fb.control(p))),
    });
  }

  getModuleGroup(i: number) { return this.modulesArray.at(i) as ReturnType<typeof this.buildModuleGroup>; }
  getPoints(i: number): FormArray { return this.modulesArray.at(i).get('descriptionPoints') as FormArray; }
  getPointCtrl(i: number, j: number): FormControl { return this.getPoints(i).at(j) as FormControl; }

  addOneModule() { this.modulesArray.push(this.buildModuleGroup()); }
  addModules(n: number) { for (let i = 0; i < (n || 0); i++) this.addOneModule(); }
  removeModule(i: number) { this.modulesArray.removeAt(i); this.openModules.delete(i); }
  clearAllModules() { while (this.modulesArray.length) this.modulesArray.removeAt(0); this.openModules.clear(); }

  addPoint(i: number) { this.getPoints(i).push(this.fb.control('')); }
  removePoint(i: number, j: number) { this.getPoints(i).removeAt(j); }

  toggleModuleOpen(i: number) {
    if (this.openModules.has(i)) this.openModules.delete(i); else this.openModules.add(i);
  }

  moveModule(i: number, dir: number) {
    const j = i + dir;
    if (j < 0 || j >= this.modulesArray.length) return;
    const a = this.modulesArray.at(i);
    const b = this.modulesArray.at(j);
    this.modulesArray.setControl(i, b);
    this.modulesArray.setControl(j, a);
  }

  totalModuleHours(): number {
    return this.modulesArray.controls.reduce((s, ctrl) => s + +(ctrl.get('durationHours')?.value || 0), 0);
  }

  // ── Batch View ───────────────────────────────────────────────
  openBatchView(course: Course, batchId?: string) {
    this._batchCourseId = course.id;
    this.batchLoading.set(true);
    this.view.set('batch');
    this.studentSearch = ''; this.studentStatusFilter = '';
    this.svc.courseBatch(course.id, batchId ? { batchId } : {}).subscribe({
      next: data => {
        this.batchData.set(data);
        this.activeBatchId.set(data.selectedBatch?.id || data.batches[0]?.id || null);
        this.batchLoading.set(false);
      },
      error: () => { this.batchLoading.set(false); this.snack.open('Could not load batch data', 'Dismiss', { duration: 3000 }); },
    });
  }

  selectBatch(batchId: string) {
    const data = this.batchData();
    if (!data) return;
    this.activeBatchId.set(batchId);
    this.svc.courseBatch(data.course.id, { batchId }).subscribe({
      next: updated => this.batchData.set(updated),
      error: () => {},
    });
  }

  reloadBatch() {
    const d = this.batchData();
    if (!d) return;
    const batchId = this.activeBatchId();
    this.svc.courseBatch(d.course.id, batchId ? { batchId } : {}).subscribe({
      next: updated => { this.batchData.set(updated); if (!this.activeBatchId()) this.activeBatchId.set(updated.batches[0]?.id || null); },
    });
  }

  reloadStudents() {
    const d = this.batchData();
    if (!d) return;
    const batchId = this.activeBatchId();
    this.svc.courseBatch(d.course.id, {
      ...(batchId ? { batchId } : {}),
      keyword: this.studentSearch || null,
      status: this.studentStatusFilter || null,
    }).subscribe({ next: updated => this.batchData.set(updated) });
  }

  // ── Batch Modal ─────────────────────────────────────────────
  openBatchModal(b: CourseBatchInfo | null) {
    this.editingBatch.set(b);
    const d = this.batchData();
    if (b) {
      this.batchForm.patchValue({
        batchCode: b.batchCode, title: b.title || '', trainerName: b.trainerName || '',
        location: b.location || '', scheduleLabel: b.scheduleLabel || '',
        startDate: b.startDate || '', endDate: b.endDate || '',
        seatCapacity: b.seatCapacity, bookingAmount: b.bookingAmount || null,
        status: b.status, notes: b.notes || '',
      });
    } else {
      this.batchForm.reset({
        batchCode: '', title: '', trainerName: d?.course.trainerName || '',
        location: d?.course.location || '', scheduleLabel: '',
        startDate: '', endDate: '', seatCapacity: 20, bookingAmount: null,
        status: 'DRAFT', notes: '',
      });
    }
    this.batchModalOpen.set(true);
  }

  // Track the course we're managing batches for (persists even if batchData is loading)
  private _batchCourseId = '';

  submitBatch() {
    const d = this.batchData();
    const courseId = d?.course?.id || this._batchCourseId;
    if (!courseId || this.batchForm.invalid) {
      this.snack.open('Please fill all required fields (Batch Code is required)', 'Dismiss', { duration: 3000 });
      return;
    }
    const v = this.batchForm.getRawValue();
    const body = { ...v, startDate: v.startDate || null, endDate: v.endDate || null, bookingAmount: (v.bookingAmount && +v.bookingAmount > 0) ? v.bookingAmount : null };
    this.saving.set(true);
    const req = this.editingBatch()
      ? this.svc.updateCourseBatch(courseId, this.editingBatch()!.id, body as Record<string, unknown>)
      : this.svc.createCourseBatch(courseId, body as Record<string, unknown>);
    req.subscribe({
      next: (batch: CourseBatchInfo) => {
        this.saving.set(false);
        this.batchModalOpen.set(false);
        this.snack.open(`Batch "${batch.batchCode}" ${this.editingBatch() ? 'updated' : 'created'}!`, 'OK', { duration: 2500 });
        this.activeBatchId.set(batch.id);
        this.reloadBatch();
        this.svc.adminCourses({ size: 100 }).subscribe(p => { this.courses.set(p.content); this.filteredCourses.set(p.content); });
      },
      error: (e: any) => { this.saving.set(false); this.snack.open(e?.error?.message || 'Batch save failed. Check all required fields.', 'Dismiss', { duration: 5000 }); },
    });
  }

  changeBatchStatus(b: CourseBatchInfo, status: string) {
    if (b.status === status) return;
    this.svc.updateCourseBatchStatus(b.id, { status }).subscribe({
      next: () => { this.snack.open('Batch status updated', 'OK', { duration: 2000 }); this.reloadBatch(); },
      error: e => this.snack.open(e?.error?.message || 'Error', 'Dismiss', { duration: 3000 }),
    });
  }

  suggestNextBatch() {
    const active = this.activeBatch();
    if (!active) return;
    const nextCode = active.batchCode.replace(/(\d+)$/, (n) => String(+n + 1).padStart(2, '0'));
    this.batchForm.patchValue({
      batchCode: nextCode, title: '', trainerName: active.trainerName || '',
      location: active.location || '', scheduleLabel: active.scheduleLabel || '',
      seatCapacity: active.seatCapacity, bookingAmount: active.bookingAmount || null,
      status: 'OPEN',
    });
    this.editingBatch.set(null);
    this.batchModalOpen.set(true);
  }

  changeStudentStatus(enrollmentId: string, status: string) {
    this.svc.updateEnrollmentStatus(enrollmentId, { status }).subscribe({
      next: () => { this.snack.open('Student status updated', 'OK', { duration: 2000 }); this.reloadStudents(); },
      error: e => this.snack.open(e?.error?.message || 'Error', 'Dismiss', { duration: 3000 }),
    });
  }

  moveStudentBatch(enrollmentId: string, batchId: string) {
    if (!batchId) return;
    this.svc.transferEnrollmentBatch(enrollmentId, { batchId }).subscribe({
      next: () => { this.snack.open('Student moved to new batch', 'OK', { duration: 2000 }); this.reloadStudents(); },
      error: e => this.snack.open(e?.error?.message || 'Error', 'Dismiss', { duration: 3000 }),
    });
  }

  exportStudents() {
    const d = this.batchData();
    if (!d) return;
    const rows = d.students.content.map(s => [s.enrollmentNumber, s.studentName, s.email, s.phone || '', s.batchCode || '', s.status, s.amount, s.enrolledAt]);
    const header = ['Enrollment', 'Name', 'Email', 'Phone', 'Batch', 'Status', 'Amount', 'Enrolled At'];
    const csv = [header, ...rows].map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `students-${this.activeBatch()?.batchCode || 'all'}.csv`;
    a.click();
  }

  // ── Helpers ─────────────────────────────────────────────────
  seatPct(c: Course): number {
    if (!c.seatCapacity) return 0;
    return Math.min(100, Math.round(((c.seatsBooked || 0) / c.seatCapacity) * 100));
  }
  seatColor(c: Course): string {
    const p = this.seatPct(c);
    return p >= 90 ? 'red' : p >= 70 ? 'amber' : 'green';
  }
  batchSeatPct(b: CourseBatchInfo): number {
    if (!b.seatCapacity) return 0;
    return Math.min(100, Math.round((b.seatsBooked / b.seatCapacity) * 100));
  }
  seatColorBatch(b: CourseBatchInfo): string {
    const p = this.batchSeatPct(b);
    return p >= 90 ? 'red' : p >= 70 ? 'amber' : 'green';
  }
}