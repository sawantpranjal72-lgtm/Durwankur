import { Component, Input, OnChanges, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormArray, Validators, AbstractControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MATERIAL_IMPORTS } from '../../../shared/material';
import { CourseModule } from '../../../core/models';

const MODULE_ICONS = ['book', 'build', 'code', 'devices', 'network_wifi', 'battery_charging_full',
  'hardware', 'memory', 'settings', 'electrical_services', 'handyman', 'phone_android',
  'construction', 'science', 'school', 'auto_fix_high', 'biotech', 'precision_manufacturing'];

@Component({
  selector: 'app-course-modules',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ...MATERIAL_IMPORTS],
  template: `
<div class="cm-panel">
  <div class="cm-header">
    <div>
      <h3 class="cm-title"><span class="i sm">view_module</span> Course Modules</h3>
      <p class="cm-subtitle">Structure your course into clear modules. Students see this before enrolling.</p>
    </div>
    <div class="flex gap-2">
      <button mat-stroked-button (click)="addModule()">
        <mat-icon>add</mat-icon> Add Module
      </button>
    </div>
  </div>

  <!-- Number of modules quick-add -->
  @if (modules.length === 0) {
    <div class="cm-quick-add">
      <p class="cm-quick-label">How many modules does this course have?</p>
      <div class="cm-quick-row">
        @for (n of quickCounts; track n) {
          <button class="quick-btn" (click)="addModules(n)">{{ n }}</button>
        }
        <input type="number" class="quick-input" [(ngModel)]="customCount" min="1" max="50" placeholder="Custom">
        <button mat-flat-button color="primary" (click)="addModules(customCount)" [disabled]="!customCount || customCount < 1">
          Add {{ customCount || '' }} Modules
        </button>
      </div>
    </div>
  }

  <!-- Module List -->
  <div class="cm-list" formArrayName="modules" [formGroup]="form">
    @for (ctrl of modulesArray.controls; track $index; let i = $index) {
      <div class="cm-card" [formGroupName]="i">
        <!-- Card Header -->
        <div class="cm-card-head">
          <div class="cm-card-num">{{ i + 1 }}</div>
          <mat-form-field appearance="outline" class="flex-1" style="margin-bottom:-1.25em">
            <mat-label>Module Title *</mat-label>
            <input matInput formControlName="title" placeholder="e.g. Basic Electronics, LCD Repair">
          </mat-form-field>

          <mat-form-field appearance="outline" style="width:120px;margin-bottom:-1.25em">
            <mat-label>Hours</mat-label>
            <input matInput type="number" formControlName="durationHours" min="0" placeholder="0">
          </mat-form-field>

          <mat-form-field appearance="outline" style="width:160px;margin-bottom:-1.25em">
            <mat-label>Icon</mat-label>
            <mat-select formControlName="iconName">
              @for (ic of icons; track ic) {
                <mat-option [value]="ic">
                  <mat-icon style="vertical-align:middle;margin-right:6px;font-size:1rem;">{{ ic }}</mat-icon>
                  {{ ic }}
                </mat-option>
              }
            </mat-select>
          </mat-form-field>

          <div class="cm-card-actions">
            <button mat-icon-button (click)="move(i, -1)" [disabled]="i === 0" title="Move Up">
              <mat-icon>arrow_upward</mat-icon>
            </button>
            <button mat-icon-button (click)="move(i, 1)" [disabled]="i === modulesArray.length - 1" title="Move Down">
              <mat-icon>arrow_downward</mat-icon>
            </button>
            <button mat-icon-button color="warn" (click)="removeModule(i)" title="Remove">
              <mat-icon>delete</mat-icon>
            </button>
          </div>
        </div>

        <!-- Short Description -->
        <mat-form-field appearance="outline" class="w-full" style="margin-top:12px">
          <mat-label>Module Description</mat-label>
          <textarea matInput formControlName="description" rows="2"
            placeholder="Brief overview of what this module covers"></textarea>
        </mat-form-field>

        <!-- Description Points (bullet points) -->
        <div class="dp-section" formArrayName="descriptionPoints">
          <div class="dp-label">
            <span class="i xs" style="color:#6366f1">format_list_bulleted</span>
            Topics / Bullet Points
          </div>
          @for (pt of getPoints(i).controls; track $index; let j = $index) {
            <div class="dp-row">
              <span class="dp-dot">•</span>
              <input class="dp-input" [formControlName]="j" placeholder="e.g. Understanding circuit boards">
              <button class="dp-del" type="button" (click)="removePoint(i, j)" title="Remove">
                <mat-icon style="font-size:1rem;width:auto;height:auto;">close</mat-icon>
              </button>
            </div>
          }
          <button type="button" class="dp-add" (click)="addPoint(i)">
            <mat-icon style="font-size:1rem;width:auto;height:auto;">add</mat-icon>
            Add Topic
          </button>
        </div>
      </div>
    }
  </div>

  @if (modulesArray.length > 0) {
    <div class="cm-footer">
      <span style="color:#64748b;font-size:.82rem;">{{ modulesArray.length }} module(s) • {{ totalHours() }} total hours</span>
      <span style="color:#10b981;font-size:.78rem;">💡 Changes are applied when you save the course</span>
    </div>
  }
</div>
  `,
  styles: [`
    .cm-panel { }
    .cm-header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:20px; flex-wrap:wrap; }
    .cm-title { margin:0; font-size:1rem; font-weight:800; color:#1e293b; display:flex; align-items:center; gap:6px; }
    .cm-subtitle { margin:4px 0 0; font-size:.78rem; color:#64748b; }
    .cm-quick-add { background:#f0f9ff; border:1.5px dashed #7dd3fc; border-radius:14px; padding:20px; margin-bottom:20px; }
    .cm-quick-label { font-size:.85rem; font-weight:700; color:#0369a1; margin:0 0 12px; }
    .cm-quick-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
    .quick-btn { width:40px; height:40px; border-radius:50%; border:2px solid #7dd3fc; background:#fff; font-size:.9rem; font-weight:800; color:#0369a1; cursor:pointer; transition:all .15s; }
    .quick-btn:hover { background:#0369a1; color:#fff; border-color:#0369a1; }
    .quick-input { width:80px; padding:8px 10px; border:1.5px solid #e2e8f0; border-radius:8px; font-size:.85rem; text-align:center; }
    .cm-list { display:flex; flex-direction:column; gap:16px; }
    .cm-card { border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; background:#fff; transition:border-color .2s; }
    .cm-card:hover { border-color:#6366f1; }
    .cm-card-head { display:flex; align-items:flex-start; gap:10px; flex-wrap:wrap; }
    .cm-card-num { width:32px; height:32px; background:#6366f1; color:#fff; border-radius:50%; display:grid; place-items:center; font-size:.85rem; font-weight:800; flex-shrink:0; margin-top:8px; }
    .cm-card-actions { display:flex; align-items:center; gap:2px; margin-top:4px; }
    .dp-section { margin-top:10px; }
    .dp-label { display:flex; align-items:center; gap:4px; font-size:.75rem; font-weight:700; color:#374151; text-transform:uppercase; letter-spacing:.04em; margin-bottom:6px; }
    .dp-row { display:flex; align-items:center; gap:6px; margin-bottom:6px; }
    .dp-dot { color:#6366f1; font-weight:800; }
    .dp-input { flex:1; padding:6px 10px; border:1.5px solid #e2e8f0; border-radius:8px; font-size:.84rem; outline:none; }
    .dp-input:focus { border-color:#6366f1; }
    .dp-del { background:none; border:none; cursor:pointer; color:#94a3b8; display:grid; place-items:center; padding:4px; border-radius:6px; }
    .dp-del:hover { color:#dc2626; background:#fef2f2; }
    .dp-add { background:none; border:1.5px dashed #e2e8f0; border-radius:8px; padding:5px 12px; font-size:.8rem; color:#6366f1; cursor:pointer; display:flex; align-items:center; gap:4px; transition:all .15s; width:100%; justify-content:center; }
    .dp-add:hover { border-color:#6366f1; background:#eef2ff; }
    .cm-footer { display:flex; align-items:center; justify-content:space-between; padding:12px 0 0; border-top:1px solid #f1f5f9; margin-top:8px; flex-wrap:wrap; gap:8px; }
    .flex-1 { flex:1; min-width:150px; }
    .flex { display:flex; }
    .gap-2 { gap:8px; }
    .w-full { width:100%; }
  `]
})
export class CourseModulesComponent implements OnChanges {
  @Input() modules: CourseModule[] = [];

  private fb   = inject(FormBuilder);
  private snack= inject(MatSnackBar);

  readonly icons = MODULE_ICONS;
  readonly quickCounts = [3, 4, 5, 6, 8, 10];
  customCount = 4;

  form = this.fb.group({ modules: this.fb.array([]) });

  get modulesArray(): FormArray { return this.form.get('modules') as FormArray; }

  totalHours = computed(() => {
    return this.modulesArray.controls.reduce((sum, ctrl) => sum + (+(ctrl.get('durationHours')?.value || 0)), 0);
  });

  ngOnChanges() {
    while (this.modulesArray.length) this.modulesArray.removeAt(0);
    (this.modules || []).forEach(m => this.modulesArray.push(this.makeGroup(m)));
  }

  private makeGroup(m?: Partial<CourseModule>) {
    const g = this.fb.group({
      title:             [m?.title || '', Validators.required],
      description:       [m?.description || ''],
      durationHours:     [m?.durationHours || 0],
      sortOrder:         [m?.sortOrder || this.modulesArray.length + 1],
      iconName:          [m?.iconName || 'book'],
      descriptionPoints: this.fb.array((m?.descriptionPoints || []).map(p => this.fb.control(p)))
    });
    return g;
  }

  addModule() { this.modulesArray.push(this.makeGroup()); }
  addModules(n: number) { for (let i = 0; i < (n || 0); i++) this.addModule(); }
  removeModule(i: number) { this.modulesArray.removeAt(i); }

  move(i: number, dir: number) {
    const j = i + dir;
    if (j < 0 || j >= this.modulesArray.length) return;
    const a = this.modulesArray.at(i);
    const b = this.modulesArray.at(j);
    this.modulesArray.setControl(i, b);
    this.modulesArray.setControl(j, a);
  }

  getPoints(i: number): FormArray {
    return this.modulesArray.at(i).get('descriptionPoints') as FormArray;
  }
  addPoint(i: number) { this.getPoints(i).push(this.fb.control('')); }
  removePoint(i: number, j: number) { this.getPoints(i).removeAt(j); }

  /** Called by parent to get current module data for course save */
  getValue(): CourseModule[] {
    return this.modulesArray.controls.map((ctrl, idx) => ({
      title:             ctrl.get('title')!.value,
      description:       ctrl.get('description')!.value || undefined,
      durationHours:     +(ctrl.get('durationHours')!.value || 0),
      sortOrder:         idx + 1,
      iconName:          ctrl.get('iconName')!.value || undefined,
      descriptionPoints: (this.getPoints(idx).controls as AbstractControl[])
                           .map(c => c.value as string)
                           .filter(s => !!s?.trim()),
    }));
  }
}
