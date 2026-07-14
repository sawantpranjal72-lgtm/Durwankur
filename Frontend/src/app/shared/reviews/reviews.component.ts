import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PlatformService } from '../../core/services/platform.service';
import { AuthService } from '../../core/services/auth.service';
import { Review, ReviewType } from '../../core/models';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<section class="reviews-block">
  <div class="reviews-head">
    <div>
      <h3 class="reviews-title">{{ title || 'Reviews' }}</h3>
      @if (avgRating() > 0) {
        <div class="reviews-avg">
          <span class="stars">{{ starString(avgRating()) }}</span>
          <span class="avg-num">{{ avgRating().toFixed(1) }}</span>
          <span class="avg-count">({{ totalCount() }} review{{ totalCount() === 1 ? '' : 's' }})</span>
        </div>
      }
    </div>
    @if (auth.isLoggedIn()) {
      <button class="btn btn-outline btn-sm" (click)="showForm.set(!showForm())">
        {{ showForm() ? 'Cancel' : 'Write a Review' }}
      </button>
    } @else {
      <a routerLink="/login" class="btn btn-outline btn-sm">Login to Review</a>
    }
  </div>

  @if (showForm()) {
    <form class="review-form" (ngSubmit)="submit()">
      <div class="rating-input">
        @for (n of [1,2,3,4,5]; track n) {
          <span class="i star-pick" [class.filled]="n <= (hoverRating() || form.rating)"
            (mouseenter)="hoverRating.set(n)" (mouseleave)="hoverRating.set(0)"
            (click)="form.rating = n">star</span>
        }
      </div>
      <textarea class="review-textarea" [(ngModel)]="form.comment" name="comment" rows="3"
        placeholder="Share your experience..." maxlength="2000" required></textarea>
      @if (error()) { <div class="review-error">{{ error() }}</div> }
      <button type="submit" class="btn btn-primary btn-sm" [disabled]="submitting()">
        {{ submitting() ? 'Submitting…' : 'Submit Review' }}
      </button>
    </form>
  }

  @if (loading()) {
    <div class="reviews-empty">Loading reviews…</div>
  } @else if (items().length === 0) {
    <div class="reviews-empty">No reviews yet. Be the first to share your experience!</div>
  } @else {
    <div class="reviews-grid">
      @for (r of items(); track r.id) {
        <div class="review-card">
          <div class="stars">{{ starString(r.rating) }}</div>
          <p class="review-text">"{{ r.comment }}"</p>
          <div class="review-meta">
            <div class="avatar sm">{{ r.reviewerName.charAt(0) }}</div>
            <div>
              <div class="review-name">{{ r.reviewerName }}</div>
              @if (r.targetName) { <div class="review-target">{{ r.targetName }}</div> }
            </div>
          </div>
        </div>
      }
    </div>
  }
</section>
  `,
  styles: [`
    .reviews-block { margin-top: 8px; }
    .reviews-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:18px; flex-wrap:wrap; }
    .reviews-title { font-size:1.2rem; font-weight:800; color:var(--c-ink-900); margin:0 0 4px; }
    .reviews-avg { display:flex; align-items:center; gap:6px; }
    .stars { color:#fbbf24; letter-spacing:2px; font-size:.95rem; }
    .avg-num { font-weight:700; color:var(--c-ink-900); }
    .avg-count { color:var(--c-ink-500); font-size:.82rem; }
    .review-form { display:flex; flex-direction:column; gap:10px; background:var(--c-ink-50); border:1px solid var(--c-ink-200); border-radius:12px; padding:16px; margin-bottom:18px; }
    .rating-input { display:flex; gap:4px; }
    .star-pick { cursor:pointer; color:var(--c-ink-300); font-size:1.4rem; transition:color .15s ease; }
    .star-pick.filled { color:#fbbf24; }
    .review-textarea { width:100%; border:1px solid var(--c-ink-200); border-radius:8px; padding:10px; font-family:inherit; font-size:.88rem; resize:vertical; }
    .review-error { color:#dc2626; font-size:.8rem; }
    .reviews-empty { color:var(--c-ink-500); font-size:.88rem; padding:16px 0; }
    .reviews-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:16px; }
    .review-card { background:var(--c-white); border:1px solid var(--c-ink-200); border-radius:14px; padding:18px; }
    .review-text { font-size:.86rem; color:#333; line-height:1.65; margin:8px 0 14px; }
    .review-meta { display:flex; align-items:center; gap:10px; }
    .review-name { font-weight:700; font-size:.85rem; color:var(--c-ink-900); }
    .review-target { font-size:.72rem; color:var(--c-ink-500); }
  `]
})
export class ReviewsComponent implements OnInit {
  @Input({ required: true }) reviewType!: ReviewType;
  @Input() title = '';
  @Input() targetName = '';

  private platform = inject(PlatformService);
  auth = inject(AuthService);

  readonly items = signal<Review[]>([]);
  readonly loading = signal(true);
  readonly showForm = signal(false);
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly hoverRating = signal(0);

  form = { rating: 0, comment: '' };

  avgRating(): number {
    const list = this.items();
    if (list.length === 0) return 0;
    return list.reduce((s, r) => s + r.rating, 0) / list.length;
  }
  totalCount(): number { return this.items().length; }

  starString(rating: number): string {
    const full = Math.round(rating);
    return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.platform.reviews(this.reviewType, { size: 12 }).subscribe({
      next: res => { this.items.set(res.content); this.loading.set(false); },
      error: () => { this.loading.set(false); }
    });
  }

  submit() {
    this.error.set('');
    if (this.form.rating < 1) { this.error.set('Please select a star rating.'); return; }
    if (!this.form.comment.trim()) { this.error.set('Please write a short review.'); return; }
    this.submitting.set(true);
    this.platform.createReview({
      reviewType: this.reviewType,
      targetName: this.targetName || undefined,
      rating: this.form.rating,
      comment: this.form.comment.trim()
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showForm.set(false);
        this.form = { rating: 0, comment: '' };
        this.load();
      },
      error: (e) => {
        this.submitting.set(false);
        this.error.set(e?.error?.message || 'Could not submit review. Please try again.');
      }
    });
  }
}
