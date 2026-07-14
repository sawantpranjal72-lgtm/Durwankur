import { Component, Input, OnInit, OnChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MATERIAL_IMPORTS } from '../../../shared/material';
import { PlatformService } from '../../../core/services/platform.service';
import { ProductVariant } from '../../../core/models';

const BADGE_OPTIONS = [
  { label: 'Green — Original',  value: '#16a34a' },
  { label: 'Amber — Good',      value: '#d97706' },
  { label: 'Red — Budget',      value: '#dc2626' },
  { label: 'Blue — Premium',    value: '#2563eb' },
  { label: 'Purple — Special',  value: '#7c3aed' },
  { label: 'Slate — Standard',  value: '#475569' },
];

const PRESET_LABELS = ['Original', 'Good', 'Cheap', 'Budget', 'Economy', 'Premium', 'Standard', 'Refurbished'];

@Component({
  selector: 'app-product-variants',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ...MATERIAL_IMPORTS],
  styles: [`
    :host { display:block; }
    .pv-header { display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:18px;flex-wrap:wrap; }
    .pv-title { margin:0;font-size:.95rem;font-weight:800;color:#1e293b;display:flex;align-items:center;gap:6px; }
    .pv-sub { margin:3px 0 0;font-size:.75rem;color:#64748b; }
    /* Empty */
    .pv-empty { text-align:center;padding:40px 20px;background:#f8fafc;border-radius:14px;border:2px dashed #e2e8f0;display:flex;flex-direction:column;align-items:center;gap:10px;color:#94a3b8; }
    /* Grid */
    .pv-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px; }
    /* Card */
    .pv-card { border:2px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#fff;transition:all .2s;position:relative; }
    .pv-card:hover { border-color:#6366f1;box-shadow:0 4px 20px rgba(99,102,241,.12); }
    .pv-card.inactive { opacity:.5;filter:grayscale(.5); }
    .pv-badge { padding:5px 0;font-size:.72rem;font-weight:800;color:#fff;letter-spacing:.04em;text-align:center; }
    /* Images */
    .pv-img-area { height:110px;display:flex;align-items:center;justify-content:center;background:#f8fafc;position:relative;overflow:hidden; }
    .pv-main-img { max-width:100%;max-height:110px;object-fit:contain;transition:transform .3s; }
    .pv-card:hover .pv-main-img { transform:scale(1.04); }
    .pv-img-placeholder { color:#cbd5e1;display:grid;place-items:center;width:100%;height:100%; }
    .pv-img-count { position:absolute;bottom:5px;right:6px;background:rgba(0,0,0,.55);color:#fff;font-size:.62rem;font-weight:700;padding:2px 5px;border-radius:10px; }
    /* Details */
    .pv-details { padding:9px 12px;display:flex;flex-direction:column;gap:2px; }
    .pv-label-row { display:flex;align-items:center;justify-content:space-between; }
    .pv-label-name { font-size:.78rem;font-weight:800;color:#1e293b; }
    .pv-price { font-size:1rem;font-weight:900;color:#1e293b; }
    .pv-compare { font-size:.72rem;color:#94a3b8;text-decoration:line-through; }
    .pv-stock { font-size:.7rem;color:#64748b;display:flex;align-items:center;gap:3px; }
    .pv-stock.low { color:#ef4444; }
    /* Actions */
    .pv-actions { display:flex;justify-content:flex-end;border-top:1px solid #f1f5f9;padding:3px 4px; }
    /* Skeletons */
    .skel { background:linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:6px; }
    @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
    /* Form modal */
    .modal-overlay { position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px); }
    .modal-panel { background:#fff;border-radius:20px;width:100%;max-width:640px;max-height:92vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.2);animation:slideUp .22s cubic-bezier(.4,0,.2,1); }
    @keyframes slideUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:none} }
    .modal-head { display:flex;align-items:center;justify-content:space-between;padding:18px 22px 14px;border-bottom:1px solid #f1f5f9;position:sticky;top:0;background:#fff;z-index:1; }
    .modal-head h3 { margin:0;font-size:.95rem;font-weight:800; }
    .modal-foot { display:flex;gap:10px;justify-content:flex-end;padding-top:16px; }
    .vform { padding:18px 22px;display:flex;flex-direction:column;gap:14px; }
    .form-row { display:flex;gap:12px;flex-wrap:wrap; }
    .preset-chips { display:flex;flex-wrap:wrap;gap:5px; }
    .preset-chip { padding:4px 12px;border:1.5px solid #e2e8f0;border-radius:20px;font-size:.78rem;font-weight:700;background:#f8fafc;cursor:pointer;transition:all .15s;color:#374151; }
    .preset-chip:hover,.preset-chip.active { border-color:#6366f1;background:#eef2ff;color:#6366f1; }
    .img-urls-area { width:100%;border:1.5px solid #e2e8f0;border-radius:10px;padding:10px;font-size:.82rem;font-family:monospace;resize:vertical;box-sizing:border-box;outline:none;line-height:1.6; }
    .img-urls-area:focus { border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.12); }
    .img-preview-row { display:flex;gap:8px;flex-wrap:wrap;margin-top:4px; }
    .img-preview-thumb { width:64px;height:64px;object-fit:cover;border-radius:8px;border:1.5px solid #e2e8f0;cursor:pointer;transition:border-color .15s; }
    .img-preview-thumb:hover { border-color:#6366f1; }
    .confirm-overlay { position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:1001;display:flex;align-items:center;justify-content:center;padding:16px; }
    .confirm-panel { background:#fff;border-radius:16px;padding:28px 24px;max-width:380px;width:100%;text-align:center;box-shadow:0 16px 48px rgba(0,0,0,.18); }
    .flex-1 { flex:1;min-width:150px; }
    .w-full { width:100%; }
  `],
  template: `
<div>
  <!-- Header -->
  <div class="pv-header">
    <div>
      <h3 class="pv-title">
        <span class="material-symbols-rounded" style="color:#6366f1;font-size:1.1rem;">tune</span>
        Product Variants
      </h3>
      <p class="pv-sub">Add Original / Good / Cheap options — each with its own price &amp; images</p>
    </div>
    <button mat-raised-button color="primary" (click)="openForm(null)">
      <mat-icon>add</mat-icon> Add Variant
    </button>
  </div>

  <!-- Loading skeletons -->
  @if (loading()) {
    <div class="pv-grid">
      @for (i of [1,2,3]; track i) {
        <div class="pv-card">
          <div class="skel" style="height:12px;border-radius:0;"></div>
          <div class="pv-img-area"><div class="skel" style="width:80px;height:80px;border-radius:8px;"></div></div>
          <div class="pv-details"><div class="skel" style="height:14px;width:60%;"></div><div class="skel" style="height:10px;width:40%;margin-top:4px;"></div></div>
        </div>
      }
    </div>
  }

  <!-- Empty -->
  @if (!loading() && variants().length === 0) {
    <div class="pv-empty">
      <span class="material-symbols-rounded" style="font-size:2.2rem;">tune</span>
      <p style="margin:0;font-size:.85rem;">No variants yet. Add quality tiers like Original, Good, or Budget so customers can compare.</p>
      <button mat-stroked-button color="primary" (click)="openForm(null)">
        <mat-icon>add</mat-icon> Add First Variant
      </button>
    </div>
  }

  <!-- Variant cards -->
  @if (!loading() && variants().length > 0) {
    <div class="pv-grid">
      @for (v of variants(); track v.id) {
        <div class="pv-card" [class.inactive]="!v.active">
          <!-- Badge strip -->
          <div class="pv-badge" [style.background]="v.badgeColor || '#64748b'">{{ v.label }}</div>

          <!-- Images -->
          <div class="pv-img-area">
            @if (v.images && v.images.length > 0) {
              <img [src]="v.images[0]" [alt]="v.label" class="pv-main-img" loading="lazy">
              @if (v.images.length > 1) {
                <span class="pv-img-count">+{{ v.images.length - 1 }} imgs</span>
              }
            } @else {
              <div class="pv-img-placeholder">
                <span class="material-symbols-rounded" style="font-size:2rem;">image_not_supported</span>
              </div>
            }
          </div>

          <!-- Details -->
          <div class="pv-details">
            <div class="pv-label-row">
              <span class="pv-price">₹{{ v.price | number:'1.0-0' }}</span>
              @if (!v.active) { <span style="font-size:.62rem;background:#fef2f2;color:#dc2626;padding:1px 5px;border-radius:4px;font-weight:700;">OFF</span> }
            </div>
            @if (v.comparePrice && v.comparePrice > v.price) {
              <span class="pv-compare">₹{{ v.comparePrice | number:'1.0-0' }}</span>
            }
            <div class="pv-stock" [class.low]="v.stockQuantity < 5">
              <span class="material-symbols-rounded" style="font-size:.85rem;">inventory_2</span>
              {{ v.stockQuantity }} in stock
            </div>
          </div>

          <!-- Actions -->
          <div class="pv-actions">
            <button mat-icon-button color="primary" (click)="openForm(v)" matTooltip="Edit"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button [color]="v.active ? 'warn' : 'accent'" (click)="toggle(v)"
              [matTooltip]="v.active ? 'Deactivate' : 'Activate'">
              <mat-icon>{{ v.active ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <button mat-icon-button color="warn" (click)="confirmDelete(v)" matTooltip="Delete"><mat-icon>delete</mat-icon></button>
          </div>
        </div>
      }

      <!-- Add another card -->
      <div class="pv-card" style="cursor:pointer;border-style:dashed;display:flex;align-items:center;justify-content:center;min-height:200px;color:#94a3b8;"
        (click)="openForm(null)">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;">
          <span class="material-symbols-rounded" style="font-size:2rem;">add_circle</span>
          <span style="font-size:.78rem;font-weight:700;">Add Variant</span>
        </div>
      </div>
    </div>
  }
</div>

<!-- ── ADD / EDIT FORM MODAL ───────────────────────────────── -->
@if (formOpen()) {
  <div class="modal-overlay" (click)="closeForm()">
    <div class="modal-panel" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <h3>{{ editing() ? 'Edit: ' + editing()!.label : 'Add Product Variant' }}</h3>
        <button mat-icon-button (click)="closeForm()"><mat-icon>close</mat-icon></button>
      </div>

      <div class="vform">

        <!-- Preset label chips -->
        <div>
          <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#64748b;margin-bottom:6px;">Quick Labels</div>
          <div class="preset-chips">
            @for (p of presets; track p) {
              <button type="button" class="preset-chip" [class.active]="form.get('label')!.value === p"
                (click)="form.get('label')!.setValue(p)">{{ p }}</button>
            }
          </div>
        </div>

        <!-- Label + Badge Color -->
        <div class="form-row">
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>Variant Label *</mat-label>
            <input matInput [formControl]="form.controls.label" placeholder="e.g. Original, Good, Budget">
            <mat-error>Label is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" style="width:195px;">
            <mat-label>Badge Color</mat-label>
            <mat-select [formControl]="form.controls.badgeColor">
              @for (b of badgeOpts; track b.value) {
                <mat-option [value]="b.value">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:middle;" [style.background]="b.value"></span>
                  {{ b.label }}
                </mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Color preview strip -->
        @if (form.controls.badgeColor.value) {
          <div style="height:8px;border-radius:4px;" [style.background]="form.controls.badgeColor.value"></div>
        }

        <!-- Price row -->
        <div class="form-row">
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>Selling Price (₹) *</mat-label>
            <input matInput type="number" [formControl]="form.controls.price" min="0">
            <mat-error>Valid price required</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline" class="flex-1">
            <mat-label>MRP / Compare Price (₹)</mat-label>
            <input matInput type="number" [formControl]="form.controls.comparePrice" min="0">
            <mat-hint>Strike-through "original" price</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline" style="width:120px;">
            <mat-label>Stock *</mat-label>
            <input matInput type="number" [formControl]="form.controls.stockQuantity" min="0">
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Sort Order</mat-label>
          <input matInput type="number" [formControl]="form.controls.sortOrder" min="1">
          <mat-hint>Lower number shown first (1 = first)</mat-hint>
        </mat-form-field>

        <!-- Image URLs -->
        <div>
          <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#64748b;margin-bottom:6px;">
            Variant Images
            <span style="font-weight:400;text-transform:none;color:#94a3b8;">(one URL per line — users can swipe through these)</span>
          </div>
          <textarea class="img-urls-area" [formControl]="form.controls.imagesRaw" rows="5"
            placeholder="https://example.com/product-original-front.jpg&#10;https://example.com/product-original-back.jpg&#10;https://example.com/product-original-box.jpg"
            (input)="updatePreview()"></textarea>
          <p style="font-size:.7rem;color:#94a3b8;margin:4px 0 0;">First image = primary display. Users swipe through all images like Amazon/Flipkart.</p>

          <!-- Upload from device / camera -->
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border:1.5px solid #e2e8f0;border-radius:8px;cursor:pointer;font-size:.78rem;background:#f8fafc;position:relative;overflow:hidden;">
              <span class="material-symbols-rounded" style="font-size:1rem;">upload_file</span> Upload Image
              <input type="file" accept="image/*" multiple style="position:absolute;inset:0;opacity:0;cursor:pointer;"
                (change)="uploadVariantImage($event)">
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border:1.5px solid #e2e8f0;border-radius:8px;cursor:pointer;font-size:.78rem;background:#f8fafc;position:relative;overflow:hidden;">
              <span class="material-symbols-rounded" style="font-size:1rem;">photo_camera</span> Take Photo
              <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" style="position:absolute;inset:0;opacity:0;cursor:pointer;"
                (change)="uploadVariantImage($event)">
            </label>
          </div>

          <!-- Image previews -->
          @if (previewImages().length > 0) {
            <div class="img-preview-row">
              @for (img of previewImages(); track $index; let i = $index) {
                <div style="position:relative;">
                  <img [src]="img" class="img-preview-thumb" [alt]="'Preview ' + (i+1)">
                  @if (i === 0) {
                    <span style="position:absolute;bottom:2px;left:2px;font-size:.55rem;background:#6366f1;color:#fff;padding:1px 4px;border-radius:3px;font-weight:700;">PRIMARY</span>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Active toggle -->
        <mat-slide-toggle [formControl]="form.controls.active" color="primary">
          Active (visible to customers)
        </mat-slide-toggle>

        <!-- Foot -->
        <div class="modal-foot">
          <button type="button" mat-stroked-button (click)="closeForm()" [disabled]="saving()">Cancel</button>
          <button type="button" mat-raised-button color="primary"
            [disabled]="saving() || form.controls.label.invalid || form.controls.price.invalid"
            (click)="save()">
            @if (saving()) { <mat-spinner diameter="18" style="margin-right:6px;"></mat-spinner> }
            {{ editing() ? 'Update Variant' : 'Add Variant' }}
          </button>
        </div>
      </div>
    </div>
  </div>
}

<!-- ── DELETE CONFIRM ─────────────────────────────────────── -->
@if (deleteTarget()) {
  <div class="confirm-overlay" (click)="deleteTarget.set(null)">
    <div class="confirm-panel" (click)="$event.stopPropagation()">
      <span class="material-symbols-rounded" style="font-size:2.5rem;color:#dc2626;">warning</span>
      <h3 style="margin:8px 0 6px;font-size:.95rem;font-weight:800;">Delete "{{ deleteTarget()!.label }}"?</h3>
      <p style="font-size:.82rem;color:#64748b;margin:0 0 20px;">This will permanently remove this variant, its pricing, and images.</p>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button mat-stroked-button (click)="deleteTarget.set(null)">Cancel</button>
        <button mat-raised-button color="warn" (click)="doDelete()" [disabled]="saving()">
          @if (saving()) { <mat-spinner diameter="16" style="margin-right:6px;"></mat-spinner> }
          Delete Permanently
        </button>
      </div>
    </div>
  </div>
}
  `
})
export class ProductVariantsComponent implements OnInit, OnChanges {
  @Input({ required: true }) productId!: string;

  private svc   = inject(PlatformService);
  private fb    = inject(FormBuilder);
  private snack = inject(MatSnackBar);

  readonly variants     = signal<ProductVariant[]>([]);
  readonly loading      = signal(false);
  readonly isMobile = (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
  readonly saving       = signal(false);
  readonly formOpen     = signal(false);
  readonly editing      = signal<ProductVariant | null>(null);
  readonly deleteTarget = signal<ProductVariant | null>(null);
  readonly previewImages= signal<string[]>([]);

  readonly presets    = PRESET_LABELS;
  readonly badgeOpts  = BADGE_OPTIONS;

  form = this.fb.group({
    label:         ['', Validators.required],
    badgeColor:    ['#16a34a'],
    price:         [0, [Validators.required, Validators.min(0)]],
    comparePrice:  [null as number | null],
    stockQuantity: [0, Validators.min(0)],
    sortOrder:     [1, Validators.min(1)],
    active:        [true],
    imagesRaw:     [''],
  });

  ngOnInit() { this.load(); }
  ngOnChanges() { if (this.productId) this.load(); }

  load() {
    if (!this.productId) return;
    this.loading.set(true);
    this.svc.productVariants(this.productId).subscribe({
      next: v => { this.variants.set(v); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openForm(v: ProductVariant | null) {
    this.editing.set(v);
    if (v) {
      this.form.patchValue({
        label: v.label, badgeColor: v.badgeColor || '#16a34a',
        price: v.price, comparePrice: v.comparePrice ?? null,
        stockQuantity: v.stockQuantity, sortOrder: v.sortOrder,
        active: v.active, imagesRaw: (v.images || []).join('\n'),
      });
      this.previewImages.set(v.images || []);
    } else {
      this.form.reset({
        label: '', badgeColor: '#16a34a', price: 0, comparePrice: null,
        stockQuantity: 0, sortOrder: this.variants().length + 1, active: true, imagesRaw: '',
      });
      this.previewImages.set([]);
    }
    this.formOpen.set(true);
  }

  closeForm() { this.formOpen.set(false); this.editing.set(null); }

  updatePreview() {
    const raw = this.form.controls.imagesRaw.value || '';
    const imgs = raw.split('\n').map((s: string) => s.trim()).filter((s: string) => s.startsWith('http'));
    this.previewImages.set(imgs);
  }

  uploadVariantImage(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files || !files.length) return;
    Array.from(files).forEach(file => {
      this.svc.uploadFile('product', file).subscribe({
        next: res => {
          const current = this.form.controls.imagesRaw.value || '';
          const newVal = current ? current + '\n' + res.url : res.url;
          this.form.controls.imagesRaw.setValue(newVal);
          this.updatePreview();
          this.snack.open('Image uploaded', 'OK', { duration: 2000 });
        },
        error: () => this.snack.open('Upload failed', 'Dismiss', { duration: 3000 }),
      });
    });
    (event.target as HTMLInputElement).value = '';
  }

  save() {
    if (this.form.controls.label.invalid || this.form.controls.price.invalid) return;
    const val = this.form.getRawValue();
    const images = (val.imagesRaw || '').split('\n').map((s: string) => s.trim()).filter((s: string) => !!s);
    const body = {
      label: val.label, badgeColor: val.badgeColor,
      price: val.price, comparePrice: val.comparePrice || null,
      stockQuantity: val.stockQuantity, sortOrder: val.sortOrder,
      active: val.active, images,
    };
    this.saving.set(true);
    const req = this.editing()
      ? this.svc.updateVariant(this.productId, this.editing()!.id, body as Record<string, unknown>)
      : this.svc.addVariant(this.productId, body as Record<string, unknown>);
    req.subscribe({
      next: v => {
        if (this.editing()) {
          this.variants.update(list => list.map(x => x.id === v.id ? v : x));
          this.snack.open(`"${v.label}" updated!`, 'OK', { duration: 2500 });
        } else {
          this.variants.update(list => [...list, v]);
          this.snack.open(`"${v.label}" variant added!`, 'OK', { duration: 2500 });
        }
        this.saving.set(false);
        this.closeForm();
      },
      error: e => {
        this.saving.set(false);
        this.snack.open(e?.error?.message || 'Save failed', 'Dismiss', { duration: 4000 });
      },
    });
  }

  toggle(v: ProductVariant) {
    this.svc.toggleVariant(this.productId, v.id).subscribe({
      next: updated => {
        this.variants.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.snack.open(`"${updated.label}" ${updated.active ? 'activated' : 'deactivated'}`, 'OK', { duration: 2500 });
      },
      error: () => this.snack.open('Error toggling variant', 'Dismiss', { duration: 3000 }),
    });
  }

  confirmDelete(v: ProductVariant) { this.deleteTarget.set(v); }

  doDelete() {
    const v = this.deleteTarget();
    if (!v) return;
    this.saving.set(true);
    this.svc.deleteVariant(this.productId, v.id).subscribe({
      next: () => {
        this.variants.update(list => list.filter(x => x.id !== v.id));
        this.deleteTarget.set(null);
        this.saving.set(false);
        this.snack.open(`"${v.label}" deleted`, 'OK', { duration: 2500 });
      },
      error: e => {
        this.saving.set(false);
        this.snack.open(e?.error?.message || 'Delete failed', 'Dismiss', { duration: 4000 });
      },
    });
  }
}