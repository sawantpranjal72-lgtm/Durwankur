import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RepairRequest } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';
import { ReviewsComponent } from '../../shared/reviews/reviews.component';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

const ISSUES = [
  { id:'SCREEN',      label:'Screen / Display',  icon:'phone_android',  bg:'#dbeafe', color:'#1d4ed8' },
  { id:'BATTERY',     label:'Battery',           icon:'battery_alert',  bg:'#dcfce7', color:'#16a34a' },
  { id:'CHARGING',    label:'Charging Port',     icon:'cable',          bg:'#fef9c3', color:'#a16207' },
  { id:'CAMERA',      label:'Camera',            icon:'camera_alt',     bg:'#f5f3ff', color:'#7c3aed' },
  { id:'SPEAKER',     label:'Speaker / Mic',     icon:'volume_up',      bg:'#fff7ed', color:'#ea580c' },
  { id:'WATER',       label:'Water Damage',      icon:'water_drop',     bg:'#f0f9ff', color:'#0284c7' },
  { id:'SOFTWARE',    label:'Software Issue',    icon:'settings',       bg:'#fdf2f8', color:'#be185d' },
  { id:'MOTHERBOARD', label:'Chip-Level',        icon:'memory',         bg:'#fef2f2', color:'#dc2626' },
  { id:'BACK_PANEL',  label:'Back Panel',        icon:'smartphone',     bg:'#f0fdf4', color:'#15803d' },
  { id:'OTHER',       label:'Other',             icon:'build_circle',   bg:'#f8fafc', color:'#64748b' },
];

@Component({
  selector: 'app-repairs',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, ReactiveFormsModule, ReviewsComponent, MediaUrlPipe],
  template: `
<!-- Page header -->
<section class="hero-dark hero-mesh" style="padding:52px 0 44px;">
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="badge badge-dark mb-3" style="background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.12);">
      <span class="i xs f" style="color:var(--c-accent);">build</span> Repair Service
    </div>
    <h1 class="display-xl mb-2" style="color:#fff;">Book a Repair</h1>
    <p style="color:rgba(255,255,255,.55);max-width:420px;font-size:.95rem;line-height:1.7;">Professional device repair with real-time tracking. Most repairs completed within 24–48 hours.</p>
  </div>
</section>

<div class="wrap" style="padding:36px 0 72px;">
  <div style="display:grid;grid-template-columns:1fr 360px;gap:28px;align-items:start;">

    <!-- FORM -->
    <div>
      @if (!submitted()) {
        <form [formGroup]="form" (ngSubmit)="submit()">

          <!-- Step 1: Device -->
          <div class="card-lifted" style="padding:28px;margin-bottom:20px;border-radius:var(--r-xl);">
            <div class="flex items-center gap-3 mb-5">
              <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--c-brand),var(--c-violet));display:grid;place-items:center;color:#fff;font-family:'Syne',sans-serif;font-weight:800;font-size:.875rem;flex-shrink:0;">1</div>
              <h2 style="font-family:'Syne',sans-serif;font-size:1.05rem;font-weight:800;margin:0;">Device Information</h2>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;" class="stack-mobile">
              <div class="field">
                <label class="label">Device Category <span style="color:var(--c-error);">*</span></label>
                <select class="select" formControlName="deviceCategory">
                  <option value="">Select category</option>
                  <option value="Smartphone">Smartphone</option>
                  <option value="Tablet">Tablet</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Smartwatch">Smartwatch</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="field">
                <label class="label">Device Model <span style="color:var(--c-error);">*</span></label>
                <input class="input" formControlName="deviceModel" placeholder="e.g. iPhone 14 Pro, Galaxy S23">
              </div>
              <div class="field">
                <label class="label">IMEI / Serial <span class="label-hint">(optional)</span></label>
                <input class="input" formControlName="imeiNumber" placeholder="15-digit IMEI">
              </div>
              <div class="field">
                <label class="label">Device Color <span class="label-hint">(optional)</span></label>
                <input class="input" formControlName="deviceColor" placeholder="e.g. Midnight Black">
              </div>
            </div>
          </div>

          <!-- Step 2: Issues -->
          <div class="card-lifted" style="padding:28px;margin-bottom:20px;border-radius:var(--r-xl);">
            <div class="flex items-center gap-3 mb-5">
              <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--c-brand),var(--c-violet));display:grid;place-items:center;color:#fff;font-family:'Syne',sans-serif;font-weight:800;font-size:.875rem;flex-shrink:0;">2</div>
              <div>
                <h2 style="font-family:'Syne',sans-serif;font-size:1.05rem;font-weight:800;margin:0 0 2px;">Select Issue(s)</h2>
                <div class="text-xs text-muted">Tap all that apply</div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:20px;">
              @for (issue of issueTypes; track issue.id) {
                <div class="issue-card" (click)="toggleIssue(issue.id)"
                     [style.background]="isSelected(issue.id) ? issue.bg : ''"
                     [style.border-color]="isSelected(issue.id) ? issue.color : ''">
                  @if (isSelected(issue.id)) {
                    <div class="issue-check"><span class="i xs f" style="color:#fff;font-size:11px;">check</span></div>
                  }
                  <span class="i md" [style.color]="issue.color" style="display:block;margin-bottom:8px;">{{ issue.icon }}</span>
                  <div style="font-size:.78rem;font-weight:600;color:var(--c-ink-700);line-height:1.3;">{{ issue.label }}</div>
                </div>
              }
            </div>
            @if (selectedIssues().length === 0) {
              <div style="display:flex;align-items:center;gap:6px;font-size:.78rem;color:var(--c-warning);padding:8px 12px;background:var(--c-warning-bg);border-radius:var(--r-xs);">
                <span class="i xs">warning</span> Please select at least one issue type
              </div>
            }
            <div class="field mt-4">
              <label class="label">Describe the Problem <span style="color:var(--c-error);">*</span></label>
              <textarea class="textarea" formControlName="problemDescription" rows="4" placeholder="Describe the issue in detail — when it started, what happened, any error messages…" style="min-height:110px;"></textarea>
            </div>
          </div>

          <!-- Step 3: Priority -->
          <div class="card-lifted" style="padding:28px;margin-bottom:24px;border-radius:var(--r-xl);">
            <div class="flex items-center gap-3 mb-5">
              <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--c-brand),var(--c-violet));display:grid;place-items:center;color:#fff;font-family:'Syne',sans-serif;font-weight:800;font-size:.875rem;flex-shrink:0;">3</div>
              <h2 style="font-family:'Syne',sans-serif;font-size:1.05rem;font-weight:800;margin:0;">Priority & Photo</h2>
            </div>
            <div class="flex gap-3 flex-wrap mb-4">
              @for (p of priorities; track p.value) {
                <label style="flex:1;min-width:120px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 12px;border:2px solid;border-radius:var(--r-md);cursor:pointer;transition:all var(--t-fast);text-align:center;"
                       [style.border-color]="form.controls.priority.value===p.value ? p.border : 'var(--c-ink-200)'"
                       [style.background]="form.controls.priority.value===p.value ? p.bg : 'var(--c-white)'">
                  <input type="radio" formControlName="priority" [value]="p.value" style="display:none;">
                  <span class="i sm" [style.color]="p.border">{{ p.icon }}</span>
                  <span style="font-weight:700;font-size:.82rem;" [style.color]="p.border">{{ p.label }}</span>
                  <span class="text-xs text-muted">{{ p.desc }}</span>
                </label>
              }
            </div>
            <div class="field">
              <label class="label">Device Photos <span class="label-hint">(optional — add front, back, side angles for a faster diagnosis)</span></label>
              <div class="flex gap-2 flex-wrap" style="margin-top:6px;">
                <label class="btn btn-outline btn-sm" style="position:relative;overflow:hidden;">
                  @if (uploadingImage()) { <div class="spinner sm"></div> } @else { <span class="i sm">upload</span> }
                  Upload Photo
                  <input type="file" accept="image/*" multiple (change)="uploadRepairImages($event)"
                    style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;">
                </label>
                <label class="btn btn-ghost btn-sm" style="position:relative;overflow:hidden;">
                  <span class="i sm">photo_camera</span> Click Photo
                  <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" (change)="uploadRepairImages($event)"
                    style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;">
                </label>
              </div>
              @if (deviceImages().length) {
                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
                  @for (img of deviceImages(); track img; let i = $index) {
                    <div style="position:relative;width:96px;height:96px;">
                      <img [src]="img | mediaUrl" alt="Repair device photo" style="width:100%;height:100%;object-fit:cover;border-radius:var(--r-md);border:1px solid var(--c-ink-200);">
                      <button type="button" (click)="removeDeviceImage(i)"
                        style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:var(--c-error);color:#fff;border:none;cursor:pointer;font-size:.7rem;line-height:1;">✕</button>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <button class="btn btn-primary btn-xl w-full justify-center" type="submit" [disabled]="form.invalid || selectedIssues().length===0 || submitting()">
            @if (submitting()) { <div class="spinner white sm"></div> } @else { <span class="i sm">send</span> }
            Submit Repair Request
          </button>
        </form>

      } @else {
        <!-- Success -->
        <div class="card-lifted" style="padding:56px 40px;text-align:center;border-radius:var(--r-xl);" class="anim-bounce">
          <div class="icon-box icon-box-success xl round" style="margin:0 auto 20px;">
            <span class="i xl f">check_circle</span>
          </div>
          <h2 style="font-family:'Syne',sans-serif;font-size:1.5rem;font-weight:800;margin-bottom:8px;">Request Submitted!</h2>
          <p class="text-muted mb-2">Request #: <strong style="color:var(--c-brand);font-family:monospace;">{{ submittedRepair()?.requestNumber }}</strong></p>
          <p class="text-sm text-muted mb-6" style="max-width:340px;margin-left:auto;margin-right:auto;">We'll diagnose your device and send an estimate within 2–4 hours via WhatsApp and email.</p>
          <button class="btn btn-primary" (click)="resetForm()"><span class="i sm">add</span> Book Another Repair</button>
        </div>
      }
    </div>

    <!-- Sidebar: My Repairs -->
    <div style="position:sticky;top:calc(var(--nav-h)+16px);display:flex;flex-direction:column;gap:16px;">
      <div class="card overflow-hidden">
        <div style="padding:16px 20px;border-bottom:1px solid var(--c-ink-100);display:flex;justify-content:space-between;align-items:center;">
          <h3 style="font-weight:700;font-size:.9rem;margin:0;">My Repairs</h3>
          <span class="badge badge-brand">{{ myRepairs().length }}</span>
        </div>
        @if (myRepairs().length === 0) {
          <div class="empty" style="padding:32px 16px;">
            <span class="i" style="font-size:40px;color:var(--c-ink-200);">build</span>
            <h3 style="font-size:.875rem;">No repairs yet</h3>
            <p style="font-size:.78rem;">Submit your first repair request</p>
          </div>
        }
        @for (r of myRepairs().slice(0, 4); track r.id) {
          <div style="padding:14px 20px;border-bottom:1px solid var(--c-ink-50);">
            <div class="flex justify-between items-start mb-2">
              <div>
                <div style="font-weight:700;font-size:.875rem;color:var(--c-ink-900);">{{ r.deviceModel }}</div>
                <div style="font-family:monospace;font-size:.7rem;color:var(--c-brand);">{{ r.requestNumber }}</div>
              </div>
              <span class="chip" [class]="'chip-'+r.status" style="font-size:.65rem;">{{ r.status.replace('_',' ') }}</span>
            </div>
            <!-- Progress bar -->
            <div class="progress-track">
              <div class="progress-fill" [style.width]="repairProgress(r.status)+'%'"></div>
            </div>
            <div class="text-xs text-muted mt-2">{{ latestRepairNote(r) }}</div>
            @if (r.estimatedCost) {
              <div style="font-size:.78rem;margin-top:6px;">
                Est: <strong style="color:var(--c-success);">{{ r.estimatedCost | currency:'INR':'₹':'1.0-0' }}</strong>
                @if (r.estimatedDelivery) { · <span class="text-muted">{{ r.estimatedDelivery }}</span> }
              </div>
            }
          </div>
        }
      </div>

      <!-- Quick help card -->
      <div style="background:linear-gradient(135deg,var(--c-brand),var(--c-violet));border-radius:var(--r-lg);padding:20px;color:#fff;">
        <div class="flex items-center gap-2 mb-2">
          <span class="i sm">support_agent</span>
          <span style="font-weight:700;font-size:.9rem;">Need quick help?</span>
        </div>
        <p style="font-size:.8rem;opacity:.8;margin-bottom:14px;line-height:1.5;">Chat with our repair experts directly for urgent issues.</p>
        <a href="https://wa.me/919028770001" target="_blank" class="btn btn-white btn-sm w-full justify-center" style="font-size:.8rem;">
          <span class="i xs">chat</span> WhatsApp Support
        </a>
      </div>
    </div>
  </div>
</div>

<!-- ── Reviews ─────────────────────────────────────────────── -->
<section class="section" style="background:var(--c-ink-50);">
  <div class="wrap">
    <app-reviews reviewType="REPAIR" title="Repair Service Reviews"></app-reviews>
  </div>
</section>
  `
})
export class RepairsComponent implements OnInit {
  private fb       = inject(FormBuilder);
  private platform = inject(PlatformService);
  private snack    = inject(MatSnackBar);

  readonly submitted      = signal(false);
  readonly isMobile = (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
  readonly submitting     = signal(false);
  readonly uploadingImage = signal(false);
  readonly submittedRepair= signal<RepairRequest|null>(null);
  readonly myRepairs      = signal<RepairRequest[]>([]);
  readonly selectedIssues = signal<string[]>([]);
  readonly issueTypes = ISSUES;

  readonly priorities = [
    { value:'NORMAL', label:'Normal',  desc:'2–3 days',   icon:'schedule',    border:'var(--c-ink-400)', bg:'var(--c-ink-50)' },
    { value:'HIGH',   label:'High',    desc:'Same day',   icon:'bolt',        border:'var(--c-accent-dark)', bg:'var(--c-accent-bg)' },
    { value:'URGENT', label:'Urgent',  desc:'Priority',   icon:'emergency',   border:'var(--c-error)', bg:'var(--c-error-bg)' },
  ];

  readonly form = this.fb.nonNullable.group({
    deviceCategory:     ['', Validators.required],
    deviceModel:        ['', Validators.required],
    imeiNumber:         [''],
    deviceColor:        [''],
    problemDescription: ['', [Validators.required, Validators.minLength(20)]],
    priority:           ['NORMAL'],
  });

  readonly deviceImages = signal<string[]>([]);

  ngOnInit(): void {
    this.platform.myRepairs().subscribe(p => this.myRepairs.set(p.content));
  }

  toggleIssue(id: string): void {
    this.selectedIssues.update(l => l.includes(id) ? l.filter(i => i!==id) : [...l, id]);
  }
  isSelected(id: string): boolean { return this.selectedIssues().includes(id); }

  repairProgress(status: string): number {
    const steps: Record<string,number> = { REQUESTED:10, DIAGNOSING:25, WAITING_FOR_APPROVAL:40, IN_PROGRESS:60, READY_FOR_PICKUP:85, COMPLETED:100, CANCELLED:0 };
    return steps[status] ?? 0;
  }

  latestRepairNote(repair: RepairRequest): string {
    return repair.updates.length ? repair.updates[repair.updates.length - 1].note : 'Processing your request...';
  }

  uploadRepairImages(event: Event): void {
    const files = Array.from((event.target as HTMLInputElement).files || []);
    (event.target as HTMLInputElement).value = ''; // allow re-selecting the same file later
    if (!files.length) return;
    this.uploadingImage.set(true);
    let remaining = files.length;
    let hadError = false;
    files.forEach(file => {
      this.platform.uploadFile('repair', file).subscribe({
        next: res => {
          this.deviceImages.update(list => [...list, res.url]);
          if (--remaining === 0) this.uploadingImage.set(false);
        },
        error: e => {
          hadError = true;
          if (--remaining === 0) this.uploadingImage.set(false);
          if (hadError) this.snack.open(e?.error?.message || 'Image upload failed', 'Close', { duration: 3500 });
        }
      });
    });
  }

  removeDeviceImage(index: number): void {
    this.deviceImages.update(list => list.filter((_, i) => i !== index));
  }

  submit(): void {
    if (this.form.invalid || this.selectedIssues().length === 0) return;
    this.submitting.set(true);
    this.platform.createRepair({
      ...this.form.getRawValue(),
      issueTypes: this.selectedIssues(),
      imageUrls: this.deviceImages(),
      imageUrl: this.deviceImages()[0] || null,
    }).subscribe({
      next:  r => { this.submitting.set(false); this.submitted.set(true); this.submittedRepair.set(r); this.myRepairs.update(l => [r,...l]); },
      error: e => { this.submitting.set(false); this.snack.open(e?.error?.message || 'Failed to submit', 'Close', { duration: 4000 }); }
    });
  }

  resetForm(): void {
    this.submitted.set(false); this.submittedRepair.set(null); this.selectedIssues.set([]);
    this.form.reset({ priority:'NORMAL' });
  }
}