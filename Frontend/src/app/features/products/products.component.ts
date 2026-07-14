import { CommonModule, CurrencyPipe } from '@angular/common';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';
import { Component, OnInit, inject, signal, computed, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category, Product, ProductVariant, Cart } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';
import { AuthService } from '../../core/services/auth.service';
import { ReviewsComponent } from '../../shared/reviews/reviews.component';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, ReviewsComponent, MediaUrlPipe],
  styles: [`
    /* ─── Carousel ──────────────────────────────────────────── */
    .slider-wrap { position:relative; overflow:hidden; background:#f8fafc; user-select:none; }
    .slider-track { display:flex; transition:transform .35s cubic-bezier(.4,0,.2,1); will-change:transform; }
    .slider-track img { width:100%; flex-shrink:0; object-fit:contain; }
    .sl-btn { position:absolute; top:50%; transform:translateY(-50%); z-index:3;
      background:rgba(255,255,255,.92); border:none; border-radius:50%;
      width:32px; height:32px; display:grid; place-items:center; cursor:pointer;
      font-size:18px; box-shadow:0 2px 10px rgba(0,0,0,.15); transition:all .15s; color:#374151; padding:0; line-height:1; }
    .sl-btn:hover { background:#fff; transform:translateY(-50%) scale(1.1); box-shadow:0 4px 18px rgba(0,0,0,.18); }
    .sl-btn.prev { left:6px; } .sl-btn.next { right:6px; }
    .sl-dots { position:absolute; bottom:8px; left:0; right:0; display:flex; justify-content:center; gap:4px; pointer-events:none; }
    .sl-dot { width:5px; height:5px; border-radius:50%; background:rgba(0,0,0,.25); transition:all .2s; }
    .sl-dot.active { background:#186adc; width:16px; border-radius:3px; }
    /* ─── Product card ──────────────────────────────────────── */
    .pc { border-radius:14px; border:1.5px solid #f1f5f9; background:#fff; display:flex; flex-direction:column; overflow:hidden; transition:all .22s; cursor:pointer; position:relative; }
    .pc:hover { border-color:rgba(24,106,220,.3); box-shadow:0 8px 32px rgba(24,106,220,.1); transform:translateY(-2px); }
    .pc-img { height:200px; position:relative; overflow:hidden; flex-shrink:0; }
    .pc-img .slider-track img { height:200px; }
    .pc-badge-strip { display:flex; gap:4px; position:absolute; top:8px; left:8px; z-index:2; pointer-events:none; }
    .pc-body { padding:14px; flex:1; display:flex; flex-direction:column; }
    .pc-cat { font-size:.62rem; font-weight:800; text-transform:uppercase; letter-spacing:.05em; color:var(--c-brand); margin-bottom:3px; }
    .pc-name { font-weight:700; font-size:.88rem; line-height:1.38; color:#1e293b; margin-bottom:6px; }
    .pc-meta { font-size:.7rem; color:#94a3b8; margin-bottom:8px; }
    /* Variant chips on card */
    .vc-row { display:flex; flex-wrap:wrap; gap:4px; margin-bottom:10px; }
    .vc-chip { padding:3px 10px; border-radius:20px; border:2px solid var(--vc, #64748b);
      background:transparent; color:var(--vc, #64748b); font-size:.7rem; font-weight:800;
      cursor:pointer; transition:all .14s; white-space:nowrap; display:inline-flex; align-items:center; gap:4px; }
    .vc-chip:hover { background:var(--vc, #64748b); color:#fff; }
    .vc-chip.sel { background:var(--vc, #64748b); color:#fff; box-shadow:0 2px 8px rgba(0,0,0,.15); }
    .vc-dot { width:8px; height:8px; border-radius:50%; background:var(--vc, #64748b); display:inline-block; flex-shrink:0; }
    .vc-chip.sel .vc-dot { background:#fff; }
    /* Pricing */
    .price-row { display:flex; align-items:baseline; gap:6px; margin-bottom:2px; }
    .price-main { font-size:1.15rem; font-weight:900; color:#0f172a; }
    .price-mrp { font-size:.75rem; color:#94a3b8; text-decoration:line-through; }
    .price-disc { font-size:.68rem; font-weight:800; color:#16a34a; background:#f0fdf4; padding:1px 5px; border-radius:4px; }
    .stock-info { font-size:.7rem; font-weight:600; }
    /* ─── Product Detail Modal (Amazon style) ───────────────── */
    .pd-overlay { position:fixed; inset:0; background:rgba(0,0,0,.6); z-index:900;
      display:flex; align-items:flex-start; justify-content:center;
      padding:16px; overflow-y:auto; backdrop-filter:blur(4px); }
    .pd-modal { background:#fff; border-radius:18px; width:100%; max-width:980px;
      margin:auto; box-shadow:0 32px 80px rgba(0,0,0,.25); animation:slideUp .25s ease; }
    @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
    .pd-grid { display:grid; grid-template-columns:1fr 1fr; min-height:520px; }
    @media(max-width:680px) { .pd-grid { grid-template-columns:1fr; } }
    /* Gallery column */
    .pd-gallery { position:relative; }
    .pd-main-slider { height:380px; }
    @media(max-width:680px) { .pd-main-slider { height:260px; } }
    .pd-main-slider .slider-track img { height:380px; }
    @media(max-width:680px) { .pd-main-slider .slider-track img { height:260px; } }
    .pd-thumbs { display:flex; gap:6px; padding:10px 12px; background:#f8fafc; overflow-x:auto; border-top:1px solid #f1f5f9; }
    .pd-thumb { width:58px; height:58px; border-radius:8px; object-fit:cover; border:2px solid transparent; cursor:pointer; flex-shrink:0; transition:border-color .15s; }
    .pd-thumb.active { border-color:var(--c-brand); }
    /* Info column */
    .pd-info { padding:24px; display:flex; flex-direction:column; gap:14px; overflow-y:auto; max-height:600px; }
    @media(max-width:680px) { .pd-info { max-height:none; } }
    .pd-brand { font-size:.7rem; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:var(--c-brand); }
    .pd-title { font-size:1.15rem; font-weight:800; color:#0f172a; line-height:1.35; margin:0; }
    .pd-rating { display:flex; align-items:center; gap:6px; font-size:.8rem; color:#64748b; }
    .stars { color:#f59e0b; letter-spacing:-1px; }
    /* Variant selector */
    .vs-label { font-size:.7rem; font-weight:800; text-transform:uppercase; letter-spacing:.04em; color:#64748b; margin-bottom:7px; }
    .vs-grid { display:flex; flex-wrap:wrap; gap:7px; }
    .vs-btn { padding:7px 14px; border-radius:8px; border:2px solid #e2e8f0; background:#fff;
      cursor:pointer; transition:all .15s; text-align:left; min-width:90px; }
    .vs-btn:hover { border-color:#94a3b8; }
    .vs-btn.sel { border-color:var(--c-brand); background:#eff6ff; box-shadow:0 0 0 3px rgba(24,106,220,.12); }
    .vs-btn.oos { opacity:.45; cursor:not-allowed; }
    .vs-name { font-size:.78rem; font-weight:800; color:#1e293b; margin-bottom:1px; }
    .vs-price { font-size:.82rem; font-weight:700; color:var(--c-brand); }
    .vs-stock { font-size:.62rem; color:#94a3b8; }
    /* Buy panel */
    .buy-panel { background:#f8fafc; border-radius:12px; padding:16px; }
    .buy-price-main { font-size:1.8rem; font-weight:900; color:#0f172a; }
    .buy-price-mrp { font-size:.9rem; color:#94a3b8; text-decoration:line-through; margin-left:6px; }
    .buy-price-disc { font-size:.78rem; font-weight:800; color:#16a34a; margin-left:4px; }
    /* Qty selector */
    .qty-wrap { display:flex; align-items:center; gap:0; border:2px solid #e2e8f0; border-radius:8px; overflow:hidden; width:fit-content; }
    .qty-btn { width:34px; height:34px; display:grid; place-items:center; background:#f1f5f9; border:none; font-size:1.1rem; cursor:pointer; transition:background .1s; font-weight:700; color:#374151; }
    .qty-btn:hover { background:#e2e8f0; }
    .qty-btn:disabled { opacity:.4; cursor:not-allowed; }
    .qty-num { width:44px; text-align:center; font-weight:800; font-size:.9rem; color:#0f172a; border:none; background:transparent; outline:none; }
    /* Spec table */
    .spec-table { width:100%; border-collapse:collapse; font-size:.8rem; }
    .spec-table tr:nth-child(odd) td { background:#f8fafc; }
    .spec-table td { padding:7px 10px; border:1px solid #f1f5f9; }
    .spec-table td:first-child { font-weight:700; color:#374151; width:40%; }
    /* Badges */
    .badge-oos { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; padding:2px 7px; border-radius:20px; font-size:.68rem; font-weight:800; }
    .badge-low { background:#fffbeb; color:#d97706; border:1px solid #fde68a; padding:2px 7px; border-radius:20px; font-size:.68rem; font-weight:800; }
    .badge-in  { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; padding:2px 7px; border-radius:20px; font-size:.68rem; font-weight:800; }
    /* Recently viewed */
    .rv-card { border-radius:10px; border:1px solid #f1f5f9; overflow:hidden; cursor:pointer; transition:all .15s; background:#fff; }
    .rv-card:hover { border-color:#c7d2fe; box-shadow:0 4px 14px rgba(99,102,241,.1); }
  `],
  template: `
<!-- ── Hero ──────────────────────────────────────────────── -->
<section style="background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#186adc 100%);padding:52px 0 44px;position:relative;overflow:hidden;" aria-label="Parts store">
  <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.06) 1px,transparent 1px);background-size:28px 28px;pointer-events:none;"></div>
  <div class="wrap" style="position:relative;z-index:1;">
    <div style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:rgba(255,255,255,.5);margin-bottom:10px;display:flex;align-items:center;gap:6px;">
      <span class="material-symbols-rounded" style="font-size:.9rem;color:#f59e0b;">bolt</span>
      Genuine Mobile Parts Store
    </div>
    <h1 style="color:#fff;font-size:clamp(1.6rem,4vw,2.4rem);font-weight:900;margin:0 0 12px;line-height:1.2;">
      Original &amp; Quality Spare Parts
    </h1>
    <p style="color:rgba(255,255,255,.6);max-width:480px;margin-bottom:24px;font-size:.92rem;line-height:1.7;">
      LCD screens, batteries, flex cables, ICs, tools. Multiple quality tiers — choose Original, Good, or Budget.
    </p>
    <!-- Search bar -->
    <div style="display:flex;gap:8px;max-width:520px;flex-wrap:wrap;">
      <div style="flex:1;min-width:200px;position:relative;">
        <span class="material-symbols-rounded" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:rgba(255,255,255,.4);font-size:1.1rem;">search</span>
        <input style="width:100%;padding:11px 14px 11px 40px;border-radius:10px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#fff;font-size:.9rem;box-sizing:border-box;outline:none;backdrop-filter:blur(8px);"
          placeholder="Search screens, batteries, cables…"
          [(ngModel)]="searchQ" (input)="applyFilter()">
      </div>
    </div>
    <!-- Stats row -->
    <div style="display:flex;gap:24px;margin-top:28px;flex-wrap:wrap;">
      @for (s of heroStats; track s.label) {
        <div>
          <div style="font-size:1.2rem;font-weight:900;color:#fff;">{{ s.value }}</div>
          <div style="font-size:.72rem;color:rgba(255,255,255,.5);">{{ s.label }}</div>
        </div>
      }
    </div>
  </div>
</section>

<!-- ── Main content ────────────────────────────────────────── -->
<div class="wrap" style="padding:28px 0 72px;">
  <div style="display:grid;grid-template-columns:220px 1fr;gap:24px;align-items:start;">

    <!-- Sidebar filters (desktop) -->
    <aside class="hide-mobile" style="position:sticky;top:calc(var(--nav-h)+16px);">
      <div class="card" style="padding:16px;margin-bottom:12px;">
        <h4 style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94a3b8;margin:0 0 10px;">Category</h4>
        <button class="btn btn-ghost btn-xs w-full text-left" style="justify-content:space-between;padding:7px 8px;border-radius:6px;margin-bottom:2px;"
          [style.background]="filterCat === '' ? 'var(--c-brand-light)' : ''"
          [style.color]="filterCat === '' ? 'var(--c-brand)' : ''"
          (click)="filterCat='';applyFilter()">
          All Parts <span style="font-size:.65rem;background:#f1f5f9;padding:1px 5px;border-radius:10px;">{{ allProducts().length }}</span>
        </button>
        @for (cat of categories(); track cat.id) {
          <button class="btn btn-ghost btn-xs w-full text-left" style="justify-content:space-between;padding:7px 8px;border-radius:6px;margin-bottom:2px;"
            [style.background]="filterCat === cat.id ? 'var(--c-brand-light)' : ''"
            [style.color]="filterCat === cat.id ? 'var(--c-brand)' : ''"
            (click)="filterCat=cat.id;applyFilter()">
            {{ cat.name }}
          </button>
        }
      </div>

      <div class="card" style="padding:16px;margin-bottom:12px;">
        <h4 style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94a3b8;margin:0 0 10px;">Price</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
          <div><div style="font-size:.65rem;color:#94a3b8;margin-bottom:3px;">Min ₹</div><input class="input" type="number" style="padding:6px 8px;font-size:.8rem;" [(ngModel)]="minPrice" (change)="applyFilter()"></div>
          <div><div style="font-size:.65rem;color:#94a3b8;margin-bottom:3px;">Max ₹</div><input class="input" type="number" style="padding:6px 8px;font-size:.8rem;" [(ngModel)]="maxPrice" (change)="applyFilter()"></div>
        </div>
      </div>

      <div class="card" style="padding:16px;margin-bottom:12px;">
        <h4 style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94a3b8;margin:0 0 10px;">Sort</h4>
        <select class="select" style="width:100%;font-size:.82rem;" [(ngModel)]="sortBy" (change)="applyFilter()">
          <option value="">Default</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      <div class="card" style="padding:16px;">
        <h4 style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94a3b8;margin:0 0 10px;">Stock</h4>
        <div style="display:flex;flex-direction:column;gap:4px;">
          @for (opt of stockOpts; track opt.value) {
            <button class="btn btn-ghost btn-xs text-left" style="padding:6px 8px;border-radius:6px;"
              [style.background]="filterStock === opt.value ? 'var(--c-brand-light)' : ''"
              [style.color]="filterStock === opt.value ? 'var(--c-brand)' : ''"
              (click)="filterStock = filterStock === opt.value ? '' : opt.value; applyFilter()">
              {{ opt.label }}
            </button>
          }
        </div>
      </div>
    </aside>

    <!-- Products area -->
    <main>
      <!-- Toolbar -->
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
        <div style="font-size:.82rem;color:#64748b;">
          Showing <strong style="color:#1e293b;">{{ filtered().length }}</strong> products
          @if (searchQ || filterCat || minPrice || maxPrice || filterStock) {
            · <button style="background:none;border:none;color:var(--c-brand);font-size:.8rem;cursor:pointer;padding:0;" (click)="clearFilters()">Clear filters</button>
          }
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <!-- Mobile filter btn -->
          <button class="btn btn-outline btn-sm show-mobile-flex" (click)="mobileFilterOpen = !mobileFilterOpen">
            <span class="material-symbols-rounded" style="font-size:.9rem;">tune</span> Filter
          </button>
          <!-- View toggle -->
          <div style="display:flex;gap:2px;border:1.5px solid #e2e8f0;border-radius:7px;padding:2px;">
            <button class="btn btn-xs" [class]="gridCols===2?'btn-dark':'btn-ghost'" (click)="gridCols=2" title="2 columns">2</button>
            <button class="btn btn-xs" [class]="gridCols===3?'btn-dark':'btn-ghost'" (click)="gridCols=3" title="3 columns">3</button>
            <button class="btn btn-xs" [class]="gridCols===4?'btn-dark':'btn-ghost'" (click)="gridCols=4" title="4 columns">4</button>
          </div>
        </div>
      </div>

      <!-- Mobile filters panel -->
      @if (mobileFilterOpen) {
        <div class="card" style="padding:16px;margin-bottom:14px;display:block;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h4 style="margin:0;font-weight:700;">Filters</h4>
            <button class="btn btn-ghost btn-xs" (click)="mobileFilterOpen=false"><span class="material-symbols-rounded" style="font-size:1rem;">close</span></button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-size:.68rem;color:#94a3b8;margin-bottom:4px;">Category</div>
              <select class="select" [(ngModel)]="filterCat" (change)="applyFilter()">
                <option value="">All</option>
                @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div>
              <div style="font-size:.68rem;color:#94a3b8;margin-bottom:4px;">Sort</div>
              <select class="select" [(ngModel)]="sortBy" (change)="applyFilter()">
                <option value="">Default</option>
                <option value="price_asc">Price ↑</option>
                <option value="price_desc">Price ↓</option>
              </select>
            </div>
            <div><div style="font-size:.68rem;color:#94a3b8;margin-bottom:4px;">Min ₹</div><input class="input" type="number" [(ngModel)]="minPrice" (change)="applyFilter()"></div>
            <div><div style="font-size:.68rem;color:#94a3b8;margin-bottom:4px;">Max ₹</div><input class="input" type="number" [(ngModel)]="maxPrice" (change)="applyFilter()"></div>
          </div>
        </div>
      }

      <!-- Loading -->
      @if (loading()) {
        <div [style.display]="'grid'" [style.grid-template-columns]="'repeat('+gridCols+',1fr)'" style="gap:14px;">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="pc"><div class="skel" style="height:200px;border-radius:0;"></div><div style="padding:14px;"><div class="skel" style="height:14px;margin-bottom:8px;"></div><div class="skel" style="height:10px;width:55%;"></div></div></div>
          }
        </div>
      } @else if (filtered().length === 0) {
        <div style="text-align:center;padding:60px 20px;background:#f8fafc;border-radius:16px;border:2px dashed #e2e8f0;">
          <span class="material-symbols-rounded" style="font-size:3rem;color:#cbd5e1;display:block;margin-bottom:12px;">inventory_2</span>
          <h3 style="margin:0 0 8px;color:#374151;">No products found</h3>
          <p style="color:#94a3b8;margin:0 0 14px;">Try adjusting your filters</p>
          <button class="btn btn-outline btn-sm" (click)="clearFilters()">Clear Filters</button>
        </div>
      } @else {
        <div [style.display]="'grid'" [style.grid-template-columns]="'repeat('+gridCols+',1fr)'" style="gap:14px;">
          @for (p of filtered(); track p.id) {
            <article class="pc" (click)="openDetail(p)" [attr.aria-label]="'View ' + p.name">

              <!-- Image carousel -->
              <div class="pc-img">
                <div class="slider-wrap" style="height:200px;" (click)="$event.stopPropagation()">
                  <div class="slider-track" [style.transform]="'translateX(-'+cardSlideIdx(p)+'00%)'">
                    @for (img of allImagesFor(p); track img) {
                      <img [src]="img | mediaUrl" [alt]="p.name" loading="lazy" style="height:200px;flex-shrink:0;"
                        onerror="this.style.display='none';this.nextElementSibling&&(this.nextElementSibling.style.display='flex')">
                    }
                    @if (allImagesFor(p).length === 0) {
                      <div style="width:100%;height:200px;display:grid;place-items:center;background:#f8fafc;flex-shrink:0;">
                        <span class="material-symbols-rounded" style="font-size:3rem;color:#e2e8f0;">inventory_2</span>
                      </div>
                    }
                  </div>
                  @if (allImagesFor(p).length > 1) {
                    <button class="sl-btn prev" (click)="slideCard(p, -1)">&#8249;</button>
                    <button class="sl-btn next" (click)="slideCard(p, 1)">&#8250;</button>
                    <div class="sl-dots">
                      @for (img of allImagesFor(p); track $index; let i = $index) {
                        <div class="sl-dot" [class.active]="cardSlideIdx(p) === i"></div>
                      }
                    </div>
                  }
                </div>
                <!-- Overlay badges -->
                <div class="pc-badge-strip">
                  @if (effDiscount(p) > 0) {
                    <span style="background:#dc2626;color:#fff;font-size:.58rem;font-weight:900;padding:2px 6px;border-radius:6px;">{{ effDiscount(p) }}% OFF</span>
                  }
                  @if (stockStatus(p) === 'oos') { <span class="badge-oos">Out of Stock</span> }
                  @else if (stockStatus(p) === 'low') { <span class="badge-low">Only {{ effStock(p) }} left</span> }
                </div>
              </div>

              <!-- Card body -->
              <div class="pc-body" (click)="$event.stopPropagation()">
                <div class="pc-cat">{{ p.category.name }}</div>
                <h3 class="pc-name">{{ p.name }}</h3>
                @if (p.brand) { <div class="pc-meta">by {{ p.brand }} @if (p.warrantyLabel) { · {{ p.warrantyLabel }} warranty }</div> }

                <!-- Variant chips -->
                @if (activeVars(p).length > 0) {
                  <div class="vc-row">
                    @for (v of activeVars(p); track v.id) {
                      <button class="vc-chip"
                        [class.sel]="selVarId[p.id] === v.id"
                        [style]="'--vc:' + (v.badgeColor || '#64748b')"
                        [style.border-color]="v.badgeColor || '#64748b'"
                        [style.color]="selVarId[p.id] === v.id ? '#fff' : (v.badgeColor || '#64748b')"
                        [style.background]="selVarId[p.id] === v.id ? (v.badgeColor || '#64748b') : 'transparent'"
                        (click)="$event.stopPropagation(); pickVariant(p, v)">
                        <span class="vc-dot" [style.background]="selVarId[p.id] === v.id ? '#fff' : (v.badgeColor || '#64748b')"></span>
                        {{ v.label }}
                      </button>
                    }
                  </div>
                }

                <!-- Price -->
                <div class="price-row">
                  <span class="price-main">{{ effPrice(p) | currency:'INR':'₹':'1.0-0' }}</span>
                  @if (effMrp(p) > effPrice(p)) {
                    <span class="price-mrp">{{ effMrp(p) | currency:'INR':'₹':'1.0-0' }}</span>
                    <span class="price-disc">{{ effDiscount(p) }}% off</span>
                  }
                </div>

                <!-- Buy actions -->
                <div style="display:flex;gap:6px;margin-top:10px;">
                  <button class="btn btn-primary btn-sm" style="flex:1;justify-content:center;"
                    [disabled]="stockStatus(p)==='oos'"
                    (click)="quickAddToCart(p)">
                    <span class="material-symbols-rounded" style="font-size:.85rem;">add_shopping_cart</span>
                    {{ stockStatus(p)==='oos' ? 'Out of Stock' : 'Add to Cart' }}
                  </button>
                  <button class="btn btn-outline btn-sm" (click)="openDetail(p)" title="View details">
                    <span class="material-symbols-rounded" style="font-size:.85rem;">open_in_new</span>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </main>
  </div>
</div>

<!-- ══════════════════════════════════════════════════════
     PRODUCT DETAIL MODAL (Amazon/Flipkart style)
══════════════════════════════════════════════════════ -->
@if (detailProduct()) {
  <div class="pd-overlay" (click)="closeDetail()" role="dialog" [attr.aria-label]="detailProduct()!.name" aria-modal="true">
    <div class="pd-modal" (click)="$event.stopPropagation()">

      <!-- Header -->
      <div style="padding:14px 18px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:#fff;z-index:2;border-radius:18px 18px 0 0;">
        <div style="min-width:0;">
          <div class="pd-brand">{{ detailProduct()!.category.name }} @if (detailProduct()!.brand) { · {{ detailProduct()!.brand }} }</div>
          <div style="font-weight:800;font-size:.95rem;color:#1e293b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:500px;">{{ detailProduct()!.name }}</div>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" (click)="closeDetail()" aria-label="Close">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      <div class="pd-grid">
        <!-- Gallery column -->
        <div class="pd-gallery">
          <div class="slider-wrap pd-main-slider">
            <div class="slider-track" [style.transform]="'translateX(-'+modalSlide()+'00%)'">
              @for (img of modalImages(); track img) {
                <img [src]="img | mediaUrl" [alt]="detailProduct()!.name" loading="lazy" style="flex-shrink:0;width:100%;object-fit:contain;"
                  onerror="this.parentElement.style.display='none'">
              }
              @if (modalImages().length === 0) {
                <div style="width:100%;height:380px;display:grid;place-items:center;background:#f8fafc;flex-shrink:0;">
                  <span class="material-symbols-rounded" style="font-size:4rem;color:#e2e8f0;">inventory_2</span>
                </div>
              }
            </div>
            @if (modalImages().length > 1) {
              <button class="sl-btn prev" (click)="slModal(-1)">&#8249;</button>
              <button class="sl-btn next" (click)="slModal(1)">&#8250;</button>
              <div class="sl-dots">
                @for (img of modalImages(); track $index; let i = $index) {
                  <div class="sl-dot" [class.active]="modalSlide() === i"></div>
                }
              </div>
            }
          </div>
          <!-- Thumbnails -->
          @if (modalImages().length > 1) {
            <div class="pd-thumbs">
              @for (img of modalImages(); track $index; let i = $index) {
                <img [src]="img | mediaUrl" class="pd-thumb" [class.active]="modalSlide() === i"
                  (click)="modalSlide.set(i)" [alt]="'Thumbnail ' + (i+1)" loading="lazy">
              }
            </div>
          }
        </div>

        <!-- Info column -->
        <div class="pd-info">
          <p class="pd-title">{{ detailProduct()!.name }}</p>

          <!-- Rating placeholder -->
          @if (detailProduct()!.rating) {
            <div class="pd-rating">
              <span class="stars">★★★★★</span>
              <span>{{ detailProduct()!.rating }}/5</span>
              @if (detailProduct()!.reviewCount) { <span>({{ detailProduct()!.reviewCount }} reviews)</span> }
            </div>
          }

          <!-- Variant selector (Amazon style) -->
          @if (activeVars(detailProduct()!).length > 0) {
            <div>
              <div class="vs-label">
                Select Quality
                @if (selVar(detailProduct()!)) { — <strong style="color:var(--c-brand);">{{ selVar(detailProduct()!)!.label }}</strong> }
              </div>
              <div class="vs-grid">
                @for (v of activeVars(detailProduct()!); track v.id) {
                  <button class="vs-btn"
                    [class.sel]="selVarId[detailProduct()!.id] === v.id"
                    [class.oos]="v.stockQuantity === 0"
                    [style.border-color]="selVarId[detailProduct()!.id] === v.id ? (v.badgeColor || '#2563eb') : '#e2e8f0'"
                    [style.background]="selVarId[detailProduct()!.id] === v.id ? (v.badgeColor ? v.badgeColor + '18' : '#eff6ff') : '#fff'"
                    [disabled]="v.stockQuantity === 0"
                    (click)="pickVariantModal(detailProduct()!, v)">
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                      <div style="width:10px;height:10px;border-radius:50%;flex-shrink:0;"
                        [style.background]="v.badgeColor || '#475569'"></div>
                      <div class="vs-name">{{ v.label }}</div>
                    </div>
                    <div class="vs-price" [style.color]="v.badgeColor || 'var(--c-brand)'">₹{{ v.price | number:'1.0-0' }}</div>
                    @if (v.comparePrice && v.comparePrice > v.price) {
                      <div style="font-size:.65rem;color:#94a3b8;text-decoration:line-through;">₹{{ v.comparePrice | number:'1.0-0' }}</div>
                    }
                    @if (v.stockQuantity > 0 && v.stockQuantity <= 5) {
                      <div class="vs-stock" style="color:#d97706;">⚠ {{ v.stockQuantity }} left</div>
                    } @else if (v.stockQuantity === 0) {
                      <div class="vs-stock" style="color:#dc2626;">Out of stock</div>
                    }
                  </button>
                }
              </div>
            </div>
          }

          <!-- Price box -->
          <div class="buy-panel">
            <div style="display:flex;align-items:baseline;flex-wrap:wrap;gap:4px;margin-bottom:6px;">
              <span class="buy-price-main">{{ effPrice(detailProduct()!) | currency:'INR':'₹':'1.0-0' }}</span>
              @if (effMrp(detailProduct()!) > effPrice(detailProduct()!)) {
                <span class="buy-price-mrp">₹{{ effMrp(detailProduct()!) | number:'1.0-0' }}</span>
                <span class="buy-price-disc">{{ effDiscount(detailProduct()!) }}% off</span>
              }
            </div>

            <!-- Stock status -->
            <div style="margin-bottom:12px;">
              @if (stockStatus(detailProduct()!) === 'oos') { <span class="badge-oos">Out of Stock</span> }
              @else if (stockStatus(detailProduct()!) === 'low') { <span class="badge-low">Only {{ effStock(detailProduct()!) }} left!</span> }
              @else { <span class="badge-in">✓ In Stock ({{ effStock(detailProduct()!) }} available)</span> }
            </div>

            <!-- Qty selector -->
            @if (stockStatus(detailProduct()!) !== 'oos') {
              <div style="margin-bottom:12px;">
                <div style="font-size:.68rem;font-weight:800;text-transform:uppercase;color:#94a3b8;margin-bottom:5px;">Quantity</div>
                <div class="qty-wrap">
                  <button class="qty-btn" (click)="qty = Math.max(1, qty - 1)" [disabled]="qty <= 1">−</button>
                  <span class="qty-num">{{ qty }}</span>
                  <button class="qty-btn" (click)="qty = Math.min(effStock(detailProduct()!), qty + 1)" [disabled]="qty >= effStock(detailProduct()!)">+</button>
                </div>
                <div style="font-size:.68rem;color:#94a3b8;margin-top:3px;">Max {{ effStock(detailProduct()!) }} per order</div>
              </div>
            }

            <!-- Add to cart button -->
            <button class="btn btn-primary w-full justify-center" style="padding:12px;"
              [disabled]="stockStatus(detailProduct()!) === 'oos' || addingToCart()"
              (click)="addToCartFromDetail()">
              @if (addingToCart()) {
                <span class="spinner white sm" style="margin-right:8px;"></span>
              } @else {
                <span class="material-symbols-rounded" style="font-size:1rem;">add_shopping_cart</span>
              }
              {{ stockStatus(detailProduct()!) === 'oos' ? 'Out of Stock' : 'Add to Cart' }}
            </button>

            @if (detailProduct()!.warrantyLabel) {
              <div style="display:flex;align-items:center;gap:5px;margin-top:8px;font-size:.72rem;color:#64748b;">
                <span class="material-symbols-rounded" style="font-size:.9rem;color:#16a34a;">verified</span>
                {{ detailProduct()!.warrantyLabel }} warranty
              </div>
            }
          </div>

          <!-- Description -->
          @if (detailProduct()!.description) {
            <div>
              <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;color:#94a3b8;margin-bottom:6px;">Description</div>
              <p style="font-size:.83rem;color:#475569;line-height:1.75;margin:0;">{{ detailProduct()!.description }}</p>
            </div>
          }

          <!-- Specifications table -->
          @if (hasSpecs(detailProduct()!)) {
            <div>
              <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">Specifications</div>
              <table class="spec-table">
                <tbody>
                  @if (detailProduct()!.brand) { <tr><td>Brand</td><td>{{ detailProduct()!.brand }}</td></tr> }
                  @if (detailProduct()!.sku) { <tr><td>SKU / Part No.</td><td>{{ detailProduct()!.sku }}</td></tr> }
                  @if (detailProduct()!.warrantyLabel) { <tr><td>Warranty</td><td>{{ detailProduct()!.warrantyLabel }}</td></tr> }
                  <tr><td>Category</td><td>{{ detailProduct()!.category.name }}</td></tr>
                  <tr><td>Availability</td><td>{{ effStock(detailProduct()!) > 0 ? 'In Stock' : 'Out of Stock' }}</td></tr>
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    </div>
  </div>
}

<!-- Reviews -->
<section class="section" style="background:var(--c-ink-50);" aria-label="Shop reviews">
  <div class="wrap">
    <app-reviews reviewType="SHOP" title="Customer Reviews"></app-reviews>
  </div>
</section>
  `
})
export class ProductsComponent implements OnInit {
  readonly Math = Math;
  private platform = inject(PlatformService);
  private auth     = inject(AuthService);
  private snack    = inject(MatSnackBar);

  // ── Data ────────────────────────────────────────────────────
  readonly allProducts  = signal<Product[]>([]);
  readonly filtered     = signal<Product[]>([]);
  readonly categories   = signal<Category[]>([]);
  readonly loading      = signal(true);
  readonly addingToCart = signal(false);

  // ── Detail modal ────────────────────────────────────────────
  readonly detailProduct = signal<Product | null>(null);
  readonly modalSlide    = signal(0);
  qty = 1;

  // ── Filters ─────────────────────────────────────────────────
  searchQ = ''; filterCat = ''; filterStock = ''; minPrice = 0; maxPrice = 0; sortBy = '';
  gridCols = 3;
  mobileFilterOpen = false;

  // ── Per-card carousel state ─────────────────────────────────
  private _cardSlide: Record<string, number> = {};

  // ── Per-product selected variant ────────────────────────────
  selVarId: Record<string, string> = {};
  private selVarMap: Record<string, ProductVariant> = {};

  readonly heroStats = [
    { value: '5,000+', label: 'Parts Available' },
    { value: '100%',   label: 'Quality Tested' },
    { value: '3-Month',label: 'Warranty' },
    { value: 'Fast',   label: 'Delivery' },
  ];
  readonly stockOpts = [
    { value: 'in',  label: 'In Stock' },
    { value: 'low', label: 'Low Stock (≤5)' },
    { value: 'oos', label: 'Out of Stock' },
  ];

  ngOnInit(): void {
    this.platform.categories().subscribe(c => this.categories.set(c));
    this.platform.products({ size: 200 }).subscribe({
      next: p => {
        this.allProducts.set(p.content);
        this.filtered.set(p.content);
        // Auto-select first active variant for every product so prices/images show immediately
        for (const prod of p.content) {
          const vars = (prod.variants || []).filter((v: any) => v.active).sort((a: any, b: any) => a.sortOrder - b.sortOrder);
          if (vars.length > 0) {
            this.selVarId[prod.id] = vars[0].id;
            this.selVarMap[prod.id] = vars[0];
          }
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // ── Variant helpers ─────────────────────────────────────────
  activeVars(p: Product): ProductVariant[] {
    return (p.variants || []).filter(v => v.active).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  selVar(p: Product): ProductVariant | null { return this.selVarMap[p.id] || null; }

  pickVariant(p: Product, v: ProductVariant): void {
    if (this.selVarId[p.id] === v.id) {
      delete this.selVarId[p.id]; delete this.selVarMap[p.id];
    } else {
      this.selVarId[p.id] = v.id;
      this.selVarMap[p.id] = v;
      // Update card carousel to show variant images
      if (this.allImagesFor(p).length > 0) this._cardSlide[p.id] = 0;
    }
  }

  pickVariantModal(p: Product, v: ProductVariant): void {
    this.pickVariant(p, v);
    this.modalSlide.set(0);
  }

  effPrice(p: Product): number { const v = this.selVarMap[p.id]; return v ? v.price : p.price; }
  effMrp(p: Product): number { const v = this.selVarMap[p.id]; return v ? (v.comparePrice || 0) : (p.comparePrice || 0); }
  effDiscount(p: Product): number {
    const price = this.effPrice(p); const mrp = this.effMrp(p);
    return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  }
  effStock(p: Product): number { const v = this.selVarMap[p.id]; return v ? v.stockQuantity : p.stockQuantity; }
  stockStatus(p: Product): 'in' | 'low' | 'oos' {
    const s = this.effStock(p);
    return s === 0 ? 'oos' : s <= 5 ? 'low' : 'in';
  }

  // All images: variant images (if selected) merged with base images
  allImagesFor(p: Product): string[] {
    const v = this.selVarMap[p.id];
    const vi = (v?.images || []).filter(Boolean);
    const pi = (p.imageUrls || []).filter(Boolean);
    // Merge: variant images first, then base images (deduped)
    const seen = new Set<string>();
    return [...vi, ...pi].filter(url => { if (seen.has(url)) return false; seen.add(url); return true; });
  }

  // ── Card carousel ────────────────────────────────────────────
  cardSlideIdx(p: Product): number { return this._cardSlide[p.id] || 0; }
  slideCard(p: Product, dir: number): void {
    const len = this.allImagesFor(p).length;
    if (len < 2) return;
    const cur = this._cardSlide[p.id] || 0;
    this._cardSlide[p.id] = (cur + dir + len) % len;
  }

  // ── Modal ────────────────────────────────────────────────────
  openDetail(p: Product): void {
    this.detailProduct.set(p);
    this.modalSlide.set(0);
    this.qty = 1;
    document.body.style.overflow = 'hidden';
  }

  closeDetail(): void {
    this.detailProduct.set(null);
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  onEsc(): void { this.closeDetail(); }

  modalImages(): string[] {
    const p = this.detailProduct();
    return p ? this.allImagesFor(p) : [];
  }

  slModal(dir: number): void {
    const len = this.modalImages().length;
    if (len < 2) return;
    this.modalSlide.update(i => (i + dir + len) % len);
  }

  hasSpecs(p: Product): boolean {
    return !!(p.brand || p.sku || p.warrantyLabel);
  }

  // ── Cart ─────────────────────────────────────────────────────
  quickAddToCart(p: Product): void {
    if (!this.auth.isLoggedIn()) { this.snack.open('Please login to add to cart', 'Login', { duration: 3000 }); return; }
    const v = this.selVar(p);
    this.platform.addToCart(p.id, 1, v?.id).subscribe({
      next: () => this.snack.open(`"${p.name}${v ? ' — ' + v.label : ''}" added to cart!`, 'View Cart', { duration: 3000 }),
      error: e => this.snack.open(e?.error?.message || 'Could not add to cart', 'Dismiss', { duration: 3000 }),
    });
  }

  addToCartFromDetail(): void {
    const p = this.detailProduct();
    if (!p) return;
    if (!this.auth.isLoggedIn()) { this.snack.open('Please login to add to cart', 'Login', { duration: 3000 }); return; }
    const v = this.selVar(p);
    this.addingToCart.set(true);
    this.platform.addToCart(p.id, this.qty, v?.id).subscribe({
      next: () => {
        this.addingToCart.set(false);
        this.snack.open(`${this.qty}× "${p.name}${v ? ' — ' + v.label : ''}" added to cart!`, 'View Cart', { duration: 3500 });
        this.qty = 1;
      },
      error: e => {
        this.addingToCart.set(false);
        this.snack.open(e?.error?.message || 'Could not add to cart', 'Dismiss', { duration: 3000 });
      },
    });
  }

  // ── Filters ──────────────────────────────────────────────────
  applyFilter(): void {
    let list = [...this.allProducts()];
    if (this.searchQ) {
      const q = this.searchQ.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q) || p.category?.name.toLowerCase().includes(q));
    }
    if (this.filterCat) list = list.filter(p => p.category?.id === this.filterCat);
    if (this.minPrice > 0) list = list.filter(p => this.effPrice(p) >= this.minPrice);
    if (this.maxPrice > 0) list = list.filter(p => this.effPrice(p) <= this.maxPrice);
    if (this.filterStock === 'in')  list = list.filter(p => this.effStock(p) > 5);
    if (this.filterStock === 'low') list = list.filter(p => this.effStock(p) > 0 && this.effStock(p) <= 5);
    if (this.filterStock === 'oos') list = list.filter(p => this.effStock(p) === 0);
    if (this.sortBy === 'price_asc')  list.sort((a,b) => this.effPrice(a) - this.effPrice(b));
    if (this.sortBy === 'price_desc') list.sort((a,b) => this.effPrice(b) - this.effPrice(a));
    if (this.sortBy === 'name')       list.sort((a,b) => a.name.localeCompare(b.name));
    this.filtered.set(list);
  }

  clearFilters(): void {
    this.searchQ = ''; this.filterCat = ''; this.filterStock = ''; this.minPrice = 0; this.maxPrice = 0; this.sortBy = '';
    this.filtered.set(this.allProducts());
  }
}
