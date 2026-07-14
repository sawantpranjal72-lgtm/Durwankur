import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../core/i18n/i18n.service';
import { MATERIAL_IMPORTS } from '../material';

@Component({
  selector: 'app-lang-switcher',
  standalone: true,
  imports: [CommonModule, ...MATERIAL_IMPORTS],
  styles: [`
    .gt-btn { display:flex; align-items:center; gap:5px; padding:5px 10px; border-radius:20px; border:1.5px solid rgba(255,255,255,.25); background:transparent; color:inherit; font-size:.78rem; font-weight:600; cursor:pointer; transition:all .15s; white-space:nowrap; }
    .gt-btn:hover { background:rgba(255,255,255,.15); border-color:rgba(255,255,255,.5); }
    .gt-dropdown { position:absolute; top:calc(100% + 6px); right:0; background:#fff; border:1.5px solid #e2e8f0; border-radius:12px; padding:6px; min-width:180px; box-shadow:0 8px 32px rgba(0,0,0,.15); z-index:999; animation:fadeIn .15s ease; }
    @keyframes fadeIn { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:none} }
    .gt-item { display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; padding:8px 10px; border:none; background:transparent; border-radius:8px; cursor:pointer; font-size:.83rem; font-weight:500; transition:background .1s; text-align:left; }
    .gt-item:hover { background:#f1f5f9; }
    .gt-item.active { background:#eef2ff; color:#4f46e5; font-weight:700; }
    .gt-wrap { position:relative; display:inline-block; }
  `],
  template: `
    <div class="gt-wrap" (document:click)="onDocClick($event)" #wrap>
      <button class="gt-btn" (click)="toggle($event)" [attr.title]="'Translate / भाषा बदलें'">
        <span class="material-symbols-rounded" style="font-size:16px;">translate</span>
        <span>{{ currentLabel() }}</span>
        <span class="material-symbols-rounded" style="font-size:14px;">expand_more</span>
      </button>

      @if (open()) {
        <div class="gt-dropdown" (click)="$event.stopPropagation()">
          @for (lang of i18n.langs; track lang.code) {
            <button class="gt-item" [class.active]="i18n.currentLang() === lang.code"
              (click)="select(lang.code)">
              <span>{{ lang.nativeLabel }}</span>
              <span style="font-size:.7rem;color:#94a3b8;">{{ lang.label }}</span>
              @if (i18n.currentLang() === lang.code) {
                <span class="material-symbols-rounded" style="font-size:14px;color:#4f46e5;margin-left:auto;">check</span>
              }
            </button>
          }
        </div>
      }
    </div>
  `
})
export class LangSwitcherComponent {
  readonly i18n = inject(I18nService);
  readonly open = signal(false);

  currentLabel(): string {
    const lang = this.i18n.langs.find(l => l.code === this.i18n.currentLang());
    return lang ? lang.nativeLabel : 'Language';
  }

  toggle(e: Event): void {
    e.stopPropagation();
    this.open.update(v => !v);
  }

  select(code: string): void {
    this.i18n.setLang(code);
    this.open.set(false);
  }

  onDocClick(e: Event): void {
    this.open.set(false);
  }
}
