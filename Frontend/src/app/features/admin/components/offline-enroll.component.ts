import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { MATERIAL_IMPORTS } from '../../../shared/material';
import { PlatformService } from '../../../core/services/platform.service';
import { Course, CourseBatchInfo, Enrollment, UserSummary } from '../../../core/models';

@Component({
  selector: 'app-offline-enroll',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ...MATERIAL_IMPORTS],
  styles: [`
    .oe-panel { max-width:700px; }
    .oe-header { display:flex;align-items:flex-start;gap:14px;margin-bottom:24px; }
    .oe-icon { font-size:2rem;width:auto;height:auto;color:#6366f1;margin-top:2px; }
    .steps { display:flex;align-items:center;margin-bottom:28px;flex-wrap:wrap;gap:4px; }
    .step { display:flex;align-items:center;gap:8px; }
    .step-dot { width:30px;height:30px;border-radius:50%;background:#e2e8f0;display:grid;place-items:center;font-size:.8rem;font-weight:800;color:#64748b;flex-shrink:0;transition:all .2s; }
    .step.active .step-dot { background:#6366f1;color:#fff; }
    .step.done .step-dot { background:#10b981;color:#fff; }
    .step span { font-size:.82rem;font-weight:600;color:#94a3b8; }
    .step.active span { color:#6366f1;font-weight:800; }
    .step-line { flex:1;height:2px;background:#e2e8f0;min-width:20px;max-width:60px; }
    .seat-meter { height:10px;border-radius:5px;background:#e2e8f0;overflow:hidden;margin-top:4px; }
    .seat-fill { height:100%;border-radius:5px;background:linear-gradient(90deg,#10b981,#059669);transition:width .3s; }
    .seat-fill.warn { background:linear-gradient(90deg,#f59e0b,#d97706); }
    .seat-fill.full { background:linear-gradient(90deg,#ef4444,#dc2626); }
    .pay-mode-card { display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 18px;border:2px solid #e2e8f0;border-radius:12px;cursor:pointer;transition:all .15s;background:#fff;min-width:100px; }
    .pay-mode-card:hover { border-color:#6366f1;background:#f5f3ff; }
    .pay-mode-card.sel { border-color:#6366f1;background:#eef2ff; }
    .pay-mode-card .i { font-size:1.6rem;color:#6366f1; }
    .step-actions { display:flex;gap:10px;margin-top:24px; }
    .success-card { background:#f0fdf4;border:2px solid #86efac;border-radius:16px;padding:24px;display:flex;align-items:flex-start;gap:14px; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:12px; }
    @media(max-width:580px) { .form-grid { grid-template-columns:1fr; } }
  `],
  template: `
<div class="oe-panel">
  <div class="oe-header">
    <span class="material-symbols-rounded oe-icon">person_add</span>
    <div>
      <h3 style="margin:0;font-size:1.1rem;font-weight:800;color:#1e293b;">Offline / Walk-in Enrollment</h3>
      <p style="margin:4px 0 0;font-size:.8rem;color:#64748b;">Enroll a student directly and record cash or bank payment. Seat count updates automatically.</p>
    </div>
  </div>

  <!-- Success state -->
  @if (success()) {
    <div class="success-card">
      <span class="material-symbols-rounded" style="color:#16a34a;font-size:2rem;flex-shrink:0;">check_circle</span>
      <div style="flex:1;">
        <strong style="font-size:.95rem;">Student enrolled successfully!</strong>
        <p style="font-size:.82rem;color:#166534;margin:4px 0;">
          Enrollment #<strong>{{ success()!.enrollmentNumber }}</strong> · {{ success()!.courseTitle }}
        </p>
        <p style="font-size:.78rem;color:#166534;margin:0;">Status: <strong>{{ success()!.status }}</strong> · Seat reserved ✓</p>
        <button mat-stroked-button color="primary" style="margin-top:12px;" (click)="reset()">
          Enroll Another Student
        </button>
      </div>
    </div>
  } @else {
    <!-- Step indicator -->
    <div class="steps">
      @for (s of steps; track s.n) {
        <div class="step" [class.active]="currentStep() === s.n" [class.done]="currentStep() > s.n">
          <div class="step-dot">{{ currentStep() > s.n ? '✓' : s.n }}</div>
          <span>{{ s.label }}</span>
        </div>
        @if (s.n < steps.length) { <div class="step-line"></div> }
      }
    </div>

    <form [formGroup]="form" (ngSubmit)="submit()">

      <!-- ── STEP 1: Course & Batch ─────────────────────── -->
      @if (currentStep() === 1) {
        <div>
          <h4 style="font-size:.85rem;font-weight:800;color:#374151;margin:0 0 14px;">Select Course & Batch</h4>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Course *</mat-label>
            <mat-select formControlName="courseId" (selectionChange)="onCourseChange($event.value)">
              @if (loadingCourses()) { <mat-option disabled>Loading courses…</mat-option> }
              @for (c of courses(); track c.id) {
                <mat-option [value]="c.id">{{ c.title }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          @if (selCourse()) {
            <!-- Seat overview -->
            <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:.88rem;">{{ selCourse()!.title }}</strong>
                <span class="chip" [class]="'chip-'+selCourse()!.status">{{ selCourse()!.status }}</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;font-size:.78rem;margin-bottom:10px;">
                <div>
                  <div style="color:#64748b;font-size:.7rem;text-transform:uppercase;font-weight:700;">Total Seats</div>
                  <div style="font-weight:800;font-size:1rem;">{{ selCourse()!.seatCapacity }}</div>
                </div>
                <div>
                  <div style="color:#64748b;font-size:.7rem;text-transform:uppercase;font-weight:700;">Booked</div>
                  <div style="font-weight:800;font-size:1rem;color:#f59e0b;">{{ selCourse()!.seatsBooked || 0 }}</div>
                </div>
                <div>
                  <div style="color:#64748b;font-size:.7rem;text-transform:uppercase;font-weight:700;">Available</div>
                  <div style="font-weight:800;font-size:1rem;" [style.color]="selCourse()!.seatsAvailable < 3 ? '#ef4444' : '#10b981'">{{ selCourse()!.seatsAvailable }}</div>
                </div>
              </div>
              <!-- Seat meter -->
              <div class="seat-meter">
                <div class="seat-fill"
                  [class.warn]="seatPct() > 70"
                  [class.full]="seatPct() > 90"
                  [style.width]="seatPct() + '%'">
                </div>
              </div>
              <div style="font-size:.7rem;color:#94a3b8;margin-top:4px;">{{ seatPct() }}% seats filled</div>
            </div>

            <!-- Batch select -->
            @if ((selCourse()!.batches || []).length > 0) {
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Batch (optional)</mat-label>
                <mat-select formControlName="batchId">
                  <mat-option [value]="null">— No specific batch (general enrollment) —</mat-option>
                  @for (b of selCourse()!.batches!; track b.id) {
                    <mat-option [value]="b.id">
                      {{ b.batchCode }} | {{ b.startDate | date:'d MMM yy' }}
                      | {{ b.seatsAvailable }} seats left ({{ b.status }})
                    </mat-option>
                  }
                </mat-select>
                <mat-hint>Select a batch to reserve a seat in that specific batch</mat-hint>
              </mat-form-field>
            }
          }

          <div class="step-actions">
            <button type="button" mat-raised-button color="primary" (click)="currentStep.set(2)"
              [disabled]="!form.get('courseId')!.value || !selCourse()">
              Next: Student Details <span class="material-symbols-rounded" style="font-size:16px;">arrow_forward</span>
            </button>
          </div>
        </div>
      }

      <!-- ── STEP 2: Student Details ──────────────────── -->
      @if (currentStep() === 2) {
        <div>
          <h4 style="font-size:.85rem;font-weight:800;color:#374151;margin:0 0 14px;">Student Information</h4>

          <mat-radio-group formControlName="studentMode" style="display:flex;gap:20px;margin-bottom:16px;">
            <mat-radio-button value="new">New / Walk-in Student</mat-radio-button>
            <mat-radio-button value="existing">Existing User (by ID)</mat-radio-button>
          </mat-radio-group>

          @if (form.get('studentMode')!.value === 'new') {
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Full Name *</mat-label>
                <input matInput formControlName="studentName" placeholder="e.g. Rahul Sharma">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Email *</mat-label>
                <input matInput type="email" formControlName="studentEmail" placeholder="student@email.com">
                <mat-hint>If existing account found, it will be linked</mat-hint>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Phone</mat-label>
                <input matInput formControlName="studentPhone" placeholder="+91 XXXXXXXXXX">
              </mat-form-field>
            </div>
          } @else {
            <div style="position:relative;">
              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Search by Name or Email *</mat-label>
                <input matInput [(ngModel)]="userSearchQuery" [ngModelOptions]="{standalone:true}"
                  (ngModelChange)="onUserSearchChange($event)" placeholder="Start typing a name or email...">
                <mat-hint>{{ selectedUser() ? 'Selected: ' + selectedUser()!.fullName + ' (' + selectedUser()!.email + ')' : 'Pick the matching account from the list below' }}</mat-hint>
              </mat-form-field>
              @if (userSearchLoading()) {
                <div style="padding:8px 4px;font-size:.78rem;color:#94a3b8;">Searching…</div>
              }
              @if (userSearchResults().length && !selectedUser()) {
                <div style="border:1px solid #e2e8f0;border-radius:10px;max-height:220px;overflow-y:auto;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.08);">
                  @for (u of userSearchResults(); track u.id) {
                    <div (click)="selectExistingUser(u)"
                      style="padding:10px 14px;cursor:pointer;border-bottom:1px solid #f1f5f9;display:flex;flex-direction:column;gap:2px;">
                      <strong style="font-size:.85rem;">{{ u.fullName }}</strong>
                      <span style="font-size:.75rem;color:#64748b;">{{ u.email }} @if (u.phone) { · {{ u.phone }} }</span>
                    </div>
                  }
                </div>
              }
              @if (selectedUser()) {
                <div style="margin-top:10px;padding:10px 14px;border:1px solid #c7d2fe;background:#eef2ff;border-radius:10px;display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <strong style="font-size:.85rem;">{{ selectedUser()!.fullName }}</strong>
                    <div style="font-size:.75rem;color:#64748b;">{{ selectedUser()!.email }} @if (selectedUser()!.phone) { · {{ selectedUser()!.phone }} }</div>
                  </div>
                  <button type="button" mat-button (click)="clearSelectedUser()">Change</button>
                </div>
              }
            </div>
          }

          <div class="step-actions">
            <button type="button" mat-stroked-button (click)="currentStep.set(1)">
              <span class="material-symbols-rounded" style="font-size:16px;">arrow_back</span> Back
            </button>
            <button type="button" mat-raised-button color="primary" (click)="currentStep.set(3)"
              [disabled]="!studentValid()">
              Next: Payment <span class="material-symbols-rounded" style="font-size:16px;">arrow_forward</span>
            </button>
          </div>
        </div>
      }

      <!-- ── STEP 3: Payment ──────────────────────────── -->
      @if (currentStep() === 3) {
        <div>
          <h4 style="font-size:.85rem;font-weight:800;color:#374151;margin:0 0 14px;">Payment Details</h4>

          <mat-form-field appearance="outline" class="w-full" style="margin-bottom:4px;">
            <mat-label>Amount to Collect (₹) *</mat-label>
            <input matInput type="number" formControlName="amount" min="0">
            <mat-hint>Course price: ₹{{ selCourse()?.price | number }} | Booking amount: ₹{{ selCourse()?.bookingAmount | number }}</mat-hint>
          </mat-form-field>

          <!-- Payment mode cards -->
          <div style="margin:16px 0;">
            <div style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#64748b;margin-bottom:10px;">Payment Mode *</div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              @for (pm of paymentModes; track pm.value) {
                <div class="pay-mode-card" [class.sel]="form.get('paymentMode')!.value === pm.value"
                  (click)="form.get('paymentMode')!.setValue(pm.value)">
                  <span class="material-symbols-rounded i">{{ pm.icon }}</span>
                  <span style="font-size:.75rem;font-weight:700;">{{ pm.label }}</span>
                  <span style="font-size:.65rem;color:#94a3b8;text-align:center;">{{ pm.note }}</span>
                </div>
              }
            </div>
          </div>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Receipt / Reference No.</mat-label>
            <input matInput formControlName="paymentReference" placeholder="e.g. HDFC-UPI-12345 or Cash Receipt #42">
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Admin Notes (optional)</mat-label>
            <textarea matInput formControlName="note" rows="2"
              placeholder="e.g. Paid in 2 instalments, enrolled at workshop event"></textarea>
          </mat-form-field>

          <!-- Final summary -->
          <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;margin-top:8px;">
            <div style="font-size:.72rem;font-weight:800;text-transform:uppercase;color:#64748b;margin-bottom:10px;">Enrollment Summary</div>
            <div style="display:flex;flex-direction:column;gap:6px;font-size:.84rem;">
              <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Course</span><strong>{{ selCourse()?.title }}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Student</span>
                <strong>{{ form.get('studentName')!.value || form.get('userId')!.value || '—' }}</strong></div>
              @if (form.get('studentEmail')!.value) {
                <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Email</span><strong>{{ form.get('studentEmail')!.value }}</strong></div>
              }
              <div style="border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;">
                <span style="color:#64748b;">Amount</span><strong style="font-size:1rem;color:#6366f1;">₹{{ form.get('amount')!.value | number }}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Mode</span><strong>{{ form.get('paymentMode')!.value }}</strong></div>
              @if (form.get('paymentReference')!.value) {
                <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Reference</span><strong>{{ form.get('paymentReference')!.value }}</strong></div>
              }
              <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;">Seat status after</span>
                <strong style="color:#10b981;">{{ (selCourse()?.seatsBooked || 0) + 1 }}/{{ selCourse()?.seatCapacity }} booked</strong>
              </div>
            </div>
          </div>

          <div class="step-actions">
            <button type="button" mat-stroked-button (click)="currentStep.set(2)">
              <span class="material-symbols-rounded" style="font-size:16px;">arrow_back</span> Back
            </button>
            <button type="submit" mat-raised-button color="primary"
              [disabled]="saving() || form.get('amount')!.invalid || !form.get('paymentMode')!.value">
              @if (saving()) { <mat-spinner diameter="18" style="margin-right:8px;"></mat-spinner> }
              <span class="material-symbols-rounded" style="font-size:16px;">how_to_reg</span>
              Confirm Enrollment &amp; Reserve Seat
            </button>
          </div>
        </div>
      }
    </form>
  }
</div>
  `
})
export class OfflineEnrollComponent implements OnInit {
  private svc   = inject(PlatformService);
  private fb    = inject(FormBuilder);
  private snack = inject(MatSnackBar);

  readonly courses        = signal<Course[]>([]);
  readonly loadingCourses = signal(false);
  readonly saving         = signal(false);
  readonly success        = signal<Enrollment | null>(null);
  readonly currentStep    = signal(1);
  readonly selCourse      = signal<Course | null>(null);

  readonly steps = [
    { n: 1, label: 'Course' },
    { n: 2, label: 'Student' },
    { n: 3, label: 'Payment' },
  ];

  readonly paymentModes = [
    { value: 'OFFLINE', label: 'Cash / Bank', icon: 'payments', note: 'Marks as PAID' },
    { value: 'ONLINE',  label: 'Online (link)', icon: 'credit_card', note: 'Marks as RESERVED' },
    { value: 'WAIVED',  label: 'Fee Waived', icon: 'volunteer_activism', note: 'No charge' },
  ];

  form = this.fb.group({
    courseId:         ['', Validators.required],
    batchId:          [null as string | null],
    studentMode:      ['new'],
    studentName:      [''],
    studentEmail:     [''],
    studentPhone:     [''],
    userId:           [null as string | null],
    amount:           [0, [Validators.required, Validators.min(0)]],
    paymentMode:      ['OFFLINE', Validators.required],
    paymentReference: [''],
    note:             [''],
  });

  seatPct(): number {
    const c = this.selCourse();
    if (!c || !c.seatCapacity) return 0;
    return Math.round(((c.seatsBooked || 0) / c.seatCapacity) * 100);
  }

  ngOnInit(): void { this.loadCourses(); this.setupSearch(); }

  loadCourses(): void {
    this.loadingCourses.set(true);
    this.svc.adminCourses({ size: 100 }).subscribe({
      next: p => { this.courses.set(p.content); this.loadingCourses.set(false); },
      error: () => this.loadingCourses.set(false),
    });
  }

  onCourseChange(id: string): void {
    const course = this.courses().find(c => c.id === id) || null;
    this.selCourse.set(course);
    if (course) {
      this.form.patchValue({
        amount: course.bookingAmount || course.price,
        batchId: null,
      });
    }
  }

  // ── User search for "existing" mode ──────────────────────────
  readonly userSearchResults = signal<UserSummary[]>([]);
  readonly userSearchLoading = signal(false);
  readonly selectedUser      = signal<UserSummary | null>(null);
  userSearchQuery = '';
  private searchSubject$ = new Subject<string>();

  private setupSearch(): void {
    this.searchSubject$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (!q || q.length < 2) { this.userSearchResults.set([]); return of(null); }
        this.userSearchLoading.set(true);
        return this.svc.adminUsers({ keyword: q, size: 10 });
      })
    ).subscribe({
      next: res => {
        this.userSearchLoading.set(false);
        if (res) this.userSearchResults.set(res.content);
      },
      error: () => this.userSearchLoading.set(false)
    });
  }

  onUserSearchChange(q: string): void {
    this.selectedUser.set(null);
    this.form.patchValue({ userId: null });
    this.searchSubject$.next(q);
  }

  selectExistingUser(u: UserSummary): void {
    this.selectedUser.set(u);
    this.userSearchResults.set([]);
    this.userSearchQuery = u.fullName + ' — ' + u.email;
    this.form.patchValue({ userId: u.id });
  }

  clearSelectedUser(): void {
    this.selectedUser.set(null);
    this.userSearchQuery = '';
    this.userSearchResults.set([]);
    this.form.patchValue({ userId: null });
  }

  studentValid(): boolean {
    const mode = this.form.get('studentMode')!.value;
    if (mode === 'existing') return !!this.selectedUser();
    const name  = this.form.get('studentName')!.value?.trim();
    const email = this.form.get('studentEmail')!.value?.trim();
    return !!(name && email);
  }

  submit(): void {
    if (!this.studentValid()) return;
    const v = this.form.value;
    const isNew = v.studentMode === 'new';
    const body: Record<string, unknown> = {
      courseId:         v.courseId,
      batchId:          v.batchId || undefined,
      userId:           !isNew ? (this.selectedUser()?.id || undefined) : undefined,
      studentName:      isNew ? v.studentName : undefined,
      studentEmail:     isNew ? v.studentEmail : undefined,
      studentPhone:     isNew ? (v.studentPhone || undefined) : undefined,
      amount:           v.amount,
      paymentMode:      v.paymentMode,
      paymentReference: v.paymentReference || undefined,
      note:             v.note || undefined,
    };
    this.saving.set(true);
    this.svc.offlineEnroll(body).subscribe({
      next: enr => {
        this.saving.set(false);
        this.success.set(enr);
        const course = this.selCourse();
        if (course) {
          this.selCourse.set({ ...course, seatsBooked: (course.seatsBooked || 0) + 1, seatsAvailable: course.seatsAvailable - 1 });
          this.courses.update(list => list.map(c => c.id === course.id
            ? { ...c, seatsBooked: (c.seatsBooked || 0) + 1, seatsAvailable: c.seatsAvailable - 1 }
            : c));
        }
        this.snack.open('Student enrolled & seat reserved!', 'OK', { duration: 4000 });
      },
      error: e => {
        this.saving.set(false);
        this.snack.open(e?.error?.message || 'Enrollment failed', 'Dismiss', { duration: 5000 });
      },
    });
  }

  reset(): void {
    this.success.set(null);
    this.currentStep.set(1);
    this.selCourse.set(null);
    this.selectedUser.set(null);
    this.userSearchQuery = '';
    this.userSearchResults.set([]);
    this.form.reset({ studentMode: 'new', paymentMode: 'OFFLINE', amount: 0 });
  }
}