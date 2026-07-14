import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Course, CourseBatchInfo, CourseModule, PaymentOrder } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PlatformService } from '../../core/services/platform.service';
import { ReviewsComponent } from '../../shared/reviews/reviews.component';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

declare const Razorpay: any;

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, ReviewsComponent, MediaUrlPipe],
  styles: [`
    .course-card { border-radius:16px; border:1.5px solid #f1f5f9; background:#fff; display:flex; flex-direction:column; overflow:hidden; transition:all .25s; }
    .course-card:hover { border-color:rgba(24,106,220,.3); box-shadow:0 12px 36px rgba(24,106,220,.12); transform:translateY(-3px); }
    /* Module accordion */
    .mod-item { border:1.5px solid #e2e8f0; border-radius:12px; overflow:hidden; transition:border-color .2s; }
    .mod-item:hover { border-color:var(--c-brand); }
    .mod-head { display:flex; align-items:center; gap:10px; padding:12px 16px; cursor:pointer; background:#fff; user-select:none; }
    .mod-num { width:28px; height:28px; border-radius:50%; background:var(--c-brand-light); color:var(--c-brand); display:grid; place-items:center; font-size:.75rem; font-weight:900; flex-shrink:0; }
    .mod-title { flex:1; font-weight:700; font-size:.875rem; color:#1e293b; }
    .mod-hrs { font-size:.72rem; color:#94a3b8; white-space:nowrap; }
    .mod-chevron { font-size:1rem; color:#94a3b8; transition:transform .2s; }
    .mod-chevron.open { transform:rotate(180deg); }
    .mod-body { padding:0 16px 14px 54px; animation:fadeDown .2s ease; }
    @keyframes fadeDown { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:none} }
    .mod-desc { font-size:.82rem; color:#475569; margin:0 0 8px; line-height:1.6; }
    .mod-points { margin:0; padding:0 0 0 16px; }
    .mod-points li { font-size:.79rem; color:#64748b; margin-bottom:4px; line-height:1.5; }
    /* Modal */
    .em-overlay { position:fixed; inset:0; background:rgba(0,0,0,.55); z-index:900; display:flex; align-items:center; justify-content:center; padding:12px; backdrop-filter:blur(4px); }
    .em-panel { background:#fff; border-radius:20px; width:100%; max-width:900px; max-height:94vh; overflow-y:auto; box-shadow:0 32px 80px rgba(0,0,0,.22); animation:slideUp .25s cubic-bezier(.4,0,.2,1); }
    @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
    .em-header { padding:18px 24px; border-bottom:1px solid #f1f5f9; display:flex; align-items:flex-start; justify-content:space-between; gap:12px; position:sticky; top:0; background:#fff; z-index:2; }
    .em-tabs { display:flex; border-bottom:2px solid #f1f5f9; padding:0 24px; background:#fff; }
    .em-tab { padding:10px 16px; font-size:.82rem; font-weight:700; color:#94a3b8; border-bottom:2px solid transparent; margin-bottom:-2px; cursor:pointer; transition:all .15s; }
    .em-tab.active { color:var(--c-brand); border-color:var(--c-brand); }
    .em-body { padding:20px 24px; }
    .batch-btn { width:100%; text-align:left; padding:14px 16px; border:1.5px solid #e2e8f0; border-radius:12px; background:#fff; cursor:pointer; transition:all .15s; display:flex; align-items:flex-start; gap:12px; }
    .batch-btn:hover { border-color:var(--c-brand); background:#f8fbff; }
    .batch-btn.sel { border-color:var(--c-brand); background:var(--c-brand-light); }
  `],
  template: `
<!-- Hero -->
<section style="background:var(--c-brand);padding:64px 0 56px;position:relative;overflow:hidden;" aria-label="Courses hero">
  <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.10) 1px,transparent 1px);background-size:28px 28px;pointer-events:none;"></div>
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="badge mb-4" style="background:#fff;color:var(--c-brand);border:1px solid rgba(255,255,255,.35);display:inline-flex;align-items:center;gap:4px;padding:4px 12px;border-radius:999px;font-size:.72rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;">
      <span class="i xs f" style="color:#fbbf24;">school</span> Training Programs
    </div>
    <h1 class="display-xl mb-3" style="color:#fff;">Professional Technician<br>Training</h1>
    <p style="color:rgba(255,255,255,.82);font-size:1rem;max-width:480px;line-height:1.75;margin-bottom:32px;">Learn mobile repair from certified experts. Structured modules. Real hands-on practice.</p>
    <div class="flex gap-8 flex-wrap">
      @for (stat of heroStats; track stat.label) {
        <div>
          <div class="font-display" style="font-size:1.5rem;font-weight:800;color:#fff;">{{ stat.value }}</div>
          <div style="font-size:.78rem;color:rgba(255,255,255,.74);">{{ stat.label }}</div>
        </div>
      }
    </div>
  </div>
</section>

<div class="wrap" style="padding:36px 0 72px;">
  <!-- Filters -->
  <div class="flex gap-3 items-center mb-6 flex-wrap">
    <div class="input-icon-wrap" style="flex:1;min-width:200px;">
      <span class="i">search</span>
      <input class="input" style="padding-left:44px;" placeholder="Search courses…" [(ngModel)]="searchQ" (input)="applyFilter()">
    </div>
    <div class="flex gap-2 flex-wrap">
      @for (f of filters; track f.value) {
        <button class="btn btn-sm" [class]="activeFilter()===f.value ? 'btn-dark' : 'btn-ghost'" style="border:1px solid var(--c-ink-200);" (click)="activeFilter.set(f.value);applyFilter()">
          {{ f.label }}
        </button>
      }
    </div>
  </div>

  <!-- Loading -->
  @if (loading()) {
    <div class="grid-3">
      @for (i of [1,2,3]; track i) {
        <div class="card overflow-hidden">
          <div class="skel" style="height:6px;border-radius:0;"></div>
          <div style="padding:20px;display:flex;flex-direction:column;gap:10px;">
            <div class="skel skel-title"></div><div class="skel skel-text"></div>
            <div class="skel" style="height:36px;border-radius:var(--r-sm);margin-top:8px;"></div>
          </div>
        </div>
      }
    </div>
  } @else if (displayed().length === 0) {
    <div class="empty">
      <span class="i">school</span>
      <h3>No courses found</h3>
      <p>Check back soon for new batches</p>
    </div>
  } @else {
    <div class="grid-3">
      @for (course of displayed(); track course.id; let i = $index) {
        <article class="course-card anim-up" [class]="'d-'+(i+1 > 6 ? 6 : i+1)">
          <div class="course-ribbon"></div>
          @if (course.imageUrl) {
            <div style="height:160px;overflow:hidden;position:relative;">
              <img [src]="course.imageUrl | mediaUrl" [alt]="course.title" style="width:100%;height:100%;object-fit:cover;transition:transform var(--t-slow);" loading="lazy">
              <div style="position:absolute;inset:0;background:linear-gradient(to bottom,transparent 40%,rgba(0,0,0,.3) 100%);"></div>
            </div>
          } @else {
            <div style="height:100px;background:linear-gradient(135deg,var(--c-violet-bg),var(--c-brand-light));display:grid;place-items:center;">
              <span class="i" style="font-size:52px;color:var(--c-violet);opacity:.4;">school</span>
            </div>
          }

          <div style="padding:20px;flex:1;display:flex;flex-direction:column;">
            <div class="flex gap-2 flex-wrap mb-3">
              <span class="chip" [class]="'chip-'+course.status">{{ course.status }}</span>
              @if (course.seatsAvailable === 0) { <span class="badge badge-error">Fully Booked</span> }
              @else if (course.seatsAvailable <= 5) { <span class="badge badge-accent">{{ course.seatsAvailable }} seats left</span> }
            </div>

            <h3 style="font-weight:800;font-size:.975rem;line-height:1.4;margin-bottom:8px;" class="line-clamp-2">{{ course.title }}</h3>
            <p class="text-sm text-muted mb-3" style="line-height:1.65;" class="line-clamp-3">{{ course.summary }}</p>

            <!-- Meta -->
            <div class="flex flex-wrap gap-3 text-xs text-muted mb-3">
              @if (course.durationLabel) { <span class="flex items-center gap-1"><span class="i xs">schedule</span>{{ course.durationLabel }}</span> }
              <span class="flex items-center gap-1"><span class="i xs">event_seat</span>{{ course.seatsAvailable }}/{{ course.seatCapacity }}</span>
              @if (course.trainerName) { <span class="flex items-center gap-1"><span class="i xs">person</span>{{ course.trainerName }}</span> }
              @if (course.certification) { <span class="flex items-center gap-1 text-success"><span class="i xs f">workspace_premium</span>Certified</span> }
            </div>

            <!-- Outcomes preview -->
            @if (course.outcomes.length) {
              <div style="margin-bottom:12px;display:flex;flex-direction:column;gap:4px;">
                @for (o of course.outcomes.slice(0,3); track o) {
                  <div class="flex items-start gap-2 text-sm" style="color:var(--c-ink-600);">
                    <span class="i xs f text-success" style="flex-shrink:0;margin-top:1px;">check_circle</span>
                    <span>{{ o }}</span>
                  </div>
                }
              </div>
            }

            <!-- Module chips -->
            @if (course.modules && course.modules.length > 0) {
              <div style="margin-bottom:12px;">
                <div style="font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--c-ink-400);margin-bottom:5px;">
                  {{ course.modules.length }} Modules
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:4px;">
                  @for (m of course.modules.slice(0,3); track m.title) {
                    <span style="font-size:.68rem;padding:2px 8px;border-radius:20px;background:var(--c-brand-light);color:var(--c-brand);font-weight:700;">{{ m.title }}</span>
                  }
                  @if (course.modules.length > 3) {
                    <span style="font-size:.68rem;padding:2px 8px;border-radius:20px;background:#f1f5f9;color:#64748b;font-weight:600;">+{{ course.modules.length - 3 }} more</span>
                  }
                </div>
              </div>
            }

            <div style="margin-top:auto;">
              <div class="flex justify-between items-end mb-3">
                <div>
                  <div class="font-display" style="font-size:1.4rem;font-weight:800;color:var(--c-ink-900);">{{ course.price | currency:'INR':'₹':'1.0-0' }}</div>
                  <div class="text-xs text-muted">Book for ₹{{ course.bookingAmount | currency:'INR':'':'1.0-0' }}</div>
                </div>
                @if (course.rating) {
                  <div class="flex items-center gap-1">
                    <span class="i xs f" style="color:#f59e0b;">star</span>
                    <span style="font-weight:700;font-size:.875rem;">{{ course.rating }}</span>
                  </div>
                }
              </div>
              <button class="btn btn-primary w-full justify-center"
                      [disabled]="course.seatsAvailable===0||course.status!=='PUBLISHED'||enrollingId()===course.id"
                      (click)="openEnrollment(course)">
                @if (enrollingId()===course.id) { <div class="spinner white sm"></div> }
                @else { <span class="i sm">school</span> }
                {{ course.seatsAvailable===0 ? 'Fully Booked' : 'Enroll Now' }}
              </button>
            </div>
          </div>
        </article>
      }
    </div>
  }

  <!-- Why Train Section -->
  <div style="margin-top:72px;background:#fff;border:1px solid var(--c-ink-200);border-radius:var(--r-xl);padding:52px 40px;position:relative;overflow:hidden;box-shadow:var(--sh-sm);">
    <div style="position:absolute;inset:0;background:radial-gradient(ellipse 60% 80% at 30% 50%,rgba(24,106,220,.07) 0%,transparent 55%);pointer-events:none;"></div>
    <div style="position:relative;z-index:1;">
      <div class="text-center mb-8">
        <h2 class="display-lg" style="color:var(--c-ink-900);margin-bottom:8px;">Why train with us?</h2>
        <p style="color:var(--c-ink-500);font-size:.9rem;">2,000+ certified technicians started their journey here.</p>
      </div>
      <div class="grid-4">
        @for (r of whyUs; track r.title) {
          <div class="text-center">
            <div style="font-size:2.2rem;margin-bottom:10px;">{{ r.emoji }}</div>
            <div style="font-weight:700;font-size:.875rem;color:var(--c-ink-900);margin-bottom:4px;">{{ r.title }}</div>
            <div style="font-size:.78rem;color:var(--c-ink-500);">{{ r.desc }}</div>
          </div>
        }
      </div>
    </div>
  </div>
</div>

<!-- ── ENROLLMENT MODAL ───────────────────────────────────────── -->
@if (selectedEnrollCourse()) {
  <div class="em-overlay" (click)="closeEnrollment()" role="dialog" aria-modal="true">
    <div class="em-panel" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div class="em-header">
        <div>
          <h3 style="margin:0;font-size:1rem;font-weight:800;">{{ selectedEnrollCourse()!.title }}</h3>
          <div style="font-size:.78rem;color:var(--c-ink-400);margin-top:2px;">
            ₹{{ selectedEnrollCourse()!.price | number }} · {{ selectedEnrollCourse()!.seatsAvailable }} seats left
          </div>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" (click)="closeEnrollment()"><span class="i sm">close</span></button>
      </div>

      <!-- Tabs -->
      <div class="em-tabs">
        @for (tab of modalTabs; track tab.key) {
          <div class="em-tab" [class.active]="enrollTab() === tab.key" (click)="enrollTab.set(tab.key)">
            {{ tab.label }}
            @if (tab.key === 'modules' && selectedEnrollCourse()!.modules?.length) {
              <span style="margin-left:4px;font-size:.68rem;background:var(--c-brand);color:#fff;padding:1px 5px;border-radius:10px;">{{ selectedEnrollCourse()!.modules!.length }}</span>
            }
          </div>
        }
      </div>

      <div class="em-body">

        <!-- Tab: MODULES ─────────────────────────────────── -->
        @if (enrollTab() === 'modules') {
          @if (!selectedEnrollCourse()!.modules || selectedEnrollCourse()!.modules!.length === 0) {
            <div class="empty" style="padding:32px;">
              <span class="i">view_module</span>
              <p>No modules have been added to this course yet.</p>
            </div>
          } @else {
            <div style="display:flex;flex-direction:column;gap:10px;">
              @for (m of selectedEnrollCourse()!.modules!; track m.title; let i = $index) {
                <div class="mod-item">
                  <div class="mod-head" (click)="toggleModule(i)">
                    <div class="mod-num">{{ i + 1 }}</div>
                    @if (m.iconName) {
                      <span class="i sm" style="color:var(--c-brand);flex-shrink:0;">{{ m.iconName }}</span>
                    }
                    <div class="mod-title">{{ m.title }}</div>
                    @if (m.durationHours && m.durationHours > 0) {
                      <div class="mod-hrs">{{ m.durationHours }}h</div>
                    }
                    <span class="i mod-chevron" [class.open]="openModules().has(i)">expand_more</span>
                  </div>
                  @if (openModules().has(i)) {
                    <div class="mod-body">
                      @if (m.description) {
                        <p class="mod-desc">{{ m.description }}</p>
                      }
                      @if (m.descriptionPoints && m.descriptionPoints.length > 0) {
                        <ul class="mod-points">
                          @for (pt of m.descriptionPoints; track pt) {
                            <li>{{ pt }}</li>
                          }
                        </ul>
                      }
                    </div>
                  }
                </div>
              }
            </div>
            <div style="margin-top:16px;padding:12px 16px;background:#f0f9ff;border-radius:10px;font-size:.8rem;color:#0369a1;display:flex;align-items:center;gap:8px;">
              <span class="i xs">info</span>
              Total: {{ selectedEnrollCourse()!.modules!.length }} modules
              @if (totalModuleHours() > 0) { · {{ totalModuleHours() }} hours }
            </div>
          }
          <div style="margin-top:20px;display:flex;justify-content:flex-end;">
            <button class="btn btn-primary" (click)="enrollTab.set('batch')">
              Next: Choose Batch <span class="i sm">arrow_forward</span>
            </button>
          </div>
        }

        <!-- Tab: BATCH ────────────────────────────────────── -->
        @if (enrollTab() === 'batch') {
          <div style="display:grid;grid-template-columns:1.2fr .8fr;gap:20px;align-items:start;">
            <div>
              <h4 style="font-size:.72rem;font-weight:800;text-transform:uppercase;color:var(--c-ink-400);margin-bottom:12px;">Choose a Batch</h4>
              @if (availableBatches(selectedEnrollCourse()!).length) {
                <div style="display:flex;flex-direction:column;gap:10px;">
                  @for (batch of availableBatches(selectedEnrollCourse()!); track batch.id) {
                    <button class="batch-btn" [class.sel]="selectedBatchId === batch.id" (click)="selectedBatchId = batch.id">
                      <span class="i sm" style="color:var(--c-brand);margin-top:1px;">event</span>
                      <div style="flex:1;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px;">
                          <strong style="font-size:.88rem;">{{ batch.title || batch.batchCode }}</strong>
                          <span class="badge badge-slate">{{ batch.status }}</span>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:.75rem;color:var(--c-ink-500);">
                          <span><span class="i xs">event_seat</span> {{ batch.seatsAvailable }}/{{ batch.seatCapacity }} seats</span>
                          @if (batch.scheduleLabel) { <span><span class="i xs">schedule</span> {{ batch.scheduleLabel }}</span> }
                          @if (batch.trainerName) { <span><span class="i xs">person</span> {{ batch.trainerName }}</span> }
                          @if (batch.location) { <span><span class="i xs">location_on</span> {{ batch.location }}</span> }
                          @if (batch.startDate) { <span><span class="i xs">calendar_today</span> {{ batch.startDate | date:'d MMM yyyy' }}</span> }
                        </div>
                        <!-- Seat progress mini bar -->
                        <div style="height:4px;background:#e2e8f0;border-radius:2px;margin-top:6px;overflow:hidden;">
                          <div [style.width]="(((batch.seatCapacity - batch.seatsAvailable)/batch.seatCapacity)*100)+'%'"
                               style="height:100%;background:var(--c-brand);border-radius:2px;"></div>
                        </div>
                        @if (batch.seatsAvailable <= 3) {
                          <div style="font-size:.68rem;color:#ef4444;font-weight:700;margin-top:3px;">⚠ Only {{ batch.seatsAvailable }} seat(s) left — book now!</div>
                        }
                      </div>
                    </button>
                  }
                </div>
              } @else {
                <!-- All batches full — show next batch suggestion -->
                <div style="background:#fff7ed;border:2px solid #fed7aa;border-radius:12px;padding:16px;margin-bottom:12px;">
                  <div style="font-weight:800;color:#c2410c;margin-bottom:6px;display:flex;align-items:center;gap:6px;">
                    <span class="i xs">info</span> All current batches are full
                  </div>
                  <p style="font-size:.82rem;color:#9a3412;margin:0 0 10px;">You can still enroll — a seat will be reserved and you'll be assigned to the next batch opened by admin.</p>
                  <button class="btn btn-primary btn-sm" (click)="selectedBatchId = ''">
                    Reserve General Seat
                  </button>
                </div>
              }
            </div>

            <!-- Summary card -->
            <div class="card" style="padding:18px;background:var(--c-ink-50);">
              <div style="font-size:.72rem;font-weight:800;text-transform:uppercase;color:var(--c-ink-400);margin-bottom:12px;">Enrollment Summary</div>
              <div style="display:flex;flex-direction:column;gap:10px;font-size:.86rem;">
                <div class="flex justify-between gap-4">
                  <span class="text-muted">Course fee</span>
                  <strong>₹{{ selectedEnrollCourse()!.price | number }}</strong>
                </div>
                <div class="flex justify-between gap-4">
                  <span class="text-muted">Booking amount</span>
                  <strong style="color:var(--c-brand);">₹{{ selectedEnrollmentAmount() | number }}</strong>
                </div>
                @if (selectedBatch()) {
                  <div class="flex justify-between gap-4">
                    <span class="text-muted">Batch</span>
                    <strong>{{ selectedBatch()!.batchCode }}</strong>
                  </div>
                  <div class="flex justify-between gap-4">
                    <span class="text-muted">Seats left in batch</span>
                    <strong [style.color]="selectedBatch()!.seatsAvailable < 3 ? '#ef4444' : '#10b981'">
                      {{ selectedBatch()!.seatsAvailable }}
                    </strong>
                  </div>
                }
                <!-- Overall course seats -->
                <div class="flex justify-between gap-4" style="border-top:1px solid #e2e8f0;padding-top:8px;">
                  <span class="text-muted">Total seats (course)</span>
                  <strong>{{ selectedEnrollCourse()!.seatsBooked || 0 }}/{{ selectedEnrollCourse()!.seatCapacity }} booked</strong>
                </div>
                <hr style="border:none;border-top:1px solid var(--c-ink-200);">
                <div class="flex justify-between gap-4">
                  <span style="font-weight:700;">Pay now</span>
                  <strong style="font-size:1.1rem;color:var(--c-brand);">₹{{ selectedEnrollmentAmount() | number }}</strong>
                </div>
              </div>

              <button class="btn btn-primary w-full justify-center mt-4" (click)="confirmEnrollment()"
                [disabled]="enrollingId() === selectedEnrollCourse()!.id">
                @if (enrollingId() === selectedEnrollCourse()!.id) { <div class="spinner white sm"></div> }
                @else { <span class="i sm">payments</span> }
                Pay &amp; Confirm Enrollment
              </button>
              <p style="font-size:.7rem;color:var(--c-ink-400);text-align:center;margin-top:8px;">
                Secure payment · Full refund if batch cancelled
              </p>
            </div>
          </div>
        }

        <!-- Tab: OUTCOMES ─────────────────────────────────── -->
        @if (enrollTab() === 'outcomes') {
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
            @for (o of selectedEnrollCourse()!.outcomes; track o) {
              <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 14px;background:#f0fdf4;border-radius:10px;border:1px solid #bbf7d0;">
                <span class="i xs f" style="color:#16a34a;flex-shrink:0;margin-top:2px;">check_circle</span>
                <span style="font-size:.83rem;color:#166534;">{{ o }}</span>
              </div>
            }
          </div>
        }
      </div>
    </div>
  </div>
}

<!-- Reviews -->
<section class="section" style="background:var(--c-ink-50);" aria-label="Reviews">
  <div class="wrap">
    <app-reviews reviewType="TRAINING" title="Student Reviews"></app-reviews>
  </div>
</section>
  `
})
export class CoursesComponent implements OnInit {
  private platform = inject(PlatformService);
  private auth     = inject(AuthService);
  private snack    = inject(MatSnackBar);

  readonly allCourses          = signal<Course[]>([]);
  readonly displayed           = signal<Course[]>([]);
  readonly loading             = signal(true);
  readonly activeFilter        = signal('ALL');
  readonly enrollingId         = signal<string | null>(null);
  readonly selectedEnrollCourse= signal<Course | null>(null);
  readonly enrollTab           = signal<'modules' | 'batch' | 'outcomes'>('modules');
  readonly openModules         = signal<Set<number>>(new Set());

  selectedBatchId = '';
  searchQ = '';

  readonly modalTabs = [
    { key: 'modules' as const, label: 'Course Modules' },
    { key: 'batch'   as const, label: 'Choose Batch' },
    { key: 'outcomes'as const, label: 'What You\'ll Learn' },
  ];

  readonly filters = [
    { label:'All',       value:'ALL' },
    { label:'Published', value:'PUBLISHED' },
    { label:'Available', value:'AVAILABLE' },
  ];

  readonly heroStats = [
    { value:'2,000+', label:'Students Trained' },
    { value:'98%',    label:'Placement Rate' },
    { value:'15+',    label:'Expert Trainers' },
    { value:'100%',   label:'Certified' },
  ];

  readonly whyUs = [
    { emoji:'🏆', title:'Certified Courses',  desc:'Industry-recognized certification' },
    { emoji:'🛠️', title:'Hands-On Training', desc:'Practice on real devices' },
    { emoji:'🎓', title:'Expert Trainers',    desc:'10+ years industry experience' },
    { emoji:'💼', title:'Job Assistance',     desc:'Career support after training' },
  ];

  ngOnInit(): void {
    this.platform.courses({ status:'PUBLISHED', size:50 }).subscribe(p => {
      this.allCourses.set(p.content);
      this.displayed.set(p.content);
      this.loading.set(false);
    });
  }

  applyFilter(): void {
    let list = [...this.allCourses()];
    if (this.searchQ) {
      const q = this.searchQ.toLowerCase();
      list = list.filter(c => c.title.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q));
    }
    if (this.activeFilter()==='PUBLISHED') list = list.filter(c => c.status==='PUBLISHED');
    if (this.activeFilter()==='AVAILABLE') list = list.filter(c => c.seatsAvailable > 0);
    this.displayed.set(list);
  }

  openEnrollment(course: Course): void {
    if (!this.auth.isLoggedIn()) { this.snack.open('Please login to enroll', 'Sign In', { duration: 4000 }); return; }
    const firstBatch = this.availableBatches(course)[0];
    this.selectedBatchId = firstBatch?.id || '';
    this.selectedEnrollCourse.set(course);
    // Start on modules tab if modules exist, otherwise batch
    this.enrollTab.set(course.modules && course.modules.length > 0 ? 'modules' : 'batch');
    this.openModules.set(new Set());
  }

  closeEnrollment(): void {
    if (this.enrollingId()) return;
    this.selectedEnrollCourse.set(null);
    this.selectedBatchId = '';
  }

  toggleModule(i: number): void {
    const s = new Set(this.openModules());
    if (s.has(i)) s.delete(i); else s.add(i);
    this.openModules.set(s);
  }

  totalModuleHours(): number {
    return (this.selectedEnrollCourse()?.modules || []).reduce((sum, m) => sum + (m.durationHours || 0), 0);
  }

  availableBatches(course: Course): CourseBatchInfo[] {
    return (course.batches || []).filter(b => (b.status === 'OPEN' || b.status === 'RUNNING') && b.seatsAvailable > 0);
  }

  nextAvailableBatch(course: Course): CourseBatchInfo | null {
    const all = (course.batches || []).filter(b => b.status === 'OPEN' || b.status === 'RUNNING');
    // First try to find one with seats
    return all.find(b => b.seatsAvailable > 0) || null;
  }

  isSelectedBatchFull(): boolean {
    const course = this.selectedEnrollCourse();
    if (!course || !this.selectedBatchId) return false;
    const batch = (course.batches || []).find(b => b.id === this.selectedBatchId);
    return batch ? batch.seatsAvailable === 0 : false;
  }

  selectedBatch(): CourseBatchInfo | null {
    const course = this.selectedEnrollCourse();
    if (!course || !this.selectedBatchId) return null;
    return (course.batches || []).find(b => b.id === this.selectedBatchId) || null;
  }

  selectedEnrollmentAmount(): number {
    const course = this.selectedEnrollCourse();
    if (!course) return 0;
    const batchAmount = this.selectedBatch()?.bookingAmount || 0;
    return batchAmount > 0 ? batchAmount : (course.bookingAmount || course.price);
  }

  confirmEnrollment(): void {
    const course = this.selectedEnrollCourse();
    if (!course) return;
    this.enroll(course, this.selectedBatchId || undefined);
  }

  private enroll(course: Course, batchId?: string): void {
    if (!this.auth.isLoggedIn()) { this.snack.open('Please login to enroll', 'Sign In', { duration: 4000 }); return; }
    this.enrollingId.set(course.id);
    const request = batchId ? this.platform.enrollBatch(course.id, batchId) : this.platform.enroll(course.id);
    request.subscribe({
      next: enrollment => {
        this.platform.createCoursePayment(enrollment.id).subscribe({
          next: (po: PaymentOrder) => this.payForEnrollment(po, course.title),
          error: e => {
            this.enrollingId.set(null);
            this.snack.open(e?.error?.message || 'Enrollment reserved. Payment could not start.', 'Close', { duration: 5000 });
          }
        });
      },
      error: (e) => { this.enrollingId.set(null); this.snack.open(e?.error?.message || 'Enrollment failed', 'Close', { duration: 4000 }); }
    });
  }

  private payForEnrollment(po: PaymentOrder, courseTitle: string): void {
    if (po.dummy) {
      this.platform.verifyPayment(po.localPaymentId, {
        razorpayOrderId: po.razorpayOrderId,
        razorpayPaymentId: 'dummy_pay_' + crypto.randomUUID(),
        razorpaySignature: 'dummy_signature'
      }).subscribe(() => {
        this.enrollingId.set(null);
        this.selectedEnrollCourse.set(null);
        this.snack.open(`✅ Enrolled in "${courseTitle}"! Seat confirmed.`, 'Close', { duration: 6000 });
      });
      return;
    }
    const rzp = new Razorpay({
      key: po.keyId, amount: po.amountPaise, currency: po.currency,
      order_id: po.razorpayOrderId, name: 'Durwankur Mobile Training Center',
      description: 'Course Enrollment: ' + courseTitle, theme: { color: '#186adc' },
      handler: (res: any) => {
        this.platform.verifyPayment(po.localPaymentId, {
          razorpayOrderId: res.razorpay_order_id,
          razorpayPaymentId: res.razorpay_payment_id,
          razorpaySignature: res.razorpay_signature
        }).subscribe(() => {
          this.enrollingId.set(null);
          this.selectedEnrollCourse.set(null);
          this.snack.open(`✅ Enrolled in "${courseTitle}"! Seat confirmed.`, 'Close', { duration: 6000 });
        });
      },
      modal: { ondismiss: () => this.enrollingId.set(null) }
    });
    rzp.open();
  }
}