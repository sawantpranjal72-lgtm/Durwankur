import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GalleryItem, PageResponse } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';
import { ScrollRevealDirective } from '../../core/directives/scroll-reveal.directive';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule, ScrollRevealDirective, MediaUrlPipe],
  template: `
<!-- Hero -->
<section class="hero-dark hero-mesh" style="padding:52px 0 44px;">
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="badge badge-dark mb-3" style="background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.12);">
      <span class="i xs f" style="color:var(--c-accent);">photo_library</span> Gallery
    </div>
    <h1 class="display-xl mb-3" style="color:#fff;">Our Work &amp; Achievements</h1>
    <p style="color:rgba(255,255,255,.55);max-width:440px;line-height:1.7;">Repair work, training sessions, student successes and accessories — all in one place.</p>
  </div>
</section>

<div class="wrap" style="padding:32px 0 72px;">
  <!-- Filters -->
  <div class="flex gap-2 flex-wrap mb-6 items-center" style="padding-bottom:16px;border-bottom:1px solid var(--c-ink-100);">
    <button class="btn btn-sm" [class]="activeCategory()===null&&mediaFilter()===null?'btn-primary':'btn-outline'" (click)="clearFilters()">
      All
    </button>
    @for (cat of categories(); track cat) {
      <button class="btn btn-sm" [class]="activeCategory()===cat?'btn-primary':'btn-outline'" (click)="setCategory(cat)">
        {{ cat }}
      </button>
    }
    <button class="btn btn-sm" [class]="mediaFilter()==='VIDEO'?'btn-secondary':'btn-outline'" (click)="toggleVideo()" style="margin-left:auto;">
      <span class="i xs">play_circle</span> Videos only
    </button>
  </div>

  <!-- Loading skeletons -->
  @if (loading()) {
    <div class="gallery-grid">
      @for (s of [1,2,3,4,5,6,8,9]; track s) {
        <div class="gallery-card">
          <div class="skeleton" style="height:196px;border-radius:0;"></div>
          <div style="padding:12px 14px;">
            <div class="skeleton skeleton-text" style="width:75%;"></div>
            <div class="skeleton skeleton-text" style="width:45%;height:.7em;"></div>
          </div>
        </div>
      }
    </div>
  }

  <!-- Featured items (ads/events/announcements) -->
  @if (featuredItems().length > 0 && activeCategory() === null && mediaFilter() === null) {
    <div style="margin-bottom:28px;">
      <div class="flex items-center gap-2 mb-3">
        <span class="i xs" style="color:var(--c-accent);">local_offer</span>
        <span style="font-weight:700;font-size:.85rem;color:var(--c-ink-700);">Featured & Latest</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;">
        @for (item of featuredItems(); track item.id) {
          <div class="gallery-card featured-gallery-card" (click)="openLightbox(item)" style="cursor:pointer;border:2px solid var(--c-accent);position:relative;">
            <div class="gallery-thumb" style="height:220px;">
              @if (item.mediaType === 'VIDEO') {
                <video [src]="item.url | mediaUrl" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;display:block;"></video>
                <div class="gallery-play"><span class="i md" style="color:#fff;">play_circle</span></div>
              } @else {
                <img [src]="item.url | mediaUrl" [alt]="item.title" loading="eager" style="width:100%;height:100%;object-fit:cover;display:block;">
              }
              <div class="gallery-overlay"><span class="i sm" style="color:#fff;">open_in_full</span></div>
            </div>
            <div class="gallery-meta">
              <div style="font-weight:700;font-size:.875rem;color:var(--c-ink-900);margin-bottom:3px;">{{ item.title }}</div>
              @if (item.description) {
                <div style="font-size:.78rem;color:var(--c-ink-500);margin-bottom:6px;">{{ item.description }}</div>
              }
              <span style="font-size:.65rem;background:var(--c-accent-bg);color:var(--c-accent);border-radius:99px;padding:2px 8px;font-weight:700;">★ Featured</span>
            </div>
            <div style="position:absolute;top:8px;right:8px;background:var(--c-accent);color:#fff;border-radius:99px;padding:2px 8px;font-size:.6rem;font-weight:800;">FEATURED</div>
          </div>
        }
      </div>
      <hr style="border:none;border-top:1px solid var(--c-ink-200);margin-top:20px;">
    </div>
  }

<!-- Gallery grid -->
  @if (!loading()) {
    @if (items().length === 0) {
      <div class="text-center" style="padding:80px 0;color:var(--c-ink-400);">
        <span class="i" style="font-size:3rem;display:block;margin-bottom:12px;opacity:.3;">photo_library</span>
        <p>No gallery items found. Try a different filter.</p>
      </div>
    } @else {
      <div class="gallery-grid">
        @for (item of items(); track item.id; let i = $index) {
          <div class="gallery-card sr-item" appScrollReveal (click)="openLightbox(item)" style="cursor:pointer;">
            <div class="gallery-thumb">
              <img [src]="(item.thumbnailUrl || item.url) | mediaUrl" [alt]="item.title" loading="lazy">
              @if (item.mediaType === 'VIDEO') {
                <div class="gallery-play">
                  <span class="i md" style="color:#fff;">play_arrow</span>
                </div>
              }
              <div class="gallery-overlay">
                <span class="i sm" style="color:#fff;">open_in_full</span>
              </div>
            </div>
            <div class="gallery-meta">
              <div style="font-weight:700;font-size:.875rem;color:var(--c-ink-900);margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{{ item.title }}</div>
              <div class="flex items-center gap-2">
                <span style="font-size:.7rem;background:var(--c-ink-100);color:var(--c-ink-500);border-radius:99px;padding:2px 8px;font-weight:600;">{{ item.category }}</span>
                @if (item.mediaType === 'VIDEO') {
                  <span style="font-size:.7rem;background:var(--c-accent-bg);color:var(--c-accent);border-radius:99px;padding:2px 8px;font-weight:600;">Video</span>
                }
                @if (item.featured) {
                  <span style="font-size:.7rem;background:var(--c-brand-light);color:var(--c-brand);border-radius:99px;padding:2px 8px;font-weight:600;">★ Featured</span>
                }
              </div>
            </div>
          </div>
        }
      </div>

      @if (hasMore()) {
        <div class="text-center mt-8">
          <button class="btn btn-outline" (click)="loadMore()" [disabled]="loadingMore()">
            @if (loadingMore()) { <span class="spinner sm" style="margin-right:6px;"></span> } Load More
          </button>
        </div>
      }
    }
  }
</div>

<!-- Lightbox -->
@if (lightboxItem()) {
  <div class="lightbox-overlay" (click)="closeLightbox()">
    <div class="lightbox-box" (click)="$event.stopPropagation()">
      <button class="lightbox-close" (click)="closeLightbox()">
        <span class="i md">close</span>
      </button>
      @if (lightboxItem()!.mediaType === 'VIDEO') {
        <video [src]="lightboxItem()!.url | mediaUrl" controls autoplay style="max-width:88vw;max-height:78vh;border-radius:12px;display:block;"></video>
      } @else {
        <img [src]="lightboxItem()!.url | mediaUrl" [alt]="lightboxItem()!.title" style="max-width:88vw;max-height:78vh;border-radius:12px;display:block;object-fit:contain;">
      }
      <div style="padding:14px 4px 0;text-align:center;">
        <div style="font-weight:700;color:#fff;font-size:.95rem;">{{ lightboxItem()!.title }}</div>
        @if (lightboxItem()!.description) {
          <div style="font-size:.82rem;color:rgba(255,255,255,.65);margin-top:4px;">{{ lightboxItem()!.description }}</div>
        }
      </div>
    </div>
  </div>
}
  `,
  styles: [`
    .gallery-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px; }
    .gallery-card { border-radius:var(--r-md);background:var(--c-white);border:1px solid var(--c-ink-200);box-shadow:var(--sh-sm);overflow:hidden;transition:transform .2s ease,box-shadow .2s ease; }
    .gallery-card:hover { transform:translateY(-4px);box-shadow:var(--sh-lg); }
    .gallery-thumb { position:relative;overflow:hidden;height:196px;background:var(--c-ink-50); }
    .gallery-thumb img { width:100%;height:100%;object-fit:cover;transition:transform .35s ease; }
    .gallery-card:hover .gallery-thumb img { transform:scale(1.06); }
    .gallery-play { position:absolute;inset:0;display:flex;align-items:center;justify-content:center; }
    .gallery-play span { width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center; }
    .gallery-overlay { position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s ease; }
    .gallery-card:hover .gallery-overlay { opacity:1; }
    .gallery-meta { padding:10px 12px 12px; }

    .sr-item { opacity:0;transform:translateY(20px);transition:opacity .5s ease,transform .5s ease; }
    .sr-item.sr-visible { opacity:1;transform:none; }

    .lightbox-overlay { position:fixed;inset:0;background:rgba(0,0,0,.9);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;animation:fade-in .2s ease; }
    .lightbox-box { position:relative;max-width:90vw; }
    .lightbox-close { position:absolute;top:-40px;right:0;color:#fff;background:none;border:none;cursor:pointer;display:flex;align-items:center;gap:4px;font-size:.85rem;opacity:.7;transition:opacity .15s; }
    .lightbox-close:hover { opacity:1; }

    .skeleton { background:linear-gradient(90deg,var(--c-ink-100) 25%,var(--c-ink-50) 50%,var(--c-ink-100) 75%);background-size:400% 100%;animation:skeleton-shimmer 1.4s ease infinite;border-radius:var(--r-sm); }
    .skeleton-text { height:1em;margin-bottom:.4em; }
    @keyframes skeleton-shimmer { 0%{background-position:100% 0} 100%{background-position:-100% 0} }
  `]
})
export class GalleryComponent implements OnInit {
  private platform = inject(PlatformService);

  readonly items        = signal<GalleryItem[]>([]);
  readonly featuredItems = signal<GalleryItem[]>([]);
  readonly categories = signal<string[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly activeCategory = signal<string | null>(null);
  readonly mediaFilter = signal<'IMAGE' | 'VIDEO' | null>(null);
  readonly lightboxItem = signal<GalleryItem | null>(null);
  readonly hasMore = signal(false);
  private page = 0;

  ngOnInit() {
    this.platform.galleryCategories().subscribe({ next: c => this.categories.set(c), error: () => {} });
    this.platform.galleryFeatured().subscribe({ next: f => this.featuredItems.set(f), error: () => {} });
    this.load(true);
  }

  setCategory(cat: string) {
    this.activeCategory.update(v => v === cat ? null : cat);
    this.load(true);
  }

  toggleVideo() {
    this.mediaFilter.update(v => v === 'VIDEO' ? null : 'VIDEO');
    this.load(true);
  }

  clearFilters() {
    this.activeCategory.set(null);
    this.mediaFilter.set(null);
    this.load(true);
  }

  loadMore() {
    this.loadingMore.set(true);
    this.page++;
    this.platform.galleryItems(this.params()).subscribe({
      next: res => { this.items.update(a => [...a, ...res.content]); this.hasMore.set(!res.last); this.loadingMore.set(false); },
      error: () => this.loadingMore.set(false)
    });
  }

  private load(reset: boolean) {
    if (reset) { this.page = 0; this.loading.set(true); }
    this.platform.galleryItems(this.params()).subscribe({
      next: res => { this.items.set(res.content); this.hasMore.set(!res.last); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  private params(): Record<string, unknown> {
    const p: Record<string, unknown> = { page: this.page, size: 18 };
    if (this.activeCategory()) p['category'] = this.activeCategory();
    if (this.mediaFilter()) p['mediaType'] = this.mediaFilter();
    return p;
  }

  openLightbox(item: GalleryItem) { this.lightboxItem.set(item); }
  closeLightbox() { this.lightboxItem.set(null); }
}
