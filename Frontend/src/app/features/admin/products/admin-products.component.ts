import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe, CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MATERIAL_IMPORTS } from '../../../shared/material';
import { PlatformService } from '../../../core/services/platform.service';
import { Product, Category, ProductVariant } from '../../../core/models';
import { MediaUrlPipe } from '../../../core/pipes/media-url.pipe';

type AdminView = 'list' | 'form';

const BADGE_PRESETS = [
  { label: 'Green — Original',  value: '#16a34a' },
  { label: 'Blue — Premium',    value: '#2563eb' },
  { label: 'Amber — Good',      value: '#d97706' },
  { label: 'Red — Budget',      value: '#dc2626' },
  { label: 'Purple — Special',  value: '#7c3aed' },
  { label: 'Slate — Standard',  value: '#475569' },
  { label: 'Teal — Refurb',     value: '#0891b2' },
];

const VARIANT_LABELS = ['Original','Good','Budget','Cheap','Premium','Economy','Standard','Refurbished','Used','New'];

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, DecimalPipe, CurrencyPipe, FormsModule, ReactiveFormsModule, MediaUrlPipe, ...MATERIAL_IMPORTS],
  styles: [`
    :host { display:block; }

    /* ── Design tokens ─────────────────────────────────── */
    :host {
      --brand: #6366f1;
      --brand-light: #eef2ff;
      --brand-mid: rgba(99,102,241,.12);
      --ink: #0f172a;
      --ink-2: #334155;
      --ink-3: #64748b;
      --ink-4: #94a3b8;
      --line: #e8edf4;
      --surface: #fff;
      --bg: #f4f6fb;
      --r: 16px;
      --r-sm: 10px;
      --r-lg: 20px;
    }

    /* ── Page header ──────────────────────────────────── */
    .pg-head {
      display: flex; align-items: flex-start;
      justify-content: space-between; gap: 16px;
      margin-bottom: 28px; flex-wrap: wrap;
    }
    .pg-title {
      margin: 0 0 4px; font-size: 1.45rem; font-weight: 900; color: var(--ink);
      display: flex; align-items: center; gap: 10px;
    }
    .pg-title-icon {
      width: 40px; height: 40px; border-radius: 12px;
      background: linear-gradient(135deg, var(--brand), #8b5cf6);
      display: grid; place-items: center; flex-shrink: 0;
    }
    .pg-sub { margin: 0; color: var(--ink-3); font-size: .83rem; }
    .pg-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

    /* ── Stat cards ───────────────────────────────────── */
    .stat-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: 26px; }
    @media(max-width:900px){ .stat-row{ grid-template-columns: repeat(2,1fr); } }
    .stat-card {
      background: var(--surface); border: 1.5px solid var(--line);
      border-radius: var(--r); padding: 18px 20px;
      position: relative; overflow: hidden; cursor: pointer;
      transition: box-shadow .2s, transform .2s;
    }
    .stat-card:hover { box-shadow: 0 4px 20px rgba(99,102,241,.1); transform: translateY(-1px); }
    .stat-card::after {
      content: ''; position: absolute; top: 0; left: 0; right: 0;
      height: 3px; border-radius: 3px 3px 0 0;
    }
    .stat-card.c-indigo::after { background: linear-gradient(90deg,#6366f1,#818cf8); }
    .stat-card.c-green::after  { background: linear-gradient(90deg,#16a34a,#22c55e); }
    .stat-card.c-amber::after  { background: linear-gradient(90deg,#d97706,#f59e0b); }
    .stat-card.c-red::after    { background: linear-gradient(90deg,#dc2626,#ef4444); }
    .stat-val { font-size: 1.85rem; font-weight: 900; color: var(--ink); line-height: 1; margin-bottom: 4px; }
    .stat-lbl { font-size: .68rem; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: var(--ink-4); }
    .stat-sub { font-size: .74rem; color: var(--ink-3); margin-top: 5px; }

    /* ── Toolbar ──────────────────────────────────────── */
    .toolbar {
      display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; align-items: center;
    }
    .search-wrap {
      flex: 1; min-width: 200px; position: relative;
    }
    .search-icon {
      position: absolute; left: 13px; top: 50%; transform: translateY(-50%);
      color: var(--ink-4); font-size: 1rem; pointer-events: none;
    }
    .search-input {
      width: 100%; border: 1.5px solid var(--line); border-radius: 12px;
      padding: 10px 14px 10px 40px; font-size: .85rem; color: var(--ink);
      background: var(--surface); outline: none; font-family: inherit;
      box-sizing: border-box; transition: all .18s;
    }
    .search-input:focus { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-mid); }
    .ng-select {
      border: 1.5px solid var(--line); border-radius: 12px;
      padding: 10px 14px; font-size: .83rem; color: var(--ink);
      background: var(--surface); outline: none; font-family: inherit;
      min-width: 150px; cursor: pointer; transition: border-color .18s;
    }
    .ng-select:focus { border-color: var(--brand); }

    /* ── Product grid ─────────────────────────────────── */
    .prod-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(230px,1fr)); gap: 16px; }
    .prod-card {
      background: var(--surface); border: 1.5px solid var(--line);
      border-radius: var(--r); overflow: hidden; transition: all .22s; cursor: pointer;
    }
    .prod-card:hover { border-color: #c7d2fe; box-shadow: 0 6px 24px rgba(99,102,241,.1); transform: translateY(-2px); }
    .prod-card.dimmed { opacity: .55; filter: grayscale(.3); }

    .prod-img-wrap {
      height: 155px; background: var(--bg);
      display: flex; align-items: center; justify-content: center;
      position: relative; overflow: hidden;
    }
    .prod-img-wrap img { width: 100%; height: 100%; object-fit: contain; transition: transform .3s; }
    .prod-card:hover .prod-img-wrap img { transform: scale(1.05); }
    .prod-badge {
      position: absolute; top: 8px; right: 8px;
      font-size: .6rem; font-weight: 800; padding: 3px 8px;
      border-radius: 20px; text-transform: uppercase; letter-spacing: .04em;
    }
    .prod-discount-badge {
      position: absolute; top: 8px; left: 8px;
      background: #16a34a; color: #fff;
      font-size: .6rem; font-weight: 800; padding: 3px 7px; border-radius: 20px;
    }
    .prod-body { padding: 14px 16px; }
    .prod-cat { font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: var(--ink-4); margin-bottom: 5px; }
    .prod-name { font-weight: 800; font-size: .88rem; color: var(--ink); margin: 0 0 6px; line-height: 1.35; }
    .variant-chips { display: flex; flex-wrap: wrap; gap: 3px; margin-bottom: 8px; }
    .v-chip {
      display: inline-block; padding: 2px 8px; border-radius: 20px;
      font-size: .62rem; font-weight: 800; color: #fff; letter-spacing: .02em;
    }
    .prod-price-row { display: flex; align-items: baseline; gap: 7px; margin-bottom: 8px; }
    .prod-price { font-size: 1.1rem; font-weight: 900; color: var(--ink); }
    .prod-compare { font-size: .75rem; color: var(--ink-4); text-decoration: line-through; }
    .prod-stock { font-size: .7rem; color: var(--ink-4); margin-bottom: 10px; }
    .prod-stock.low   { color: #d97706; font-weight: 700; }
    .prod-stock.out   { color: #dc2626; font-weight: 700; }
    .prod-actions {
      display: flex; gap: 5px; padding-top: 10px;
      border-top: 1px solid var(--line);
    }

    /* ── List table ───────────────────────────────────── */
    .list-table {
      background: var(--surface); border: 1.5px solid var(--line);
      border-radius: var(--r); overflow: hidden;
    }
    .tbl { width: 100%; border-collapse: collapse; font-size: .82rem; }
    .tbl th {
      padding: 11px 16px; text-align: left; font-size: .66rem; font-weight: 800;
      text-transform: uppercase; letter-spacing: .07em; color: var(--ink-4);
      background: var(--bg); border-bottom: 1.5px solid var(--line); white-space: nowrap;
    }
    .tbl td { padding: 11px 16px; border-bottom: 1px solid #f5f7fb; vertical-align: middle; }
    .tbl tr:last-child td { border: none; }
    .tbl tr:hover td { background: #fafbff; }
    .tbl-thumb {
      width: 46px; height: 46px; background: var(--bg);
      border-radius: 10px; overflow: hidden; border: 1.5px solid var(--line);
      display: grid; place-items: center; flex-shrink: 0;
    }
    .tbl-thumb img { width: 100%; height: 100%; object-fit: contain; }

    /* ── Form layout ──────────────────────────────────── */
    .form-layout {
      display: grid; grid-template-columns: 1fr 360px; gap: 22px; align-items: start;
    }
    @media(max-width:1100px) { .form-layout { grid-template-columns: 1fr; } }

    .form-col { display: flex; flex-direction: column; gap: 18px; }

    /* ── Cards / Panels ───────────────────────────────── */
    .panel {
      background: var(--surface); border: 1.5px solid var(--line);
      border-radius: var(--r-lg); overflow: hidden;
    }
    .panel-head {
      padding: 16px 22px;
      border-bottom: 1.5px solid var(--line);
      background: #fafbff;
      display: flex; align-items: center; justify-content: space-between;
    }
    .panel-head-left { display: flex; align-items: center; gap: 10px; }
    .panel-head-icon {
      width: 34px; height: 34px; border-radius: 10px;
      display: grid; place-items: center; flex-shrink: 0;
    }
    .panel-head-icon.indigo { background: #eef2ff; }
    .panel-head-icon.blue   { background: #eff6ff; }
    .panel-head-icon.amber  { background: #fffbeb; }
    .panel-head-icon.green  { background: #f0fdf4; }
    .panel-head-icon.teal   { background: #f0fdfa; }
    .panel-title { font-size: .9rem; font-weight: 800; color: var(--ink); margin: 0; }
    .panel-sub   { font-size: .73rem; color: var(--ink-3); margin: 1px 0 0; }
    .panel-body  { padding: 22px; }

    /* ── Field groups ─────────────────────────────────── */
    .field-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .field-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
    @media(max-width:680px){.field-grid-2,.field-grid-3{ grid-template-columns:1fr; }}

    .field { display: flex; flex-direction: column; gap: 6px; }
    .field-label {
      font-size: .77rem; font-weight: 800; color: var(--ink-2);
      display: flex; align-items: center; gap: 4px;
    }
    .field-label .req { color: #ef4444; font-size: .8rem; }

    /* Styled input wrapper */
    .input-wrap { position: relative; }
    .input-icon {
      position: absolute; left: 0; top: 0; bottom: 0; width: 44px;
      display: flex; align-items: center; justify-content: center;
      color: var(--ink-4); pointer-events: none; transition: color .15s; z-index: 1;
    }
    .input-icon .mi { font-size: 1.05rem; }
    .input-wrap:focus-within .input-icon { color: var(--brand); }

    .ng-field {
      width: 100%; border: 1.5px solid var(--line); border-radius: 12px;
      padding: 12px 14px; font-size: .88rem; color: var(--ink);
      background: #f8faff; outline: none; font-family: inherit;
      transition: all .18s; box-sizing: border-box;
    }
    .ng-field.with-icon { padding-left: 44px; }
    .ng-field::placeholder { color: #b8c2d0; }
    .ng-field:focus {
      border-color: var(--brand); background: #fff;
      box-shadow: 0 0 0 4px var(--brand-mid);
    }
    .ng-field.ng-invalid.ng-touched { border-color: #ef4444; background: #fff8f8; box-shadow: 0 0 0 3px rgba(239,68,68,.08); }
    .field-err { font-size: .74rem; color: #ef4444; font-weight: 600; display: flex; align-items: center; gap: 4px; }
    .field-hint { font-size: .72rem; color: var(--ink-4); }

    textarea.ng-field { resize: vertical; min-height: 80px; padding: 12px 14px; }
    select.ng-field { cursor: pointer; }

    /* ── Toggle ───────────────────────────────────────── */
    .toggle-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 16px; background: var(--bg); border-radius: 12px;
      border: 1.5px solid var(--line);
    }
    .toggle-label-wrap {}
    .toggle-title { font-size: .85rem; font-weight: 700; color: var(--ink); }
    .toggle-desc  { font-size: .73rem; color: var(--ink-3); margin-top: 1px; }
    .toggle-switch {
      width: 44px; height: 24px; border-radius: 12px;
      border: none; cursor: pointer; position: relative;
      transition: background .2s; flex-shrink: 0;
    }
    .toggle-switch.on  { background: var(--brand); }
    .toggle-switch.off { background: #d1d5db; }
    .toggle-knob {
      position: absolute; top: 2px; width: 20px; height: 20px;
      border-radius: 50%; background: #fff;
      box-shadow: 0 1px 3px rgba(0,0,0,.2);
      transition: left .2s;
    }
    .toggle-switch.on  .toggle-knob { left: 22px; }
    .toggle-switch.off .toggle-knob { left: 2px; }

    /* ── Image upload area ────────────────────────────── */
    .upload-zone {
      border: 2px dashed var(--line); border-radius: 14px;
      padding: 18px; transition: border-color .18s; background: var(--bg);
    }
    .upload-zone:hover { border-color: var(--brand); }
    .upload-btns { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .upload-btn {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 14px; border: 1.5px solid var(--line); border-radius: 10px;
      font-size: .78rem; font-weight: 700; color: var(--ink-2);
      background: var(--surface); cursor: pointer; transition: all .15s;
      position: relative; overflow: hidden;
    }
    .upload-btn:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
    .upload-btn input[type=file] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .upload-btn.primary { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
    .url-row { display: flex; gap: 8px; }
    .url-input {
      flex: 1; border: 1.5px solid var(--line); border-radius: 10px;
      padding: 9px 12px; font-size: .8rem; font-family: inherit;
      color: var(--ink); background: var(--surface); outline: none;
      transition: border-color .15s;
    }
    .url-input:focus { border-color: var(--brand); }

    .img-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .img-thumb {
      width: 76px; height: 76px; position: relative; border-radius: 10px;
      overflow: hidden; flex-shrink: 0;
      border: 2px solid var(--line); transition: border-color .15s;
    }
    .img-thumb:first-child { border-color: var(--brand); }
    .img-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .img-del {
      position: absolute; top: 2px; right: 2px;
      width: 20px; height: 20px; border-radius: 50%;
      background: rgba(220,38,38,.9); color: #fff; border: none;
      cursor: pointer; display: grid; place-items: center; font-size: .7rem; font-weight: 800;
    }
    .img-primary-badge {
      position: absolute; bottom: 2px; left: 2px;
      font-size: .48rem; background: var(--brand); color: #fff;
      padding: 1px 4px; border-radius: 3px; font-weight: 800; text-transform: uppercase;
    }
    .img-empty {
      padding: 12px; font-size: .78rem; color: var(--ink-4); text-align: center;
    }

    /* ── Variant card ─────────────────────────────────── */
    .var-card {
      border: 1.5px solid var(--line); border-radius: 14px;
      overflow: hidden; margin-bottom: 10px;
      transition: border-color .18s;
    }
    .var-card.expanded { border-color: var(--brand); }
    .var-card-head {
      display: flex; align-items: center; gap: 10px;
      padding: 13px 16px; cursor: pointer; background: var(--bg);
      transition: background .15s; user-select: none;
    }
    .var-card-head:hover { background: #f1f5f9; }
    .var-card.expanded .var-card-head { background: var(--brand-light); }
    .var-dot { width: 14px; height: 14px; border-radius: 4px; flex-shrink: 0; }
    .var-label { flex: 1; font-size: .88rem; font-weight: 800; color: var(--ink); }
    .var-price { font-size: .83rem; font-weight: 700; color: var(--ink-2); }
    .var-qty   { font-size: .75rem; color: var(--ink-3); }
    .var-inactive { font-size: .65rem; background: #fef2f2; color: #dc2626; padding: 2px 7px; border-radius: 4px; font-weight: 700; }
    .var-card-body { padding: 18px; background: var(--surface); border-top: 1px solid var(--line); }

    /* Quick preset pills */
    .preset-wrap { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
    .preset-pill {
      padding: 5px 13px; border: 1.5px solid var(--line); border-radius: 20px;
      font-size: .75rem; font-weight: 700; background: var(--surface); cursor: pointer;
      color: var(--ink-2); transition: all .15s;
    }
    .preset-pill:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
    .preset-pill:disabled { opacity: .4; cursor: not-allowed; }

    /* ── Right sidebar panels ─────────────────────────── */
    .sidebar-col { display: flex; flex-direction: column; gap: 14px; position: sticky; top: 80px; }

    /* Readiness check */
    .check-item {
      display: flex; align-items: center; gap: 8px;
      font-size: .8rem; padding: 5px 0;
    }
    .check-icon { font-size: 1.05rem; flex-shrink: 0; }
    .check-label.ok   { color: var(--ink-2); }
    .check-label.todo { color: var(--ink-4); }

    /* Price preview */
    .price-preview-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px; background: var(--bg); border-radius: 10px; margin-bottom: 6px;
    }

    /* ── Buttons ──────────────────────────────────────── */
    .btn { display: inline-flex; align-items: center; gap: 7px; border: none; cursor: pointer; font-family: inherit; border-radius: 10px; font-weight: 700; transition: all .18s; }
    .btn-primary {
      background: linear-gradient(135deg, var(--brand) 0%, #8b5cf6 100%);
      color: #fff; padding: 10px 20px; font-size: .85rem;
      box-shadow: 0 4px 14px rgba(99,102,241,.28);
    }
    .btn-primary:hover:not(:disabled) { box-shadow: 0 6px 20px rgba(99,102,241,.4); transform: translateY(-1px); }
    .btn-primary:disabled { opacity: .6; cursor: not-allowed; transform: none; }
    .btn-outline { background: #fff; color: var(--ink-2); padding: 9px 16px; font-size: .83rem; border: 1.5px solid var(--line); }
    .btn-outline:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
    .btn-ghost { background: transparent; color: var(--ink-3); padding: 9px 14px; font-size: .82rem; border: 1.5px solid transparent; }
    .btn-ghost:hover { background: var(--bg); color: var(--ink); }
    .btn-danger { background: #fff; color: #dc2626; border: 1.5px solid #fca5a5; padding: 8px 13px; font-size: .8rem; }
    .btn-danger:hover { background: #fff1f1; }
    .btn-sm { padding: 7px 13px; font-size: .79rem; }
    .btn-xs { padding: 5px 10px; font-size: .74rem; border-radius: 8px; }
    .btn-full { width: 100%; justify-content: center; }
    .btn-icon { padding: 8px; border-radius: 9px; }

    .spinner { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(255,255,255,.3); border-top-color: #fff; animation: spin .6s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ── Empty state ──────────────────────────────────── */
    .empty-state {
      text-align: center; padding: 64px 24px;
      background: var(--surface); border-radius: var(--r-lg);
      border: 2px dashed var(--line);
    }
    .empty-icon {
      width: 64px; height: 64px; border-radius: 20px;
      background: linear-gradient(135deg, #eef2ff, #e8f4ff);
      display: grid; place-items: center; margin: 0 auto 16px;
    }
    .empty-title { font-size: 1rem; font-weight: 800; color: var(--ink); margin: 0 0 6px; }
    .empty-desc  { font-size: .85rem; color: var(--ink-3); margin: 0 0 20px; }

    /* ── Skeleton ─────────────────────────────────────── */
    .skel {
      background: linear-gradient(90deg,#f1f5f9 25%,#e8edf4 50%,#f1f5f9 75%);
      background-size: 200% 100%; animation: shimmer 1.4s infinite; border-radius: 8px;
    }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    /* ── Status badge ─────────────────────────────────── */
    .status-badge {
      display: inline-block; padding: 3px 9px; border-radius: 20px;
      font-size: .68rem; font-weight: 800; text-transform: uppercase; letter-spacing: .04em;
    }
    .status-badge.active   { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
    .status-badge.inactive { background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; }
    .status-badge.low      { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
    .status-badge.out      { background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; }

    /* ── Modal ────────────────────────────────────────── */
    .modal-overlay {
      position: fixed; inset: 0; background: rgba(15,23,42,.5); z-index: 1000;
      display: flex; align-items: center; justify-content: center;
      padding: 16px; backdrop-filter: blur(4px); animation: fadein .15s ease;
    }
    @keyframes fadein { from{opacity:0} to{opacity:1} }
    .modal-box {
      background: var(--surface); border-radius: 20px;
      width: 100%; max-width: 480px; max-height: 88vh;
      overflow-y: auto; box-shadow: 0 24px 64px rgba(0,0,0,.2);
      animation: slideup .2s ease;
    }
    @keyframes slideup { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
    .modal-head {
      padding: 18px 22px; border-bottom: 1.5px solid var(--line);
      display: flex; align-items: center; justify-content: space-between;
      position: sticky; top: 0; background: var(--surface); z-index: 1;
      border-radius: 20px 20px 0 0;
    }
    .modal-title { font-size: .95rem; font-weight: 800; color: var(--ink); margin: 0; }
    .modal-body  { padding: 22px; }

    /* ── Info box ─────────────────────────────────────── */
    .info-box {
      background: #eff6ff; border: 1.5px solid #bfdbfe;
      border-radius: 12px; padding: 12px 15px;
      font-size: .8rem; color: #1d4ed8; line-height: 1.6;
      display: flex; align-items: flex-start; gap: 9px; margin-bottom: 16px;
    }

    /* ── View mode toggle ─────────────────────────────── */
    .view-toggle {
      display: flex; border: 1.5px solid var(--line);
      border-radius: 10px; overflow: hidden; background: var(--bg);
    }
    .view-toggle-btn {
      padding: 8px 12px; border: none; background: transparent;
      cursor: pointer; color: var(--ink-4); transition: all .15s; display: flex;
    }
    .view-toggle-btn.active { background: var(--surface); color: var(--brand); box-shadow: inset 0 0 0 1px rgba(99,102,241,.2); }

    /* Section divider */
    .section-divider { height: 1px; background: var(--line); margin: 18px 0; }

    /* Util */
    .flex { display: flex; }
    .items-center { align-items: center; }
    .gap-2 { gap: 8px; }
    .gap-3 { gap: 12px; }
    .flex-wrap { flex-wrap: wrap; }
    .justify-between { justify-content: space-between; }
    .w-full { width: 100%; }
    .mi { font-family: 'Material Symbols Rounded', sans-serif; font-size: 1.1rem; line-height: 1; font-weight: 300; }
  `],
  template: `
<!-- ═══════════════ LIST VIEW ═══════════════ -->
@if (view() === 'list') {
  <div>
    <!-- Page header -->
    <div class="pg-head">
      <div>
        <h1 class="pg-title">
          <div class="pg-title-icon">
            <span class="material-symbols-rounded" style="color:#fff;font-size:1.1rem;">inventory_2</span>
          </div>
          Parts & Products
        </h1>
        <p class="pg-sub">Manage spare parts catalog with multi-tier quality variants and pricing</p>
      </div>
      <div class="pg-actions">
        <button class="btn btn-ghost btn-sm" (click)="loadAll()">
          <span class="material-symbols-rounded" style="font-size:.95rem;">refresh</span> Refresh
        </button>
        <button class="btn btn-outline btn-sm" (click)="manageCategories()">
          <span class="material-symbols-rounded" style="font-size:.95rem;">category</span> Categories
        </button>
        <button class="btn btn-primary" (click)="startCreate()">
          <span class="material-symbols-rounded" style="font-size:.95rem;">add</span> Add Product
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="stat-row">
      <div class="stat-card c-indigo">
        <div class="stat-val">{{ stats().total }}</div>
        <div class="stat-lbl">Total Products</div>
        <div class="stat-sub">{{ stats().active }} active listings</div>
      </div>
      <div class="stat-card c-green">
        <div class="stat-val">{{ stats().withVariants }}</div>
        <div class="stat-lbl">With Variants</div>
        <div class="stat-sub">{{ stats().totalVariants }} variant options</div>
      </div>
      <div class="stat-card c-amber">
        <div class="stat-val">{{ stats().lowStock }}</div>
        <div class="stat-lbl">Low Stock</div>
        <div class="stat-sub">5 or fewer units</div>
      </div>
      <div class="stat-card c-red">
        <div class="stat-val">{{ stats().outOfStock }}</div>
        <div class="stat-lbl">Out of Stock</div>
        <div class="stat-sub">Needs restocking</div>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="toolbar">
      <div class="search-wrap">
        <span class="material-symbols-rounded search-icon">search</span>
        <input class="search-input" placeholder="Search products, SKU, brand…"
          [(ngModel)]="searchQ" (input)="applyFilter()">
      </div>
      <select class="ng-select" [(ngModel)]="filterCat" (change)="applyFilter()">
        <option value="">All Categories</option>
        @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
      </select>
      <select class="ng-select" [(ngModel)]="filterStock" (change)="applyFilter()">
        <option value="">All Stock</option>
        <option value="in">In Stock</option>
        <option value="low">Low Stock</option>
        <option value="out">Out of Stock</option>
      </select>
      <div class="view-toggle">
        <button class="view-toggle-btn" [class.active]="viewMode==='grid'" (click)="viewMode='grid'">
          <span class="material-symbols-rounded" style="font-size:1rem;">grid_view</span>
        </button>
        <button class="view-toggle-btn" [class.active]="viewMode==='list'" (click)="viewMode='list'">
          <span class="material-symbols-rounded" style="font-size:1rem;">view_list</span>
        </button>
      </div>
    </div>

    <!-- Skeleton -->
    @if (loading()) {
      <div class="prod-grid">
        @for (i of [1,2,3,4,5,6]; track i) {
          <div style="background:#fff;border-radius:16px;overflow:hidden;border:1.5px solid #e8edf4;">
            <div class="skel" style="height:155px;border-radius:0;"></div>
            <div style="padding:14px 16px;">
              <div class="skel" style="height:12px;width:40%;margin-bottom:8px;"></div>
              <div class="skel" style="height:14px;margin-bottom:10px;"></div>
              <div class="skel" style="height:10px;width:55%;"></div>
            </div>
          </div>
        }
      </div>

    <!-- Empty -->
    } @else if (filtered().length === 0) {
      <div class="empty-state">
        <div class="empty-icon">
          <span class="material-symbols-rounded" style="font-size:1.8rem;color:#6366f1;">inventory_2</span>
        </div>
        <h3 class="empty-title">No products found</h3>
        <p class="empty-desc">Add your first spare part to start selling</p>
        <button class="btn btn-primary" (click)="startCreate()">
          <span class="material-symbols-rounded">add</span> Add Product
        </button>
      </div>

    <!-- Grid view -->
    } @else if (viewMode === 'grid') {
      <div class="prod-grid">
        @for (p of filtered(); track p.id) {
          <div class="prod-card" [class.dimmed]="!p.active">
            <div class="prod-img-wrap">
              @if (firstImage(p)) {
                <img [src]="firstImage(p)! | mediaUrl" [alt]="p.name" loading="lazy">
              } @else {
                <span class="material-symbols-rounded" style="font-size:2.5rem;color:#d1d5db;">inventory_2</span>
              }
              @if (!p.active) {
                <span class="prod-badge" style="background:#fef2f2;color:#dc2626;">Inactive</span>
              } @else if (p.stockQuantity === 0) {
                <span class="prod-badge" style="background:#fef2f2;color:#dc2626;">Out of Stock</span>
              } @else if (p.stockQuantity <= 5) {
                <span class="prod-badge" style="background:#fffbeb;color:#d97706;">Low Stock</span>
              }
              @if (p.comparePrice && p.comparePrice > p.price) {
                <span class="prod-discount-badge">{{ discountPct(p) }}% OFF</span>
              }
            </div>
            <div class="prod-body">
              <div class="prod-cat">{{ p.category.name }}@if (p.brand) { · {{ p.brand }} }</div>
              <div class="prod-name">{{ p.name }}</div>
              @if (p.variants && p.variants.length > 0) {
                <div class="variant-chips">
                  @for (v of activeVariants(p); track v.id) {
                    <span class="v-chip" [style.background]="v.badgeColor || '#475569'">{{ v.label }}</span>
                  }
                </div>
              }
              <div class="prod-price-row">
                <span class="prod-price">₹{{ effectivePrice(p) | number:'1.0-0' }}</span>
                @if (p.comparePrice && p.comparePrice > p.price) {
                  <span class="prod-compare">₹{{ p.comparePrice | number:'1.0-0' }}</span>
                }
              </div>
              <div class="prod-stock"
                [class.low]="p.stockQuantity > 0 && p.stockQuantity <= 5"
                [class.out]="p.stockQuantity === 0">
                @if (p.stockQuantity === 0) { Out of stock }
                @else if (p.stockQuantity <= 5) { Only {{ p.stockQuantity }} left! }
                @else { {{ p.stockQuantity }} in stock }
                @if (p.sku) { · {{ p.sku }} }
              </div>
              <div class="prod-actions">
                <button class="btn btn-primary btn-xs" style="flex:1;justify-content:center;" (click)="startEdit(p)">
                  <span class="material-symbols-rounded" style="font-size:.85rem;">edit</span> Edit
                </button>
                <button class="btn btn-outline btn-xs btn-icon" (click)="quickToggle(p)" [title]="p.active ? 'Deactivate' : 'Activate'">
                  <span class="material-symbols-rounded" style="font-size:.85rem;">{{ p.active ? 'visibility_off' : 'visibility' }}</span>
                </button>
                <button class="btn btn-danger btn-xs btn-icon" (click)="confirmDelete(p)">
                  <span class="material-symbols-rounded" style="font-size:.85rem;">delete</span>
                </button>
              </div>
            </div>
          </div>
        }
      </div>

    <!-- List view -->
    } @else {
      <div class="list-table">
        <table class="tbl">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Variants</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (p of filtered(); track p.id) {
              <tr [style.opacity]="p.active ? '1' : '.55'">
                <td>
                  <div class="flex items-center gap-2">
                    <div class="tbl-thumb">
                      @if (firstImage(p)) { <img [src]="firstImage(p)! | mediaUrl" style="width:100%;height:100%;object-fit:contain;"> }
                      @else { <span class="material-symbols-rounded" style="font-size:1.2rem;color:#d1d5db;">inventory_2</span> }
                    </div>
                    <div>
                      <div style="font-weight:700;color:#1e293b;font-size:.85rem;">{{ p.name }}</div>
                      @if (p.sku) { <div style="font-size:.7rem;color:#94a3b8;">{{ p.sku }}</div> }
                    </div>
                  </div>
                </td>
                <td style="color:#64748b;font-size:.82rem;">{{ p.category.name }}</td>
                <td style="font-weight:800;">₹{{ effectivePrice(p) | number:'1.0-0' }}</td>
                <td>
                  <div class="flex flex-wrap gap-2">
                    @for (v of activeVariants(p); track v.id) {
                      <span class="v-chip" [style.background]="v.badgeColor || '#475569'">{{ v.label }}</span>
                    }
                    @if (!p.variants || p.variants.length === 0) { <span style="color:#94a3b8;font-size:.78rem;">—</span> }
                  </div>
                </td>
                <td>
                  <span class="status-badge" [class]="p.stockQuantity === 0 ? 'out' : p.stockQuantity <= 5 ? 'low' : 'active'">
                    {{ p.stockQuantity === 0 ? 'Out' : p.stockQuantity + ' units' }}
                  </span>
                </td>
                <td><span class="status-badge" [class]="p.active ? 'active' : 'inactive'">{{ p.active ? 'Active' : 'Inactive' }}</span></td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-primary btn-xs" (click)="startEdit(p)">
                      <span class="material-symbols-rounded" style="font-size:.8rem;">edit</span> Edit
                    </button>
                    <button class="btn btn-ghost btn-xs btn-icon" (click)="quickToggle(p)">
                      <span class="material-symbols-rounded" style="font-size:.85rem;">{{ p.active ? 'visibility_off' : 'visibility' }}</span>
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  </div>
}

<!-- ═══════════════ CREATE / EDIT FORM ═══════════════ -->
@if (view() === 'form') {
  <div>
    <!-- Page header with breadcrumb -->
    <div class="pg-head">
      <div>
        <button class="btn btn-ghost btn-sm" style="margin-bottom:10px;" (click)="view.set('list')">
          <span class="material-symbols-rounded" style="font-size:.9rem;">arrow_back</span> Back to Products
        </button>
        <h1 class="pg-title" style="font-size:1.25rem;">
          <div class="pg-title-icon" style="width:34px;height:34px;">
            <span class="material-symbols-rounded" style="color:#fff;font-size:.95rem;">{{ editingProduct() ? 'edit' : 'add' }}</span>
          </div>
          {{ editingProduct() ? 'Edit: ' + editingProduct()!.name : 'Add New Product' }}
        </h1>
        <p class="pg-sub">{{ editingProduct() ? 'Update product info, variants, images and pricing' : 'Fill in the details below to list a new spare part' }}</p>
      </div>
      <div class="pg-actions">
        <button class="btn btn-ghost" (click)="view.set('list')">Cancel</button>
        <button class="btn btn-primary" (click)="submitProduct()" [disabled]="saving() || productForm.invalid">
          @if (saving()) { <div class="spinner"></div> Saving… }
          @else { <span class="material-symbols-rounded" style="font-size:.95rem;">save</span> {{ editingProduct() ? 'Save Changes' : 'Create Product' }} }
        </button>
      </div>
    </div>

    <div class="form-layout">

      <!-- ── LEFT: Details ── -->
      <div class="form-col">

        <!-- Basic info panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-head-left">
              <div class="panel-head-icon indigo">
                <span class="material-symbols-rounded" style="color:#6366f1;font-size:1.1rem;">info</span>
              </div>
              <div>
                <div class="panel-title">Basic Information</div>
                <div class="panel-sub">Product name, description and classification</div>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div class="field-grid-2" style="margin-bottom:14px;">
              <div class="field">
                <label class="field-label">Product Name <span class="req">*</span></label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">label</span></div>
                  <input class="ng-field with-icon" [formControl]="productForm.controls.name"
                    placeholder="e.g. Samsung A52 LCD Screen" (blur)="autoSlug()">
                </div>
              </div>
              <div class="field">
                <label class="field-label">URL Slug <span class="req">*</span></label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">link</span></div>
                  <input class="ng-field with-icon" [formControl]="productForm.controls.slug"
                    placeholder="samsung-a52-lcd">
                </div>
                <span class="field-hint">Auto-generated from name</span>
              </div>
            </div>

            <div class="field" style="margin-bottom:14px;">
              <label class="field-label">Description <span class="req">*</span></label>
              <textarea class="ng-field" [formControl]="productForm.controls.description" rows="3"
                placeholder="Describe compatibility, condition, specs, warranty info…"></textarea>
            </div>

            <div class="field-grid-2" style="margin-bottom:14px;">
              <div class="field">
                <label class="field-label">Category <span class="req">*</span></label>
                <select class="ng-field" [formControl]="productForm.controls.categoryId">
                  <option value="">Select category…</option>
                  @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
                </select>
              </div>
              <div class="field">
                <label class="field-label">Brand</label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">store</span></div>
                  <input class="ng-field with-icon" [formControl]="productForm.controls.brand"
                    placeholder="Samsung, Apple, Xiaomi…">
                </div>
              </div>
            </div>

            <div class="field-grid-3" style="margin-bottom:14px;">
              <div class="field">
                <label class="field-label">Base Price (₹) <span class="req">*</span></label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">currency_rupee</span></div>
                  <input class="ng-field with-icon" type="number" [formControl]="productForm.controls.price" min="0">
                </div>
                <span class="field-hint">Default price if no variant</span>
              </div>
              <div class="field">
                <label class="field-label">MRP / Compare Price</label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">sell</span></div>
                  <input class="ng-field with-icon" type="number" [formControl]="productForm.controls.comparePrice" min="0">
                </div>
              </div>
              <div class="field">
                <label class="field-label">Stock Quantity</label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">inventory</span></div>
                  <input class="ng-field with-icon" type="number" [formControl]="productForm.controls.stockQuantity" min="0">
                </div>
              </div>
            </div>

            <div class="field-grid-2" style="margin-bottom:16px;">
              <div class="field">
                <label class="field-label">SKU / Part Number</label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">qr_code</span></div>
                  <input class="ng-field with-icon" [formControl]="productForm.controls.sku" placeholder="PART-001">
                </div>
              </div>
              <div class="field">
                <label class="field-label">Warranty</label>
                <div class="input-wrap">
                  <div class="input-icon"><span class="mi">verified</span></div>
                  <input class="ng-field with-icon" [formControl]="productForm.controls.warrantyLabel" placeholder="3 Months / No Warranty">
                </div>
              </div>
            </div>

            <!-- Active toggle -->
            <div class="toggle-row">
              <div class="toggle-label-wrap">
                <div class="toggle-title">Visible to customers</div>
                <div class="toggle-desc">Inactive products are hidden from the storefront</div>
              </div>
              <button type="button" class="toggle-switch" [class.on]="productForm.controls.active.value" [class.off]="!productForm.controls.active.value"
                (click)="productForm.controls.active.setValue(!productForm.controls.active.value)">
                <div class="toggle-knob"></div>
              </button>
            </div>
          </div>
        </div>

        <!-- Images panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-head-left">
              <div class="panel-head-icon teal">
                <span class="material-symbols-rounded" style="color:#0891b2;font-size:1.1rem;">photo_library</span>
              </div>
              <div>
                <div class="panel-title">Product Images</div>
                <div class="panel-sub">First image is the primary display. Customers can swipe through all.</div>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div class="upload-zone">
              <div class="upload-btns">
                <label class="upload-btn primary">
                  <span class="material-symbols-rounded" style="font-size:1rem;">upload</span> Upload Images
                  <input type="file" accept="image/*" multiple (change)="uploadBaseImage($event)">
                </label>
                <label class="upload-btn">
                  <span class="material-symbols-rounded" style="font-size:1rem;">photo_camera</span> Camera
                  <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" (change)="uploadBaseImage($event)">
                </label>
              </div>
              <div class="url-row">
                <input class="url-input" placeholder="Paste image URL and press Enter"
                  [(ngModel)]="imageUrlInput" (keydown.enter)="addImageUrl()">
                <button class="btn btn-outline btn-sm" (click)="addImageUrl()" [disabled]="!imageUrlInput">Add URL</button>
              </div>
              <div class="img-grid">
                @for (img of baseImages; track $index; let i = $index) {
                  <div class="img-thumb">
                    <img [src]="img | mediaUrl" [alt]="'Image ' + (i+1)" onerror="this.src='data:image/svg+xml,<svg/>'">
                    @if (i === 0) { <span class="img-primary-badge">Primary</span> }
                    <button class="img-del" (click)="removeBaseImage(i)" type="button">×</button>
                  </div>
                }
                @if (baseImages.length === 0) {
                  <div class="img-empty">No images yet — upload files or paste URLs above</div>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Variants panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-head-left">
              <div class="panel-head-icon amber">
                <span class="material-symbols-rounded" style="color:#d97706;font-size:1.1rem;">tune</span>
              </div>
              <div>
                <div class="panel-title">Quality Variants <span style="font-size:.72rem;background:#fef9c3;color:#92400e;padding:2px 6px;border-radius:5px;margin-left:6px;">Optional</span></div>
                <div class="panel-sub">Offer same product in Original / Good / Budget tiers</div>
              </div>
            </div>
            <button class="btn btn-outline btn-sm" (click)="addNewVariantForm()">
              <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> Add Variant
            </button>
          </div>
          <div class="panel-body">
            <div class="info-box">
              <span class="material-symbols-rounded" style="font-size:1rem;flex-shrink:0;color:#2563eb;">info</span>
              <span>Variants let customers choose quality tiers — each with its <strong>own price, stock, and images</strong>. The first active variant becomes the default.</span>
            </div>

            <!-- Quick presets -->
            <div style="margin-bottom:16px;">
              <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin-bottom:8px;">Quick Add</div>
              <div class="preset-wrap">
                @for (preset of VARIANT_LABELS; track preset) {
                  <button type="button" class="preset-pill"
                    (click)="addVariantFromPreset(preset)"
                    [disabled]="isVariantLabelUsed(preset)">{{ preset }}</button>
                }
              </div>
            </div>

            <!-- Variant forms -->
            @for (vf of variantForms; track $index; let vi = $index) {
              <div class="var-card" [class.expanded]="vf._expanded">
                <div class="var-card-head" (click)="vf._expanded = !vf._expanded">
                  <div class="var-dot" [style.background]="vf.badgeColor || '#475569'"></div>
                  <div class="var-label">{{ vf.label || 'Variant ' + (vi + 1) }}</div>
                  @if (vf.price) { <div class="var-price">₹{{ vf.price | number:'1.0-0' }}</div> }
                  <div class="var-qty">Qty: {{ vf.stockQuantity }}</div>
                  @if (!vf.active) { <span class="var-inactive">Inactive</span> }
                  <div class="flex gap-2" style="margin-left:auto;">
                    <button type="button" class="btn btn-ghost btn-xs btn-icon" (click)="$event.stopPropagation();moveVariant(vi,-1)" [disabled]="vi===0">
                      <span class="material-symbols-rounded" style="font-size:.85rem;">arrow_upward</span>
                    </button>
                    <button type="button" class="btn btn-ghost btn-xs btn-icon" (click)="$event.stopPropagation();moveVariant(vi,1)" [disabled]="vi===variantForms.length-1">
                      <span class="material-symbols-rounded" style="font-size:.85rem;">arrow_downward</span>
                    </button>
                    <button type="button" class="btn btn-danger btn-xs btn-icon" (click)="$event.stopPropagation();removeVariantForm(vi)">
                      <span class="material-symbols-rounded" style="font-size:.85rem;">delete</span>
                    </button>
                    <span class="material-symbols-rounded" style="font-size:1rem;color:#94a3b8;transition:transform .2s;"
                      [style.transform]="vf._expanded ? 'rotate(180deg)' : ''">expand_more</span>
                  </div>
                </div>

                @if (vf._expanded) {
                  <div class="var-card-body">
                    <div class="field-grid-2" style="margin-bottom:12px;">
                      <div class="field">
                        <label class="field-label">Variant Label <span class="req">*</span></label>
                        <input class="ng-field" [(ngModel)]="vf.label" placeholder="Original, Good, Budget…">
                      </div>
                      <div class="field">
                        <label class="field-label">Badge Color</label>
                        <select class="ng-field" [(ngModel)]="vf.badgeColor">
                          @for (b of BADGE_PRESETS; track b.value) {
                            <option [value]="b.value">{{ b.label }}</option>
                          }
                        </select>
                      </div>
                    </div>

                    <div class="field-grid-3" style="margin-bottom:12px;">
                      <div class="field">
                        <label class="field-label">Selling Price (₹) <span class="req">*</span></label>
                        <div class="input-wrap">
                          <div class="input-icon"><span class="mi">currency_rupee</span></div>
                          <input class="ng-field with-icon" type="number" [(ngModel)]="vf.price" min="0">
                        </div>
                      </div>
                      <div class="field">
                        <label class="field-label">MRP / Compare</label>
                        <div class="input-wrap">
                          <div class="input-icon"><span class="mi">sell</span></div>
                          <input class="ng-field with-icon" type="number" [(ngModel)]="vf.comparePrice" min="0">
                        </div>
                      </div>
                      <div class="field">
                        <label class="field-label">Stock Qty</label>
                        <div class="input-wrap">
                          <div class="input-icon"><span class="mi">inventory</span></div>
                          <input class="ng-field with-icon" type="number" [(ngModel)]="vf.stockQuantity" min="0">
                        </div>
                      </div>
                    </div>

                    <!-- Variant images -->
                    <div class="field" style="margin-bottom:12px;">
                      <label class="field-label">Variant Images</label>
                      <div class="upload-zone">
                        <div class="upload-btns">
                          <label class="upload-btn">
                            <span class="material-symbols-rounded" style="font-size:.9rem;">upload</span> Upload
                            <input type="file" accept="image/*" multiple (change)="uploadVariantImage($event, vi)">
                          </label>
                          <label class="upload-btn">
                            <span class="material-symbols-rounded" style="font-size:.9rem;">photo_camera</span> Camera
                            <input type="file" accept="image/*" [attr.capture]="isMobile ? 'environment' : null" (change)="uploadVariantImage($event, vi)">
                          </label>
                          <input class="url-input" style="flex:1;min-width:100px;" placeholder="Paste URL"
                            [(ngModel)]="vf._urlInput" (keydown.enter)="addVariantImageUrl(vi)">
                          <button class="btn btn-outline btn-xs" (click)="addVariantImageUrl(vi)" [disabled]="!vf._urlInput">Add</button>
                        </div>
                        <div class="img-grid">
                          @for (img of vf.images; track $index; let ii = $index) {
                            <div class="img-thumb">
                              <img [src]="img | mediaUrl" [alt]="'V' + vi + ' img ' + ii" onerror="this.src='data:image/svg+xml,<svg/>'">
                              @if (ii === 0) { <span class="img-primary-badge">Primary</span> }
                              <button class="img-del" (click)="removeVariantImage(vi, ii)" type="button">×</button>
                            </div>
                          }
                          @if (vf.images.length === 0) {
                            <div class="img-empty" style="font-size:.73rem;">No images — falls back to base product images</div>
                          }
                        </div>
                      </div>
                    </div>

                    <!-- Active toggle -->
                    <div class="toggle-row" style="padding:10px 14px;">
                      <div><div class="toggle-title" style="font-size:.82rem;">Active (visible to customers)</div></div>
                      <button type="button" class="toggle-switch" [class.on]="vf.active" [class.off]="!vf.active"
                        (click)="vf.active = !vf.active">
                        <div class="toggle-knob"></div>
                      </button>
                    </div>
                  </div>
                }
              </div>
            }

            @if (variantForms.length === 0) {
              <div style="text-align:center;padding:24px;background:#f8faff;border-radius:12px;color:#94a3b8;font-size:.82rem;border:1.5px dashed #e2e8f0;">
                No variants yet — customers will see the base price only
              </div>
            }
          </div>
        </div>

      </div><!-- /form-col -->

      <!-- ── RIGHT: Sidebar ── -->
      <div class="sidebar-col">

        <!-- Save panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-head-left">
              <div class="panel-head-icon green">
                <span class="material-symbols-rounded" style="color:#16a34a;font-size:1.1rem;">cloud_upload</span>
              </div>
              <div><div class="panel-title">Save Product</div></div>
            </div>
          </div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
            <button class="btn btn-primary btn-full" (click)="submitProduct()" [disabled]="saving() || productForm.invalid">
              @if (saving()) { <div class="spinner"></div> Saving… }
              @else { <span class="material-symbols-rounded" style="font-size:.95rem;">save</span> {{ editingProduct() ? 'Save Changes' : 'Create Product' }} }
            </button>
            <button class="btn btn-ghost btn-full" (click)="view.set('list')">Cancel</button>
          </div>
        </div>

        <!-- Readiness checklist -->
        <div class="panel">
          <div class="panel-head">
            <div class="panel-head-left">
              <div class="panel-head-icon blue">
                <span class="material-symbols-rounded" style="color:#2563eb;font-size:1.1rem;">checklist</span>
              </div>
              <div><div class="panel-title">Readiness</div></div>
            </div>
            <span style="font-size:.75rem;color:#94a3b8;font-weight:700;">
              {{ readinessDone() }}/{{ readiness().length }}
            </span>
          </div>
          <div class="panel-body">
            @for (ch of readiness(); track ch.label) {
              <div class="check-item">
                <span class="material-symbols-rounded check-icon" [style.color]="ch.ok ? '#16a34a' : '#d1d5db'">
                  {{ ch.ok ? 'check_circle' : 'radio_button_unchecked' }}
                </span>
                <span class="check-label" [class.ok]="ch.ok" [class.todo]="!ch.ok">{{ ch.label }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Price preview -->
        @if (variantForms.length > 0) {
          <div class="panel">
            <div class="panel-head">
              <div class="panel-head-left">
                <div class="panel-head-icon amber">
                  <span class="material-symbols-rounded" style="color:#d97706;font-size:1.1rem;">sell</span>
                </div>
                <div><div class="panel-title">Price Preview</div></div>
              </div>
            </div>
            <div class="panel-body">
              <div style="font-size:.72rem;color:#94a3b8;margin-bottom:10px;">How customers see variant pricing</div>
              @for (vf of variantForms; track $index) {
                @if (vf.active && vf.label) {
                  <div class="price-preview-row">
                    <span class="v-chip" [style.background]="vf.badgeColor || '#475569'" style="font-size:.7rem;">{{ vf.label }}</span>
                    <div style="text-align:right;">
                      <span style="font-weight:800;color:#0f172a;">₹{{ vf.price | number:'1.0-0' }}</span>
                      @if (vf.comparePrice && vf.comparePrice > vf.price) {
                        <span style="font-size:.7rem;color:#94a3b8;text-decoration:line-through;margin-left:5px;">₹{{ vf.comparePrice | number:'1.0-0' }}</span>
                        <span style="font-size:.65rem;background:#dcfce7;color:#16a34a;padding:1px 5px;border-radius:3px;margin-left:3px;font-weight:700;">
                          {{ (((vf.comparePrice - vf.price)/vf.comparePrice)*100).toFixed(0) }}% OFF
                        </span>
                      }
                    </div>
                  </div>
                }
              }
            </div>
          </div>
        }
      </div>
    </div>
  </div>
}

<!-- ── Categories Modal ── -->
@if (catModalOpen()) {
  <div class="modal-overlay" (click)="catModalOpen.set(false)">
    <div class="modal-box" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <h3 class="modal-title">Manage Categories</h3>
        <button class="btn btn-ghost btn-xs btn-icon" (click)="catModalOpen.set(false)">
          <span class="material-symbols-rounded" style="font-size:1.1rem;">close</span>
        </button>
      </div>
      <div class="modal-body">
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;">
          <div class="field">
            <label class="field-label">New Category Name <span class="req">*</span></label>
            <input class="ng-field" [formControl]="catNameCtrl" placeholder="e.g. LCD Screens">
          </div>
          <button class="btn btn-primary btn-sm" (click)="saveCategory()" [disabled]="!catNameCtrl.value?.trim() || catSaving()">
            @if (catSaving()) { <div class="spinner"></div> }
            <span class="material-symbols-rounded" style="font-size:.9rem;">add</span> Add Category
          </button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          @for (c of categories(); track c.id) {
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#f8faff;border-radius:10px;border:1.5px solid #e8edf4;">
              <span style="font-weight:700;font-size:.85rem;">{{ c.name }}</span>
              <span style="font-size:.7rem;color:#94a3b8;">/{{ c.slug }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  </div>
}

<!-- ── Delete confirm ── -->
@if (deleteTarget()) {
  <div class="modal-overlay" (click)="deleteTarget.set(null)">
    <div class="modal-box" style="max-width:380px;" (click)="$event.stopPropagation()">
      <div class="modal-body" style="text-align:center;padding:32px 28px;">
        <div style="width:56px;height:56px;border-radius:18px;background:#fef2f2;border:2px solid #fca5a5;display:grid;place-items:center;margin:0 auto 16px;">
          <span class="material-symbols-rounded" style="font-size:1.5rem;color:#dc2626;">warning</span>
        </div>
        <h3 style="margin:0 0 8px;font-size:.95rem;font-weight:900;">Deactivate "{{ deleteTarget()!.name }}"?</h3>
        <p style="font-size:.82rem;color:#64748b;margin:0 0 22px;line-height:1.6;">
          This product will be hidden from customers. You can reactivate it anytime from the product list.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn btn-ghost" (click)="deleteTarget.set(null)">Cancel</button>
          <button class="btn btn-danger" (click)="doDelete()" [disabled]="saving()">
            @if (saving()) { <div class="spinner" style="border-color:rgba(220,38,38,.3);border-top-color:#dc2626;"></div> }
            Deactivate
          </button>
        </div>
      </div>
    </div>
  </div>
}
  `
})
export class AdminProductsComponent implements OnInit {
  private svc   = inject(PlatformService);
  private fb    = inject(FormBuilder);
  private snack = inject(MatSnackBar);

  readonly BADGE_PRESETS  = BADGE_PRESETS;
  readonly VARIANT_LABELS = VARIANT_LABELS;

  readonly view          = signal<AdminView>('list');
  readonly isMobile = (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
  readonly products      = signal<Product[]>([]);
  readonly filtered      = signal<Product[]>([]);
  readonly categories    = signal<Category[]>([]);
  readonly loading       = signal(false);
  readonly saving        = signal(false);
  readonly catSaving     = signal(false);
  readonly catModalOpen  = signal(false);
  readonly editingProduct= signal<Product | null>(null);
  readonly deleteTarget  = signal<Product | null>(null);

  searchQ = ''; filterCat = ''; filterStock = '';
  viewMode: 'grid' | 'list' = 'grid';
  imageUrlInput = '';
  baseImages: string[] = [];

  variantForms: Array<{
    id?: string; label: string; badgeColor: string; price: number;
    comparePrice: number; stockQuantity: number; sortOrder: number;
    active: boolean; images: string[]; _expanded: boolean; _urlInput: string;
  }> = [];

  readonly catNameCtrl = new FormControl('');

  readonly productForm = this.fb.group({
    name:          ['', Validators.required],
    slug:          ['', Validators.required],
    description:   ['', Validators.required],
    categoryId:    ['', Validators.required],
    price:         [0,  [Validators.required, Validators.min(0)]],
    comparePrice:  [0],
    stockQuantity: [0,  Validators.min(0)],
    sku:           [''],
    brand:         [''],
    warrantyLabel: [''],
    active:        [true],
  });

  isVariantLabelUsed(label: string): boolean {
    return this.variantForms.some(v => v.label === label);
  }

  readonly stats = computed(() => {
    const list = this.products();
    const allVariants = list.flatMap(p => p.variants || []);
    return {
      total:        list.length,
      active:       list.filter(p => p.active).length,
      withVariants: list.filter(p => (p.variants || []).length > 0).length,
      totalVariants:allVariants.length,
      lowStock:     list.filter(p => p.stockQuantity > 0 && p.stockQuantity <= 5).length,
      outOfStock:   list.filter(p => p.stockQuantity === 0).length,
    };
  });

  readonly readiness = computed(() => {
    const f = this.productForm.getRawValue();
    return [
      { label: 'Product name set',    ok: !!f.name },
      { label: 'Slug defined',        ok: !!f.slug },
      { label: 'Description written', ok: !!f.description },
      { label: 'Category assigned',   ok: !!f.categoryId },
      { label: 'Price set (> ₹0)',    ok: (f.price ?? 0) > 0 },
      { label: 'Images added',        ok: this.baseImages.length > 0 },
      { label: 'Stock quantity set',  ok: (f.stockQuantity ?? 0) > 0 },
    ];
  });

  readonly readinessDone = computed(() => this.readiness().filter(r => r.ok).length);

  ngOnInit() { this.loadAll(); }

  loadAll() {
    this.loading.set(true);
    this.svc.categories().subscribe(cats => this.categories.set(cats));
    this.svc.adminProducts({ size: 200 }).subscribe({
      next: p => { this.products.set(p.content); this.filtered.set(p.content); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  applyFilter() {
    let list = [...this.products()];
    if (this.searchQ) {
      const q = this.searchQ.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q));
    }
    if (this.filterCat) list = list.filter(p => p.category.id === this.filterCat);
    if (this.filterStock === 'low') list = list.filter(p => p.stockQuantity > 0 && p.stockQuantity <= 5);
    if (this.filterStock === 'out') list = list.filter(p => p.stockQuantity === 0);
    if (this.filterStock === 'in')  list = list.filter(p => p.stockQuantity > 0);
    this.filtered.set(list);
  }

  startCreate() {
    this.editingProduct.set(null);
    this.productForm.reset({ name:'', slug:'', description:'', categoryId:'', price:0, comparePrice:0, stockQuantity:0, sku:'', brand:'', warrantyLabel:'', active:true });
    this.baseImages = [];
    this.variantForms = [];
    this.imageUrlInput = '';
    this.view.set('form');
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  startEdit(p: Product) {
    this.editingProduct.set(p);
    this.productForm.patchValue({
      name: p.name, slug: p.slug, description: p.description,
      categoryId: p.category.id, price: p.price, comparePrice: p.comparePrice || 0,
      stockQuantity: p.stockQuantity, sku: p.sku || '', brand: p.brand || '',
      warrantyLabel: p.warrantyLabel || '', active: p.active,
    });
    this.baseImages = [...(p.imageUrls || [])];
    this.variantForms = (p.variants || []).map(v => ({
      id: v.id, label: v.label, badgeColor: v.badgeColor || '#475569',
      price: v.price, comparePrice: v.comparePrice || 0,
      stockQuantity: v.stockQuantity, sortOrder: v.sortOrder,
      active: v.active, images: [...(v.images || [])],
      _expanded: false, _urlInput: '',
    }));
    this.imageUrlInput = '';
    this.view.set('form');
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  autoSlug() {
    if (!this.productForm.get('slug')?.value) {
      const slug = (this.productForm.get('name')?.value || '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      this.productForm.patchValue({ slug });
    }
  }

  submitProduct() {
    if (this.productForm.invalid) { this.snack.open('Fill required fields', 'Dismiss', { duration:3000 }); return; }
    const f = this.productForm.getRawValue();
    const variants = this.variantForms.map((vf, i) => ({
      label: vf.label, badgeColor: vf.badgeColor,
      price: vf.price, comparePrice: vf.comparePrice > 0 ? vf.comparePrice : null,
      stockQuantity: vf.stockQuantity, sortOrder: i + 1,
      active: vf.active, images: vf.images,
    }));
    const body: Record<string, unknown> = {
      name: f.name, slug: f.slug, description: f.description,
      categoryId: f.categoryId, price: f.price,
      comparePrice: (f.comparePrice ?? 0) > 0 ? f.comparePrice : null,
      stockQuantity: f.stockQuantity, sku: f.sku || null,
      brand: f.brand || null, warrantyLabel: f.warrantyLabel || null,
      active: f.active, imageUrls: this.baseImages, variants,
    };
    this.saving.set(true);
    const req = this.editingProduct()
      ? this.svc.updateProduct(this.editingProduct()!.id, body)
      : this.svc.createProduct(body);
    req.subscribe({
      next: saved => {
        this.products.update(list => this.editingProduct()
          ? list.map(x => x.id === saved.id ? saved : x)
          : [saved, ...list]);
        this.applyFilter();
        this.saving.set(false);
        this.snack.open(`"${saved.name}" ${this.editingProduct() ? 'updated' : 'created'}!`, 'OK', { duration: 3000 });
        this.view.set('list');
      },
      error: e => { this.saving.set(false); this.snack.open(e?.error?.message || 'Save failed', 'Dismiss', { duration: 4000 }); },
    });
  }

  quickToggle(p: Product) {
    const body = { ...p, categoryId: p.category.id, imageUrls: p.imageUrls, active: !p.active, comparePrice: p.comparePrice || null };
    this.svc.updateProduct(p.id, body as Record<string, unknown>).subscribe({
      next: updated => {
        this.products.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.applyFilter();
        this.snack.open(`"${p.name}" ${updated.active ? 'activated' : 'deactivated'}`, 'OK', { duration: 2000 });
      },
      error: () => this.snack.open('Error toggling', 'Dismiss', { duration: 3000 }),
    });
  }

  confirmDelete(p: Product) { this.deleteTarget.set(p); }
  doDelete() {
    const p = this.deleteTarget();
    if (!p) return;
    this.saving.set(true);
    this.svc.deleteProduct(p.id).subscribe({
      next: () => {
        this.products.update(list => list.map(x => x.id === p.id ? { ...x, active: false } : x));
        this.applyFilter();
        this.deleteTarget.set(null);
        this.saving.set(false);
        this.snack.open(`"${p.name}" deactivated`, 'OK', { duration: 2500 });
      },
      error: () => { this.saving.set(false); this.snack.open('Error', 'Dismiss', { duration: 3000 }); },
    });
  }

  addImageUrl() {
    const url = this.imageUrlInput.trim();
    if (url) { this.baseImages.push(url); this.imageUrlInput = ''; }
  }
  removeBaseImage(i: number) { this.baseImages.splice(i, 1); }
  uploadBaseImage(event: Event) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    Array.from(files).forEach(file => {
      this.svc.uploadFile('product', file).subscribe({
        next: r => { this.baseImages.push(r.url); this.snack.open('Image uploaded!', '', { duration: 1500 }); },
        error: () => this.snack.open('Upload failed', 'Dismiss', { duration: 3000 }),
      });
    });
    (event.target as HTMLInputElement).value = '';
  }

  addNewVariantForm() {
    this.variantForms.push({
      label: '', badgeColor: '#475569', price: this.productForm.get('price')?.value || 0,
      comparePrice: 0, stockQuantity: 0, sortOrder: this.variantForms.length + 1,
      active: true, images: [], _expanded: true, _urlInput: '',
    });
  }

  addVariantFromPreset(label: string) {
    const colors: Record<string, string> = {
      'Original': '#16a34a', 'Premium': '#2563eb', 'Good': '#d97706',
      'Budget': '#dc2626', 'Cheap': '#dc2626', 'Economy': '#7c3aed',
      'Standard': '#475569', 'Refurbished': '#0891b2', 'Used': '#64748b', 'New': '#16a34a',
    };
    this.variantForms.push({
      label, badgeColor: colors[label] || '#475569',
      price: this.productForm.get('price')?.value || 0,
      comparePrice: 0, stockQuantity: 0, sortOrder: this.variantForms.length + 1,
      active: true, images: [], _expanded: true, _urlInput: '',
    });
  }

  removeVariantForm(i: number) { this.variantForms.splice(i, 1); }
  moveVariant(i: number, dir: number) {
    const j = i + dir;
    if (j < 0 || j >= this.variantForms.length) return;
    [this.variantForms[i], this.variantForms[j]] = [this.variantForms[j], this.variantForms[i]];
  }

  uploadVariantImage(event: Event, vi: number) {
    const files = (event.target as HTMLInputElement).files;
    if (!files) return;
    Array.from(files).forEach(file => {
      this.svc.uploadFile('product', file).subscribe({
        next: r => { this.variantForms[vi].images.push(r.url); this.snack.open('Uploaded!', '', { duration: 1500 }); },
        error: () => this.snack.open('Upload failed', 'Dismiss', { duration: 3000 }),
      });
    });
    (event.target as HTMLInputElement).value = '';
  }

  addVariantImageUrl(vi: number) {
    const url = this.variantForms[vi]._urlInput.trim();
    if (url) { this.variantForms[vi].images.push(url); this.variantForms[vi]._urlInput = ''; }
  }
  removeVariantImage(vi: number, ii: number) { this.variantForms[vi].images.splice(ii, 1); }

  manageCategories() { this.catModalOpen.set(true); }
  saveCategory() {
    const name = this.catNameCtrl.value?.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    this.catSaving.set(true);
    this.svc.saveCategory({ name, slug, description: '', active: true } as Record<string, unknown>).subscribe({
      next: cat => {
        this.categories.update(list => [...list, cat as unknown as Category]);
        this.catNameCtrl.reset();
        this.catSaving.set(false);
        this.snack.open(`Category "${(cat as any).name}" added!`, 'OK', { duration: 2000 });
      },
      error: () => { this.catSaving.set(false); this.snack.open('Error saving category', 'Dismiss', { duration: 3000 }); },
    });
  }

  activeVariants(p: Product): ProductVariant[] {
    return (p.variants || []).filter(v => v.active).sort((a, b) => a.sortOrder - b.sortOrder);
  }
  firstImage(p: Product): string | null {
    return (p.imageUrls || []).find(Boolean) || null;
  }
  effectivePrice(p: Product): number {
    const v = this.activeVariants(p)[0];
    return v ? v.price : p.price;
  }
  discountPct(p: Product): number {
    if (!p.comparePrice || p.comparePrice <= p.price) return 0;
    return Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100);
  }
}