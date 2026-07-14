import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { trigger, style, animate, transition, keyframes, animation, useAnimation, state } from '@angular/animations';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PlatformService } from '../../core/services/platform.service';
import { AuthService } from '../../core/services/auth.service';
import { ScrollRevealDirective } from '../../core/directives/scroll-reveal.directive';
import { CounterDirective } from '../../core/directives/counter.directive';
import { GalleryItem, HomeReviewsResponse, Review, GoogleReviewItem } from '../../core/models';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';
import { ReviewsComponent } from '../../shared/reviews/reviews.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ScrollRevealDirective, CounterDirective, MediaUrlPipe, ReviewsComponent],
  animations: [
    trigger('fadeInUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('0.6s ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeInLeft', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-30px)' }),
        animate('0.6s ease-out', style({ opacity: 1, transform: 'translateX(0)' }))
      ])
    ]),
    trigger('fadeInRight', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(30px)' }),
        animate('0.6s ease-out', style({ opacity: 1, transform: 'translateX(0)' }))
      ])
    ]),
    trigger('scaleIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.8)' }),
        animate('0.5s ease-out', style({ opacity: 1, transform: 'scale(1)' }))
      ])
    ]),
    trigger('floatIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(50px) scale(0.9)' }),
        animate('0.8s cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 1, transform: 'translateY(0) scale(1)' }))
      ])
    ]),
    trigger('floatInLeft', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-50px) translateY(30px) scale(0.9)' }),
        animate('0.8s cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 1, transform: 'translateX(0) translateY(0) scale(1)' }))
      ])
    ]),
    trigger('floatInRight', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(50px) translateY(30px) scale(0.9)' }),
        animate('0.8s cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 1, transform: 'translateX(0) translateY(0) scale(1)' }))
      ])
    ]),
    trigger('pulse', [
      transition('* => *', [
        animate('2s ease-in-out', keyframes([
          style({ transform: 'scale(1)', offset: 0 }),
          style({ transform: 'scale(1.05)', offset: 0.5 }),
          style({ transform: 'scale(1)', offset: 1 })
        ]))
      ])
    ]),
    trigger('float', [
      transition('* => *', [
        animate('3s ease-in-out infinite', keyframes([
          style({ transform: 'translateY(0px)', offset: 0 }),
          style({ transform: 'translateY(-20px)', offset: 0.5 }),
          style({ transform: 'translateY(0px)', offset: 1 })
        ]))
      ])
    ]),
    trigger('glow', [
      transition('* => *', [
        animate('2s ease-in-out infinite', keyframes([
          style({ boxShadow: '0 0 5px rgba(24, 106, 220, 0.3)', offset: 0 }),
          style({ boxShadow: '0 0 30px rgba(24, 106, 220, 0.6)', offset: 0.5 }),
          style({ boxShadow: '0 0 5px rgba(24, 106, 220, 0.3)', offset: 1 })
        ]))
      ])
    ]),
    trigger('captionSlide', [
      transition('* => *', [
        style({ opacity: 0, transform: 'translateY(40px)' }),
        animate('0.65s cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
  ],
  template: `
<!-- ── ANNOUNCEMENT BAR ──────────────────────────────────────── -->
@if (s()['announcement.text']) {
  <div class="announce-bar">
    <span class="i xs" style="color:var(--c-accent);">campaign</span>
    {{ s()['announcement.text'] }}
  </div>
}

<!-- ── SCROLL PROGRESS BAR ─────────────────────────────────────── -->
<div class="scroll-progress-track">
  <div class="scroll-progress-fill" [style.width.%]="scrollPercent()"></div>
</div>

<!-- ── HERO CAROUSEL ───────────────────────────────────────────── -->
<section class="hero-carousel-section">

  <div class="carousel-container">
    <div class="carousel-slides" [style.transform]="carouselTransform">
      @if (heroSlides().length > 0) {
        @for (slide of heroSlides(); track slide.id; let i = $index) {
          <div class="carousel-slide">
            @if (slide.mediaType === 'VIDEO') {
              <video [src]="slide.url | mediaUrl" autoplay muted loop playsinline class="hero-video"></video>
            } @else {
              <img [src]="slide.url | mediaUrl" [alt]="slide.title" loading="eager">
            }
            <div class="carousel-caption" [@captionSlide]="carouselIndex()">
              <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(249,115,22,.2);border:1px solid rgba(249,115,22,.4);border-radius:99px;padding:4px 14px;font-size:.72rem;font-weight:700;color:#fb923c;margin-bottom:12px;">
                <span class="i xs">local_offer</span> {{ slide.category }}
              </div>
              <h2>{{ slide.title }}</h2>
              @if (slide.description) { <p>{{ slide.description }}</p> }
              <div class="carousel-buttons">
                <a routerLink="/repairs" class="btn btn-primary">Book Repair</a>
                <a routerLink="/courses" class="btn btn-outline">Explore Courses</a>
              </div>
            </div>
          </div>
        }
      } @else {
        <!-- Fallback static slides when no Hero items in gallery -->
        <div class="carousel-slide">
          <img src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=1920&h=1080&fit=crop" alt="Mobile Repair">
          <div class="carousel-caption">
            <h2>Durwankur Mobile Training Center</h2>
            <p>Professional mobile repair training & quality repair services in Pune</p>
            <div class="carousel-buttons">
              <a routerLink="/repairs" class="btn btn-primary">Book Repair</a>
              <a routerLink="/courses" class="btn btn-outline">Explore Courses</a>
            </div>
          </div>
        </div>
        <div class="carousel-slide">
          <img src="https://images.unsplash.com/photo-1598331668826-20cecc596b86?w=1920&h=1080&fit=crop" alt="Training">
          <div class="carousel-caption">
            <h2>Learn Mobile Repairing</h2>
            <p>Master Android & iPhone repair from screen replacement to chip-level diagnostics</p>
            <div class="carousel-buttons">
              <a routerLink="/courses" class="btn btn-primary">Start Learning</a>
            </div>
          </div>
        </div>
        <div class="carousel-slide">
          <img src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1920&h=1080&fit=crop" alt="Chip Level">
          <div class="carousel-caption">
            <h2>Chip-Level Board Repair</h2>
            <p>Deep dive into motherboard repair, IC replacement and advanced diagnostics</p>
            <div class="carousel-buttons">
              <a routerLink="/courses" class="btn btn-primary">View Course</a>
            </div>
          </div>
        </div>
        <div class="carousel-slide">
          <img src="https://images.unsplash.com/photo-1567581935884-3349723552ca?w=1920&h=1080&fit=crop" alt="iPhone Repair">
          <div class="carousel-caption">
            <h2>iPhone Repair Specialist</h2>
            <p>Comprehensive iPhone repair covering all models from iPhone 7 to iPhone 15 Pro</p>
            <div class="carousel-buttons">
              <a routerLink="/repairs" class="btn btn-primary">Book Service</a>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Navigation Arrows -->
    <button class="carousel-arrow carousel-prev" (click)="prevCarouselSlide()" aria-label="Previous">
      <span class="i">chevron_left</span>
    </button>
    <button class="carousel-arrow carousel-next" (click)="nextCarouselSlide()" aria-label="Next">
      <span class="i">chevron_right</span>
    </button>

    <!-- Dots -->
    <div class="carousel-dots">
      @for (dot of carouselDots(); track dot; let i = $index) {
        <button class="carousel-dot" [class.active]="carouselIndex() === i" (click)="goToCarouselSlide(i)" [attr.aria-label]="'Slide ' + (i+1)"></button>
      }
    </div>

    <!-- Upload hint for admins -->
    @if (isAdmin()) {
      <div class="hero-admin-hint" style="position:absolute;bottom:12px;right:12px;z-index:10;">
        <a routerLink="/admin" [queryParams]="{tab:'gallery'}" style="display:inline-flex;align-items:center;gap:5px;background:rgba(0,0,0,.5);color:rgba(255,255,255,.7);border-radius:8px;padding:5px 10px;font-size:.68rem;text-decoration:none;backdrop-filter:blur(4px);">
          <span class="i xs">edit</span> Manage Hero Images
        </a>
      </div>
    }
  </div>

</section>

<!-- ── FEATURED GALLERY STRIP (from admin — ads, offers, events) ── -->
@if (featuredGallery().length > 0) {
  <section class="featured-strip" appScrollReveal [@floatIn]>
    <div class="wrap">
      <div class="flex items-center gap-3 mb-4">
        <span class="i sm" style="color:var(--c-accent);">local_offer</span>
        <span style="font-weight:700;font-size:.9rem;color:var(--c-ink-900);">Latest from Us</span>
        <a routerLink="/gallery" class="btn btn-ghost btn-sm" style="margin-left:auto;font-size:.75rem;">
          View Gallery <span class="i xs">arrow_forward</span>
        </a>
      </div>
      <div class="featured-scroll">
        @for (item of featuredGallery(); track item.id) {
          <div class="featured-item" (click)="openLightbox(item)" [@floatIn]>
            @if (item.mediaType === 'VIDEO') {
              <video [src]="item.url | mediaUrl" autoplay muted loop playsinline
                style="width:100%;height:100%;object-fit:cover;"></video>
              <div class="featured-play"><span class="i sm">play_circle</span></div>
            } @else {
              <img [src]="item.url | mediaUrl" [alt]="item.title" loading="lazy"
                style="width:100%;height:100%;object-fit:cover;">
            }
            <div class="featured-label">{{ item.title }}</div>
          </div>
        }
      </div>
    </div>
  </section>
}

<!-- ── SERVICES ───────────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:linear-gradient(135deg,#f0f9ff 0%,#e0e7ff 50%,#f0f9ff 100%);">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-circle-light c2"></div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="section-head" appScrollReveal [@floatIn]>
      <div class="badge badge-brand" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;box-shadow:0 4px 15px rgba(24,106,220,.3);">Our Services</div>
      <h2 class="display-lg" style="color:#1a1a2e;">Everything Mobile, Under One Roof</h2>
      <p class="text-muted" style="max-width:500px;margin:0 auto;line-height:1.7;color:#666;">From repairs to training to spare parts — we've built a complete mobile technology ecosystem.</p>
    </div>
    <div [class]="(s()['liveclass.android.url'] || s()['liveclass.ios.url'] || s()['liveclass.web.url']) ? 'grid-4' : 'grid-3'" style="gap:24px;">
      @for (svc of services; track svc.title; let i = $index) {
        <div class="service-card" [class]="'d-'+(i+1)" appScrollReveal [@floatIn] [style.animation-delay]="(i*0.12)+'s'" style="background:rgba(255,255,255,0.8);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.5);border-radius:20px;padding:28px;transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 8px 32px rgba(24,106,220,.1);position:relative;overflow:hidden;">
          <div [style.background]="'linear-gradient(135deg,'+(i % 3 === 0 ? '#186adc,#7c3aed' : i % 3 === 1 ? '#7c3aed,#ec4899' : '#059669,#186adc')+')'" style="position:absolute;top:0;left:0;right:0;height:4px;"></div>
          <div class="service-icon" [class]="svc.iconClass" style="background:linear-gradient(135deg,#186adc,#7c3aed);box-shadow:0 8px 25px rgba(24,106,220,.35);transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);position:relative;z-index:1;animation:iconFloat 3s ease-in-out infinite;">
            <span class="i lg" style="color:#fff;">{{ svc.icon }}</span>
          </div>
          <h3 class="service-title" style="color:#1a1a2e;position:relative;z-index:1;">{{ svc.title }}</h3>
          <p class="service-desc" style="color:#666;position:relative;z-index:1;">{{ svc.desc }}</p>
          <a [routerLink]="svc.link" class="service-link" style="color:#186adc;font-weight:600;transition:all 0.3s ease;position:relative;z-index:1;">
            {{ svc.cta }} <span class="i xs">arrow_forward</span>
          </a>
          <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:linear-gradient(45deg,transparent,rgba(255,255,255,0.3),transparent);transform:rotate(45deg);animation:cardShimmer 3s infinite;pointer-events:none;"></div>
        </div>
      }

      @if (s()['liveclass.android.url'] || s()['liveclass.ios.url'] || s()['liveclass.web.url']) {
        <div class="service-card d-4" appScrollReveal [@floatIn] style="animation-delay:0.36s;background:rgba(255,255,255,0.8);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.5);border-radius:20px;padding:28px;transition:all 0.5s cubic-bezier(0.34,1.56,0.64,1);box-shadow:0 8px 32px rgba(220,38,38,.1);position:relative;overflow:hidden;">
          <div style="position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(135deg,#dc2626,#f59e0b);"></div>
          <div class="service-icon" style="background:linear-gradient(135deg,#dc2626,#f59e0b);box-shadow:0 8px 25px rgba(220,38,38,.35);transition:all 0.5s cubic-bezier(0.34,1.56,0.64,1);position:relative;z-index:1;animation:iconFloat 3s ease-in-out 0.5s infinite;">
            <span class="i lg" style="color:#fff;">live_tv</span>
          </div>
          <h3 class="service-title" style="color:#1a1a2e;position:relative;z-index:1;">{{ s()['liveclass.title'] || 'Live Classes Online' }}</h3>
          <p class="service-desc" style="color:#666;position:relative;z-index:1;">{{ s()['liveclass.subtitle'] || 'Join live training sessions, recorded lessons and doubt-clearing sessions from your phone.' }}</p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;position:relative;z-index:1;">
            @if (s()['liveclass.android.url']) {
              <a [href]="s()['liveclass.android.url']" target="_blank" rel="noopener"
                style="display:flex;align-items:center;gap:8px;padding:8px 14px;background:#0f172a;color:#fff;border-radius:10px;text-decoration:none;font-size:.8rem;transition:opacity .2s;">
                <span class="material-symbols-rounded" style="font-size:1.2rem;">android</span>
                <div>
                  <div style="font-size:.65rem;opacity:.7;line-height:1;">GET IT ON</div>
                  <div style="font-weight:700;line-height:1.2;">{{ s()['liveclass.android.label'] || 'Google Play' }}</div>
                </div>
              </a>
            }
            @if (s()['liveclass.ios.url']) {
              <a [href]="s()['liveclass.ios.url']" target="_blank" rel="noopener"
                style="display:flex;align-items:center;gap:8px;padding:8px 14px;background:#0f172a;color:#fff;border-radius:10px;text-decoration:none;font-size:.8rem;transition:opacity .2s;">
                <span class="material-symbols-rounded" style="font-size:1.2rem;">apple</span>
                <div>
                  <div style="font-size:.65rem;opacity:.7;line-height:1;">DOWNLOAD ON THE</div>
                  <div style="font-weight:700;line-height:1.2;">{{ s()['liveclass.ios.label'] || 'App Store' }}</div>
                </div>
              </a>
            }
            @if (s()['liveclass.web.url'] && !s()['liveclass.android.url'] && !s()['liveclass.ios.url']) {
              <a [href]="s()['liveclass.web.url']" target="_blank" rel="noopener" class="service-link" style="color:#dc2626;font-weight:600;margin-top:6px;">
                Open Web App <span class="i xs">open_in_new</span>
              </a>
            }
          </div>
          <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:linear-gradient(45deg,transparent,rgba(255,255,255,0.3),transparent);transform:rotate(45deg);animation:cardShimmer 3s infinite;pointer-events:none;"></div>
        </div>
      }
    </div>
  </div>
</section>

<!-- ── HOW IT WORKS ───────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:linear-gradient(180deg,#f8fafc 0%,#f1f5f9 100%);">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-circle-light c2"></div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="section-head" appScrollReveal [@floatIn]>
      <div class="badge badge-brand" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;box-shadow:0 4px 15px rgba(24,106,220,.3);">Simple Process</div>
      <h2 class="display-lg" style="color:#1a1a2e;">Repair in 4 Easy Steps</h2>
      <p class="text-muted" style="max-width:500px;margin:0 auto;line-height:1.7;color:#666;">From diagnosis to delivery, we make the repair process seamless and transparent.</p>
    </div>
    
    <!-- Timeline Container -->
    <div class="timeline-container" style="position:relative;padding:40px 0;">
      <!-- Timeline Line -->
      <div class="timeline-line" style="position:absolute;top:50%;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,#186adc 20%,#7c3aed 50%,#186adc 80%,transparent);transform:translateY(-50%);z-index:0;"></div>
      
      <div class="steps-grid-modern" style="display:grid;grid-template-columns:repeat(4,1fr);gap:32px;position:relative;z-index:1;">
        @for (step of steps; track step.title; let i = $index) {
          <div class="step-card-modern" appScrollReveal [@floatIn] style="background:rgba(255,255,255,0.9);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.8);border-radius:24px;padding:32px 24px;transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 4px 20px rgba(0,0,0,0.08);position:relative;text-align:center;">
            <!-- Number Circle with Glow -->
            <div class="step-num-wrapper" style="position:relative;width:64px;margin:0 auto 20px;"><div class="step-pulse-ring"></div><div class="step-num-modern" style="width:64px;height:64px;background:linear-gradient(135deg,#186adc,#7c3aed);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;color:#fff;box-shadow:0 8px 30px rgba(24,106,220,.4),0 0 0 4px rgba(24,106,220,.1);transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);position:relative;z-index:2;">
              {{ i + 1 }}
            </div>
            </div><!-- /step-num-wrapper -->
            <!-- Glow Effect -->
            <div class="step-glow" style="position:absolute;top:32px;left:50%;transform:translateX(-50%);width:64px;height:64px;background:linear-gradient(135deg,#186adc,#7c3aed);border-radius:50%;filter:blur(20px);opacity:0.4;transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);"></div>
            
            <h4 class="step-title-modern" style="font-size:1.1rem;font-weight:700;color:#1a1a2e;margin-bottom:12px;position:relative;z-index:2;">{{ step.title }}</h4>
            <p class="step-desc-modern" style="font-size:0.9rem;line-height:1.6;color:#666;position:relative;z-index:2;">{{ step.desc }}</p>
          </div>
        }
      </div>
    </div>
  </div>
</section>

<!-- ── WHY CHOOSE US ──────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:#fff;">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-circle-light c2"></div>
    <div class="floating-icon-light icon2">
      <span class="i" style="color:#fff;">verified</span>
    </div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="wcu-grid">
      <div appScrollReveal [@floatInLeft]>
        <div class="badge badge-brand mb-3" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;">Why Choose Us</div>
        <h2 class="display-lg mb-4" style="color:#1a1a2e;">{{ s()['whychoose.title'] || 'Trusted by 5,000+ Customers' }}</h2>
        <p class="text-muted mb-6" style="line-height:1.75;color:#666;">{{ s()['whychoose.subtitle'] || 'We combine technical expertise with fast service and transparent pricing. Your device is safe with us.' }}</p>
        <div style="display:flex;flex-direction:column;gap:14px;">
          @for (r of reasons; track r.title; let i = $index) {
            <div class="reason-row animate-right" appScrollReveal [@floatIn] [class]="i % 2 === 0 ? ' glass-card' : ''" style="background:#fff;border:2px solid #e5e7eb;border-radius:12px;padding:16px;transition:all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 4px 6px rgba(0,0,0,0.07);animation-delay: calc(0.1s * i);">
              <div class="reason-icon" style="background:linear-gradient(135deg,#186adc,#7c3aed);transition:all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);"><span class="i sm" style="color:#fff;">{{ r.icon }}</span></div>
              <div>
                <div style="font-weight:700;font-size:.9rem;" class="gradient-text-violet">{{ r.title }}</div>
                <div class="text-sm text-muted mt-1" style="color:#666;">{{ r.desc }}</div>
              </div>
            </div>
          }
        </div>
      </div>
      <div class="wcu-stats-grid" appScrollReveal [@floatInRight]>
        @for (card of whyCards; track card.label; let i = $index) {
          <div class="wcu-stat-card card-hover animate-right" [@floatIn] [class]="i % 2 === 0 ? ' floating-card' : ''" [style.background]="'linear-gradient(135deg,'+(i % 3 === 0 ? '#186adc,#7c3aed' : i % 3 === 1 ? '#7c3aed,#ec4899' : '#059669,#186adc')+')'" style="border-radius:16px;padding:24px;transition:all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 4px 6px rgba(0,0,0,0.07);position:relative;overflow:hidden;animation-delay: calc(0.15s * i);">
            <div class="wcu-stat-emoji" style="position:relative;z-index:1;">{{ card.emoji }}</div>
            <div class="wcu-stat-num" style="color:#fff;position:relative;z-index:1;" appCounter [target]="card.divBy===1000 ? card.target/1000 : card.target"
              [decimals]="card.decimals||0" [suffix]="card.suffix">0</div>
            <div class="wcu-stat-label" style="color:rgba(255,255,255,0.9);position:relative;z-index:1;">{{ card.label }}</div>
            <!-- Shimmer Effect -->
            <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:linear-gradient(45deg,transparent,rgba(255,255,255,0.2),transparent);transform:rotate(45deg);animation:cardShimmer 3s infinite;pointer-events:none;"></div>
          </div>
        }
      </div>
    </div>
  </div>
</section>

<!-- ── COURSES PREVIEW ────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:linear-gradient(135deg,#f8fafc 0%,#e0e7ff 50%,#f8fafc 100%);">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-circle-light c2"></div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="flex justify-between items-end mb-8 stack-mobile gap-4" appScrollReveal [@floatIn]>
      <div>
        <div class="badge badge-violet mb-3" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;box-shadow:0 4px 15px rgba(24,106,220,.3);">Training Programs</div>
        <h2 class="display-lg gradient-text">Start Your Tech Career</h2>
      </div>
      <a routerLink="/courses" class="btn btn-outline btn-sm shrink-0" style="border-color:#186adc;color:#186adc;background:rgba(255,255,255,0.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 15px rgba(24,106,220,.15);">All Courses <span class="i xs">arrow_forward</span></a>
    </div>
    <div class="grid-3" style="gap:24px;">
      @for (c of coursePreviews; track c.title; let i = $index) {
        <div class="course-card-modern" appScrollReveal [@floatIn] [style.animation-delay]="(i*0.15)+'s'" [class]="i % 2 === 0 ? ' floating-card' : ''" style="background:rgba(255,255,255,0.9);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.6);border-radius:24px;padding:32px;transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 8px 30px rgba(0,0,0,0.08);position:relative;overflow:hidden;">
          <!-- Gradient Background Effect -->
          <div [style.background]="'linear-gradient(135deg,'+(i % 3 === 0 ? '#186adc,#7c3aed' : i % 3 === 1 ? '#7c3aed,#ec4899' : '#059669,#186adc')+')'" style="position:absolute;top:0;left:0;right:0;height:5px;"></div>
          <!-- Glow Effect -->
          <div [style.background]="'linear-gradient(135deg,'+(i % 3 === 0 ? '#186adc,#7c3aed' : i % 3 === 1 ? '#7c3aed,#ec4899' : '#059669,#186adc')+')'" style="position:absolute;top:-30px;left:-30px;right:-30px;bottom:-30px;filter:blur(40px);opacity:0.15;transition:opacity 0.5s ease;"></div>
          <!-- Icon with Glow -->
          <div style="width:64px;height:64px;background:linear-gradient(135deg,#186adc,#7c3aed);border-radius:20px;display:flex;align-items:center;justify-content:center;margin-bottom:24px;box-shadow:0 12px 35px rgba(24,106,220,.4),0 0 0 4px rgba(24,106,220,.1);transition:all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);position:relative;z-index:1;">
            <span class="i" style="color:#fff;font-size:2rem;">{{ c.icon }}</span>
          </div>
          <!-- Badge -->
          <span class="badge mb-3" style="background:linear-gradient(135deg,rgba(24,106,220,0.15),rgba(124,58,237,0.15));color:#186adc;font-weight:600;font-size:0.8rem;padding:8px 16px;border-radius:20px;box-shadow:0 2px 10px rgba(24,106,220,.15);position:relative;z-index:1;">{{ c.badge }}</span>
          <!-- Title -->
          <h3 style="font-weight:700;font-size:1.15rem;margin-bottom:12px;color:#1a1a2e;position:relative;z-index:1;">{{ c.title }}</h3>
          <!-- Description -->
          <p class="text-sm text-muted mb-6" style="line-height:1.7;color:#666;position:relative;z-index:1;">{{ c.desc }}</p>
          <!-- Price and Button -->
          <div class="flex justify-between items-center" style="position:relative;z-index:1;">
            <div>
              <div style="font-size:1.75rem;font-weight:900;color:#1a1a2e;">₹{{ c.price }}</div>
              <div class="text-xs text-muted" style="color:#888;">Booking: ₹{{ c.booking }}</div>
            </div>
            <a routerLink="/courses" class="btn btn-primary btn-sm" style="background:linear-gradient(135deg,#186adc,#7c3aed);border:none;transition:all 0.3s ease;padding:12px 28px;border-radius:14px;box-shadow:0 6px 20px rgba(24,106,220,.35);">Enroll</a>
          </div>
          <!-- Shimmer Effect -->
          <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:linear-gradient(45deg,transparent,rgba(255,255,255,0.5),transparent);transform:rotate(45deg);animation:cardShimmer 4s infinite;pointer-events:none;opacity:0;transition:opacity 0.3s ease;"></div>
          <!-- Floating Particles -->
          <div style="position:absolute;top:20%;right:20%;width:8px;height:8px;background:#186adc;border-radius:50%;opacity:0.3;animation:particleFloat 3s ease-in-out infinite;"></div>
          <div style="position:absolute;bottom:30%;left:15%;width:6px;height:6px;background:#7c3aed;border-radius:50%;opacity:0.3;animation:particleFloat 4s ease-in-out infinite 1s;"></div>
        </div>
      }
    </div>
  </div>
</section>

<!-- ── REVIEWS (Site + Google, combined) ──────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:#fff;">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-icon-light icon4">
      <span class="i">star</span>
    </div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="section-head" appScrollReveal [@floatIn]>
      <div class="badge badge-brand" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;">Reviews</div>
      <h2 class="display-lg" style="color:#1a1a2e;">What Our Customers Say</h2>
      @if (reviewsSummary()?.combinedCount) {
        <div class="reviews-combined-rating">
          <span class="stars">{{ starString(reviewsSummary()!.combinedAverage) }}</span>
          <span class="reviews-combined-num">{{ reviewsSummary()!.combinedAverage.toFixed(1) }}</span>
          <span class="reviews-combined-count">from {{ reviewsSummary()!.combinedCount }} review{{ reviewsSummary()!.combinedCount===1 ? '' : 's' }} (site + Google)</span>
        </div>
      }
    </div>

    @if (homeGoogle()?.configured) {
      <div class="google-rating-strip" appScrollReveal [@floatIn]>
        <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" alt="Google" class="google-g-icon">
        <div>
          <div class="google-rating-num">{{ homeGoogle()!.rating.toFixed(1) }} <span class="stars">{{ starString(homeGoogle()!.rating) }}</span></div>
          <div class="google-rating-sub">{{ homeGoogle()!.totalReviews }} Google reviews{{ homeGoogle()!.placeName ? ' · ' + homeGoogle()!.placeName : '' }}</div>
        </div>
        @if (homeGoogle()!.googleMapsUrl) {
          <a [href]="homeGoogle()!.googleMapsUrl" target="_blank" class="btn btn-outline btn-sm" style="margin-left:auto;">
            View on Google <span class="i xs">open_in_new</span>
          </a>
        }
      </div>
    }

    <div class="grid-3" style="gap:20px;">
      @for (t of combinedHomeReviews(); track t.id) {
        <div class="testimonial-card card-hover anim-up" appScrollReveal [@floatIn]>
          @if (t.source === 'GOOGLE') {
            <div class="testimonial-source-badge">
              <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" alt="Google">
            </div>
          }
          <div class="stars mb-3">{{ starString(t.rating) }}</div>
          <p style="font-size:.9rem;line-height:1.75;color:#333;margin-bottom:16px;">"{{ t.comment }}"</p>
          <div class="flex items-center gap-3">
            <div class="avatar sm" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;">{{ t.reviewerName.charAt(0) }}</div>
            <div>
              <div style="font-weight:700;font-size:.875rem;" class="gradient-text-orange">{{ t.reviewerName }}</div>
              @if (t.targetName) { <div class="text-xs text-muted" style="color:#666;">{{ t.targetName }}</div> }
            </div>
          </div>
        </div>
      } @empty {
        <div class="reviews-empty-home">Reviews are loading — check back soon, or be the first to leave one on a course, repair, or product page!</div>
      }
    </div>
  </div>
</section>

<!-- ── VISIT US / GOOGLE MAP LOCATION ──────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:linear-gradient(180deg,#f8fafc 0%,#f1f5f9 100%);">
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="section-head" appScrollReveal [@floatIn]>
      <div class="badge badge-brand" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;">Find Us</div>
      <h2 class="display-lg" style="color:#1a1a2e;">Visit Our Shop</h2>
      <p class="text-muted" style="max-width:480px;margin:0 auto;line-height:1.7;color:#666;">Drop by for repairs, training enrollment, or to browse spare parts in person.</p>
    </div>
    @if (mapEmbedUrl()) {
      <div class="map-embed-wrap" appScrollReveal [@floatIn]>
        <iframe [src]="mapEmbedUrl()" width="100%" height="420" style="border:0;" allowfullscreen loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"></iframe>
      </div>
    } @else {
      <div class="map-embed-placeholder" appScrollReveal [@floatIn]>
        <span class="i lg">location_on</span>
        <p>Shop location will appear here once configured.</p>
      </div>
    }
  </div>
</section>

<!-- ── GALLERY PREVIEW ────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:#fff;">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c2"></div>
    <div class="floating-circle-light c3"></div>
    <div class="floating-icon-light icon5">
      <span class="i">photo_library</span>
    </div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="flex justify-between items-end mb-6 stack-mobile gap-4" appScrollReveal [@floatIn]>
      <div>
        <div class="badge badge-brand mb-2" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;">Gallery</div>
        <h2 class="display-lg" style="color:#1a1a2e;">Our Work in Pictures</h2>
        <p class="text-muted" style="max-width:400px;margin-top:6px;line-height:1.6;color:#666;">Repairs, training sessions, student achievements and product collections.</p>
      </div>
      <a routerLink="/gallery" class="btn btn-outline btn-sm shrink-0" style="border-color:#186adc;color:#186adc;">View All <span class="i xs">arrow_forward</span></a>
    </div>
    <div class="gallery-mosaic">
      @for (item of galleryPreview; track item.label; let i = $index) {
        <a routerLink="/gallery" [class]="'gallery-mosaic-item gm-'+(i+1) + (i % 2 === 0 ? ' fade-in-out' : '')" style="text-decoration:none;" appScrollReveal [@floatIn] style="background:#fff;border:2px solid #e5e7eb;border-radius:16px;overflow:hidden;transition:all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 4px 6px rgba(0,0,0,0.07);">
          <div [style.background]="'linear-gradient(135deg,'+item.bg1+','+item.bg2+')'"
            style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;transition:transform .35s ease;">
            <span class="i xl" style="color:rgba(255,255,255,.85);font-size:2.8rem;">{{ item.icon }}</span>
            <span style="font-weight:700;color:#fff;font-size:.85rem;" class="gradient-text">{{ item.label }}</span>
          </div>
          <div style="position:absolute;inset:0;background:rgba(0,0,0,.3);opacity:0;transition:opacity .25s ease;display:flex;align-items:center;justify-content:center;" class="mosaic-hover">
            <span class="i md" style="color:#fff;">open_in_full</span>
          </div>
        </a>
      }
    </div>
  </div>
</section>


<!-- ══════════════════════════════════════════════════════════════════
     📱  MOBILE REPAIR  —  Animated phone teardown visual
═══════════════════════════════════════════════════════════════════ -->
<section class="section repair-showcase-section" style="background:linear-gradient(160deg,#0a1628 0%,#0d2045 55%,#0f1f42 100%);overflow:hidden;position:relative;">

  <!-- animated star-field dots -->
  <div class="repair-starfield" aria-hidden="true">
    @for (s of repairStars; track s) {
      <div class="repair-star" [style]="s"></div>
    }
  </div>

  <div class="wrap" style="position:relative;z-index:2;">
    <div class="repair-showcase-grid">

      <!-- LEFT: animated phone with floating parts -->
      <div class="repair-phone-scene" appScrollReveal>
        <!-- phone body -->
        <div class="rph-body">
          <div class="rph-screen">
            <div class="rph-screen-inner">
              <div class="rph-notch"></div>
              <!-- "scanning" progress bar -->
              <div class="rph-scan-line"></div>
              <div class="rph-scan-result">
                <span class="i xs" style="color:#4ade80;">check_circle</span>
                <span style="color:#4ade80;font-size:.6rem;font-weight:700;">Diagnosis Complete</span>
              </div>
              <div class="rph-battery-row">
                <span class="i" style="font-size:.75rem;color:#60a5fa;">battery_charging_full</span>
                <div class="rph-battery-bar"><div class="rph-battery-fill"></div></div>
              </div>
            </div>
          </div>
        </div>

        <!-- floating repair part chips -->
        <div class="rph-part rph-part-1">
          <span class="i xs">battery_full</span> Battery
        </div>
        <div class="rph-part rph-part-2">
          <span class="i xs">memory</span> Board
        </div>
        <div class="rph-part rph-part-3">
          <span class="i xs">camera</span> Camera
        </div>
        <div class="rph-part rph-part-4">
          <span class="i xs">display_settings</span> Screen
        </div>
        <div class="rph-part rph-part-5">
          <span class="i xs">speaker</span> Speaker
        </div>

        <!-- orbiting dots -->
        <div class="rph-orbit">
          <div class="rph-orbit-dot"></div>
        </div>
        <div class="rph-orbit rph-orbit-2">
          <div class="rph-orbit-dot" style="background:#a78bfa;"></div>
        </div>
      </div>

      <!-- RIGHT: repair highlights -->
      <div appScrollReveal style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <div class="badge-dark-pill mb-3">Mobile Repair</div>
          <h2 class="display-lg" style="color:#fff;margin-bottom:12px;">
            Precision Repair,<br><span class="txt-glow-blue">Every Component</span>
          </h2>
          <p style="color:rgba(255,255,255,.55);line-height:1.75;max-width:420px;">
            From cracked screens to chip-level board surgery — our certified technicians handle it all with surgical precision and genuine parts.
          </p>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          @for (spec of repairSpecs; track spec.label; let i = $index) {
            <div class="repair-spec-card" [style.animation-delay]="(i*0.1)+'s'">
              <div class="repair-spec-icon">
                <span class="i xs">{{ spec.icon }}</span>
              </div>
              <div>
                <div class="repair-spec-val">{{ spec.val }}</div>
                <div class="repair-spec-label">{{ spec.label }}</div>
              </div>
            </div>
          }
        </div>

        <!-- live ticker -->
        <div class="repair-ticker">
          <span class="repair-ticker-dot"></span>
          <div class="repair-ticker-track">
            @for (t of repairTicker; track t; let i = $index) {
              <span class="repair-ticker-item" [style.animation-delay]="(i*2.5)+'s'">{{ t }}</span>
            }
          </div>
        </div>

        <a routerLink="/repairs" class="btn repair-cta-btn">
          <span class="i sm">build_circle</span> Book a Repair Now
          <span class="repair-cta-arrow">→</span>
        </a>
      </div>

    </div>
  </div>
</section>

<!-- ══════════════════════════════════════════════════════════════════
     🎓  TRAINING  —  Animated circuit-board / skill-tree visual
═══════════════════════════════════════════════════════════════════ -->
<section class="section training-showcase-section" style="background:linear-gradient(135deg,#faf5ff 0%,#ede9fe 50%,#faf5ff 100%);overflow:hidden;position:relative;">

  <!-- circuit grid background -->
  <div class="training-circuit-bg" aria-hidden="true"></div>

  <div class="wrap" style="position:relative;z-index:2;">
    <div class="training-showcase-grid">

      <!-- LEFT: content -->
      <div appScrollReveal style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <div class="badge-violet-pill mb-3">Training Programs</div>
          <h2 class="display-lg" style="color:#1a1a2e;margin-bottom:12px;">
            Learn, Certify,<br><span class="txt-glow-violet">Launch Your Career</span>
          </h2>
          <p style="color:#555;line-height:1.75;max-width:420px;">
            Industry-recognised certification programs taught by working technicians. Go from zero to job-ready in weeks, not years.
          </p>
        </div>

        <!-- animated skill progress bars -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          @for (skill of trainingSkills; track skill.name; let i = $index) {
            <div class="skill-bar-row" [style.animation-delay]="(i*0.15)+'s'" appScrollReveal>
              <div class="skill-bar-header">
                <span class="skill-bar-name">
                  <span class="i xs" style="color:#7c3aed;">{{ skill.icon }}</span>
                  {{ skill.name }}
                </span>
                <span class="skill-bar-pct">{{ skill.pct }}%</span>
              </div>
              <div class="skill-bar-track">
                <div class="skill-bar-fill" [style.width]="skill.pct+'%'" [style.animation-delay]="(0.5 + i*0.2)+'s'"></div>
              </div>
            </div>
          }
        </div>

        <!-- student milestone badges -->
        <div class="training-badges-row">
          @for (b of trainingBadges; track b.label) {
            <div class="training-badge-chip">
              <span style="font-size:1.1rem;">{{ b.emoji }}</span>
              <span>{{ b.label }}</span>
            </div>
          }
        </div>

        <a routerLink="/courses" class="btn training-cta-btn">
          <span class="i sm">school</span> Explore All Courses
          <span class="training-cta-arrow">→</span>
        </a>
      </div>

      <!-- RIGHT: floating certificate + skill nodes -->
      <div class="training-visual" appScrollReveal>

        <!-- certificate card -->
        <div class="cert-card">
          <div class="cert-header">
            <span class="i" style="color:#7c3aed;font-size:1.5rem;">workspace_premium</span>
            <div>
              <div style="font-weight:800;font-size:.85rem;color:#1a1a2e;">Completion Certificate</div>
              <div style="font-size:.7rem;color:#888;">Durwankur Training Institute</div>
            </div>
          </div>
          <div class="cert-body">
            <div class="cert-seal">
              <span class="i" style="color:#7c3aed;">verified</span>
            </div>
            <div style="font-size:.8rem;color:#444;text-align:center;">
              <div style="font-weight:700;color:#1a1a2e;font-size:.95rem;">Mobile Repair Expert</div>
              <div style="color:#888;margin-top:4px;">Industry Certified · 2024</div>
            </div>
          </div>
          <div class="cert-footer">
            <div class="cert-stars">★★★★★</div>
            <div style="font-size:.65rem;color:#888;">Industry Recognised</div>
          </div>
        </div>

        <!-- floating skill nodes -->
        <div class="skill-node sn-1">
          <span class="i sm">phone_android</span>
          <span>Android</span>
        </div>
        <div class="skill-node sn-2">
          <span class="i sm">phone_iphone</span>
          <span>iPhone</span>
        </div>
        <div class="skill-node sn-3">
          <span class="i sm">memory</span>
          <span>Chip Level</span>
        </div>
        <div class="skill-node sn-4">
          <span class="i sm">electrical_services</span>
          <span>PCB Repair</span>
        </div>

        <!-- connecting line SVG -->
        <svg class="skill-lines" viewBox="0 0 300 300" fill="none">
          <circle cx="150" cy="150" r="90" stroke="url(#vg)" stroke-width="1" stroke-dasharray="6 6" opacity=".4"/>
          <circle cx="150" cy="150" r="55"  stroke="url(#vg)" stroke-width="1" stroke-dasharray="4 8" opacity=".25"/>
          <defs>
            <linearGradient id="vg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#7c3aed"/>
              <stop offset="100%" stop-color="#ec4899"/>
            </linearGradient>
          </defs>
        </svg>

      </div>
    </div>
  </div>
</section>

<!-- ══════════════════════════════════════════════════════════════════
     🛒  PRODUCTS  —  Animated parts showcase with floating cards
═══════════════════════════════════════════════════════════════════ -->
<section class="section products-showcase-section" style="background:linear-gradient(160deg,#f0fdf4 0%,#dcfce7 40%,#f0fdf4 100%);overflow:hidden;position:relative;">

  <!-- animated dots grid bg -->
  <div class="products-dots-bg" aria-hidden="true"></div>

  <div class="wrap" style="position:relative;z-index:2;">

    <div class="section-head" appScrollReveal>
      <div class="badge-green-pill mb-3">Spare Parts Shop</div>
      <h2 class="display-lg" style="color:#1a1a2e;">
        Quality Parts,<br><span class="txt-glow-green">Pan-India Delivery</span>
      </h2>
      <p style="color:#555;max-width:520px;margin:0 auto;line-height:1.75;">
        Every part tested and certified before it leaves our warehouse. Screens, batteries, flex cables, ICs and advanced tools — all in one place.
      </p>
    </div>

    <!-- animated product category cards -->
    <div class="products-cards-row">
      @for (p of productCategories; track p.name; let i = $index) {
        <div class="product-cat-card" [style.animation-delay]="(i*0.1)+'s'" appScrollReveal>
          <!-- animated background blob -->
          <div class="product-cat-blob" [style.background]="'linear-gradient(135deg,'+p.c1+','+p.c2+')'"></div>
          <div class="product-cat-icon" [style.color]="p.c1">
            <span class="i">{{ p.icon }}</span>
          </div>
          <div class="product-cat-name">{{ p.name }}</div>
          <div class="product-cat-count">{{ p.count }} variants</div>
          <!-- hover reveal -->
          <div class="product-cat-hover-bar" [style.background]="'linear-gradient(90deg,'+p.c1+','+p.c2+')'"></div>
        </div>
      }
    </div>

    <!-- delivery strip -->
    <div class="products-delivery-strip" appScrollReveal>
      @for (d of deliveryFeatures; track d.label) {
        <div class="delivery-feature">
          <div class="delivery-icon">
            <span class="i sm">{{ d.icon }}</span>
          </div>
          <div>
            <div class="delivery-label">{{ d.label }}</div>
            <div class="delivery-sub">{{ d.sub }}</div>
          </div>
        </div>
      }
    </div>

    <div class="text-center mt-8" appScrollReveal>
      <a routerLink="/products" class="btn products-cta-btn">
        <span class="i sm">storefront</span> Browse All Parts
        <span class="products-cta-arrow">→</span>
      </a>
    </div>

  </div>
</section>

<!-- ── FAQ ───────────────────────────────────────────────────── -->
<section class="section" style="position:relative;overflow:hidden;background:linear-gradient(135deg,#f8fafc 0%,#e0e7ff 50%,#f8fafc 100%);">
  <!-- Animated Background -->
  <div class="section-bg">
    <div class="floating-circle-light c1"></div>
    <div class="floating-circle-light c2"></div>
    <div class="floating-circle-light c3"></div>
  </div>

  <div class="wrap" style="position:relative;z-index:1;">
    <div class="section-head" appScrollReveal [@floatIn]>
      <div class="badge badge-brand" style="background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;box-shadow:0 4px 15px rgba(24,106,220,.3);">FAQ</div>
      <h2 class="display-lg gradient-text">Frequently Asked Questions</h2>
      <p class="text-muted" style="max-width:480px;margin:0 auto;line-height:1.7;color:#666;">Everything you need to know about repairs, training and accessories.</p>
    </div>
    <div style="max-width:740px;margin:0 auto;">
      @for (item of faqs; track item.q; let i = $index) {
        <div class="faq-item-modern" [class.open]="openFaq === i" appScrollReveal [@floatIn] style="background:rgba(255,255,255,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.6);border-radius:16px;margin-bottom:16px;transition:all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow:0 4px 20px rgba(0,0,0,0.06);position:relative;overflow:hidden;">
          <!-- Gradient Border Top -->
          <div [style.background]="'linear-gradient(90deg,'+(i % 3 === 0 ? '#186adc,#7c3aed' : i % 3 === 1 ? '#7c3aed,#ec4899' : '#059669,#186adc')+')'" style="position:absolute;top:0;left:0;right:0;height:3px;opacity:0;transition:opacity 0.3s ease;"></div>
          <button class="faq-q-modern" (click)="openFaq = openFaq === i ? -1 : i" style="width:100%;padding:20px 24px;background:none;border:none;text-align:left;font-size:1rem;font-weight:600;color:#1a1a2e;display:flex;justify-content:space-between;align-items:center;gap:16px;transition:all 0.3s ease;position:relative;z-index:1;">
            <span style="flex:1;">{{ item.q }}</span>
            <span class="i sm faq-icon-modern" style="color:#186adc;transition:transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">expand_more</span>
          </button>
          <div class="faq-a-modern" style="padding:0 24px;color:#666;line-height:1.7;font-size:0.95rem;max-height:0;overflow:hidden;transition:max-height 0.4s cubic-bezier(0.34, 1.56, 0.64, 1),padding 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);position:relative;z-index:1;">
            {{ item.a }}
          </div>
          <!-- Shimmer Effect -->
          <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:linear-gradient(45deg,transparent,rgba(255,255,255,0.4),transparent);transform:rotate(45deg);animation:cardShimmer 4s infinite;pointer-events:none;opacity:0;transition:opacity 0.3s ease;"></div>
        </div>
      }
    </div>
    <div class="text-center mt-8" appScrollReveal [@floatIn]>
      <a routerLink="/contact" class="btn btn-outline btn-sm" style="border-color:#186adc;color:#186adc;background:rgba(255,255,255,0.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 15px rgba(24,106,220,.15);"><span class="i xs">chat</span> Still have questions? Contact us</a>
    </div>
  </div>
</section>

<!-- ── LIVE CLASS APP LINKS ──────────────────────────────────── -->
@if (s()['liveclass.android.url'] || s()['liveclass.ios.url'] || s()['liveclass.web.url']) {
<section class="section" style="background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 50%,#1e3a5f 100%);padding:72px 0;" appScrollReveal [@floatIn]>
  <div class="wrap">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center;">
      <div>
        <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);border-radius:20px;padding:6px 14px;margin-bottom:20px;">
          <span class="material-symbols-rounded" style="font-size:1rem;color:#818cf8;">live_tv</span>
          <span style="font-size:.75rem;font-weight:700;color:#a5b4fc;letter-spacing:.05em;text-transform:uppercase;">Live Learning</span>
        </div>
        <h2 style="color:#fff;font-size:clamp(1.6rem,3vw,2.2rem);font-weight:900;line-height:1.2;margin:0 0 16px;">
          {{ s()['liveclass.title'] || 'Join Live Classes Online' }}
        </h2>
        <p style="color:rgba(255,255,255,.55);font-size:.95rem;line-height:1.75;margin:0 0 28px;max-width:440px;">
          {{ s()['liveclass.subtitle'] || 'Access live training sessions, recorded lessons, and doubt clearing sessions — right from your phone.' }}
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
          @if (s()['liveclass.android.url']) {
            <a [href]="s()['liveclass.android.url']" target="_blank" rel="noopener"
              style="display:inline-flex;align-items:center;gap:10px;padding:12px 22px;background:#fff;border-radius:12px;text-decoration:none;transition:all .2s;box-shadow:0 4px 20px rgba(0,0,0,.2);"
              onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 8px 30px rgba(0,0,0,.3)'"
              onmouseout="this.style.transform='';this.style.boxShadow='0 4px 20px rgba(0,0,0,.2)'">
              <span class="material-symbols-rounded" style="font-size:1.8rem;color:#3ddc84;">android</span>
              <div>
                <div style="font-size:.6rem;color:#64748b;text-transform:uppercase;letter-spacing:.05em;font-weight:600;">Get it on</div>
                <div style="font-size:.95rem;font-weight:800;color:#0f172a;">{{ s()['liveclass.android.label'] || 'Google Play' }}</div>
              </div>
            </a>
          }
          @if (s()['liveclass.ios.url']) {
            <a [href]="s()['liveclass.ios.url']" target="_blank" rel="noopener"
              style="display:inline-flex;align-items:center;gap:10px;padding:12px 22px;background:#fff;border-radius:12px;text-decoration:none;transition:all .2s;box-shadow:0 4px 20px rgba(0,0,0,.2);"
              onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 8px 30px rgba(0,0,0,.3)'"
              onmouseout="this.style.transform='';this.style.boxShadow='0 4px 20px rgba(0,0,0,.2)'">
              <span class="material-symbols-rounded" style="font-size:1.8rem;color:#555;">apple</span>
              <div>
                <div style="font-size:.6rem;color:#64748b;text-transform:uppercase;letter-spacing:.05em;font-weight:600;">Download on the</div>
                <div style="font-size:.95rem;font-weight:800;color:#0f172a;">{{ s()['liveclass.ios.label'] || 'App Store' }}</div>
              </div>
            </a>
          }
          @if (s()['liveclass.web.url']) {
            <a [href]="s()['liveclass.web.url']" target="_blank" rel="noopener"
              style="display:inline-flex;align-items:center;gap:10px;padding:12px 22px;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.2);border-radius:12px;text-decoration:none;color:#fff;transition:all .2s;"
              onmouseover="this.style.background='rgba(255,255,255,.15)'"
              onmouseout="this.style.background='rgba(255,255,255,.1)'">
              <span class="material-symbols-rounded" style="font-size:1.6rem;">open_in_browser</span>
              <div>
                <div style="font-size:.6rem;color:rgba(255,255,255,.5);text-transform:uppercase;letter-spacing:.05em;font-weight:600;">Access Online</div>
                <div style="font-size:.95rem;font-weight:800;">Open Web App</div>
              </div>
            </a>
          }
        </div>
        @if (s()['liveclass.note']) {
          <p style="font-size:.78rem;color:rgba(255,255,255,.4);margin:0;">
            <span class="material-symbols-rounded" style="font-size:.9rem;vertical-align:middle;color:#6366f1;">info</span>
            {{ s()['liveclass.note'] }}
          </p>
        }
      </div>
      <div style="display:flex;justify-content:center;align-items:center;">
        <div style="width:260px;height:420px;background:linear-gradient(145deg,#1e293b,#0f172a);border-radius:32px;border:3px solid rgba(255,255,255,.08);box-shadow:0 32px 80px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;position:relative;">
          <div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:80px;height:6px;background:rgba(255,255,255,.1);border-radius:0 0 4px 4px;"></div>
          <span class="material-symbols-rounded" style="font-size:4rem;color:#6366f1;">video_call</span>
          <div style="text-align:center;padding:0 20px;">
            <div style="font-size:1rem;font-weight:800;color:#fff;margin-bottom:6px;">Live Classes</div>
            <div style="font-size:.75rem;color:rgba(255,255,255,.4);line-height:1.6;">Watch and interact with your trainer in real time</div>
          </div>
          <div style="display:flex;gap:8px;">
            @for (dot of [1,2,3]; track dot) {
              <div style="width:8px;height:8px;border-radius:50%;" [style.background]="dot===1 ? '#6366f1' : 'rgba(255,255,255,.15)'"></div>
            }
          </div>
          <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:40px;height:4px;background:rgba(255,255,255,.08);border-radius:4px 4px 0 0;"></div>
        </div>
      </div>
    </div>
  </div>
</section>
}

<!-- ── CTA ───────────────────────────────────────────────────── -->
<section class="section cta-section" appScrollReveal [@floatIn]>
  <div class="wrap text-center">
    <h2 class="display-xl" style="color:#fff;margin-bottom:12px;">Ready to Get Started?</h2>
    <p style="color:rgba(255,255,255,.65);font-size:1rem;margin-bottom:36px;max-width:460px;margin-left:auto;margin-right:auto;line-height:1.7;">
      {{ s()['cta.subtitle'] || 'Join technicians who trust Durwankur for training, repairs and quality parts.' }}
    </p>
    <div class="flex gap-3 justify-center flex-wrap">
      <a routerLink="/register" class="btn btn-white btn-xl">
        <span class="i sm">person_add</span> Create Free Account
      </a>
      <a routerLink="/contact" class="btn btn-white-outline btn-xl">
        <span class="i sm">call</span> Talk to Us
      </a>
    </div>
  </div>
</section>

<!-- Lightbox -->
@if (lightboxItem()) {
  <div class="lightbox-overlay" (click)="closeLightbox()">
    <div class="lightbox-box" (click)="$event.stopPropagation()">
      <button class="lightbox-close" (click)="closeLightbox()">
        <span class="i md">close</span>
      </button>
      @if (lightboxItem()!.mediaType === 'VIDEO') {
        <video [src]="lightboxItem()!.url | mediaUrl" controls autoplay
          style="max-width:88vw;max-height:78vh;border-radius:12px;display:block;"></video>
      } @else {
        <img [src]="lightboxItem()!.url | mediaUrl" [alt]="lightboxItem()!.title"
          style="max-width:88vw;max-height:78vh;border-radius:12px;display:block;object-fit:contain;">
      }
      <div style="padding:14px 4px 0;text-align:center;">
        <div style="font-weight:700;color:#fff;">{{ lightboxItem()!.title }}</div>
        @if (lightboxItem()!.description) {
          <div style="font-size:.82rem;color:rgba(255,255,255,.65);margin-top:4px;">{{ lightboxItem()!.description }}</div>
        }
      </div>
    </div>
  </div>
}
  `,
  styles: [`
    /* Home page scoped styles */
    .announce-bar { background:linear-gradient(90deg,var(--c-brand),#7c3aed);color:#fff;text-align:center;padding:10px 16px;font-size:.82rem;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;animation:slideDown 0.5s ease-out; }

    /* Hero Carousel */
    .hero-carousel-section { position:relative;width:100%;height:600px;overflow:hidden; }
    .carousel-container { position:relative;width:100%;height:100%; }
    .carousel-slides { display:flex;height:100%;transition:transform 0.6s cubic-bezier(0.4, 0, 0.2, 1); }
    .carousel-slide { min-width:100%;height:100%;position:relative; }
    .carousel-slide img { width:100%;height:100%;object-fit:cover; }
    .carousel-caption { position:absolute;bottom:0;left:0;right:0;padding:60px 40px;background:linear-gradient(transparent,rgba(0,0,0,0.8));color:#fff; }
    .carousel-caption h2 { font-size:2.5rem;font-weight:800;margin-bottom:12px;color:#fff; }
    .carousel-caption p { font-size:1.1rem;margin-bottom:24px;color:rgba(255,255,255,0.9);max-width:600px; }
    .carousel-buttons { display:flex;gap:12px; }
    .carousel-buttons .btn-primary { background:linear-gradient(135deg,#186adc,#7c3aed);border:none;padding:12px 28px;border-radius:8px;color:#fff;font-weight:600;transition:all 0.3s ease; }
    .carousel-buttons .btn-primary:hover { transform:translateY(-2px);box-shadow:0 8px 20px rgba(24,106,220,0.4); }
    .carousel-buttons .btn-outline { background:transparent;border:2px solid rgba(255,255,255,0.8);padding:12px 28px;border-radius:8px;color:#fff;font-weight:600;transition:all 0.3s ease; }
    .carousel-buttons .btn-outline:hover { background:rgba(255,255,255,0.1);border-color:#fff; }
    .carousel-arrow { position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,0.9);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:10;box-shadow:0 4px 15px rgba(0,0,0,0.2);transition:all 0.3s ease; }
    .carousel-arrow:hover { background:#fff;transform:translateY(-50%) scale(1.1); }
    .carousel-prev { left:20px; }
    .carousel-next { right:20px; }
    .carousel-dots { position:absolute;bottom:20px;left:50%;transform:translateX(-50%);display:flex;gap:10px;z-index:10; }
    .carousel-dot { width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,0.5);border:none;cursor:pointer;padding:0;transition:all 0.3s ease; }
    .carousel-dot.active { background:#fff;width:36px;border-radius:6px; }

    .home-hero { background:linear-gradient(135deg,#0a1628 0%,#0d2045 40%,#0f3060 100%);padding:80px 0 60px;position:relative;overflow:hidden; }
    .home-hero::before { content:'';position:absolute;top:-40%;right:-10%;width:600px;height:600px;border-radius:50%;background:radial-gradient(ellipse,rgba(24,106,220,.18) 0%,transparent 70%);pointer-events:none;animation:pulse-glow 4s ease-in-out infinite; }
    .home-hero::after { content:'';position:absolute;bottom:-20%;left:-10%;width:500px;height:500px;border-radius:50%;background:radial-gradient(ellipse,rgba(124,58,237,.15) 0%,transparent 70%);pointer-events:none;animation:pulse-glow 5s ease-in-out infinite 1s; }

    /* Video Background */
    .hero-video { position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:0; }
    .hero-video-overlay { position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(135deg,rgba(10,22,40,0.85) 0%,rgba(13,32,69,0.85) 40%,rgba(15,48,96,0.85) 100%);z-index:1; }

    /* Animated Background Elements */
    .hero-bg { position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2; }
    .floating-circle { position:absolute;border-radius:50%;opacity:0.3;filter:blur(40px); }
    .floating-circle.c1 { width:300px;height:300px;background:linear-gradient(45deg,#186adc,#7c3aed);top:10%;left:5%;animation:float-c1 8s ease-in-out infinite; }
    .floating-circle.c2 { width:250px;height:250px;background:linear-gradient(45deg,#7c3aed,#ec4899);top:60%;right:10%;animation:float-c2 10s ease-in-out infinite 1s; }
    .floating-circle.c3 { width:200px;height:200px;background:linear-gradient(45deg,#059669,#186adc);bottom:20%;left:30%;animation:float-c3 12s ease-in-out infinite 2s; }

    .floating-icon { position:absolute;font-size:2rem;color:rgba(255,255,255,.15);animation:float-icon 6s ease-in-out infinite; }
    .floating-icon.icon1 { top:15%;left:15%;animation-delay:0s; }
    .floating-icon.icon2 { top:25%;right:20%;animation-delay:1s; }
    .floating-icon.icon3 { bottom:30%;left:10%;animation-delay:2s; }
    .floating-icon.icon4 { bottom:20%;right:15%;animation-delay:3s; }

    /* Particle Effect */
    .hero-bg::before { content:'';position:absolute;inset:0;background-image:radial-gradient(circle at 20% 30%, rgba(255,255,255,.03) 1px, transparent 1px),radial-gradient(circle at 80% 70%, rgba(255,255,255,.03) 1px, transparent 1px),radial-gradient(circle at 40% 80%, rgba(255,255,255,.02) 1px, transparent 1px);background-size:100px 100px, 150px 150px, 80px 80px;animation:particle-float 20s linear infinite; }

    .hero-grid { display:grid;grid-template-columns:1fr 1fr;gap:52px;align-items:center;position:relative;z-index:1; }
    .hero-copy { animation:fade-up .7s ease both; }
    .hero-badge { display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.75);border-radius:99px;padding:5px 14px;font-size:.78rem;font-weight:600;margin-bottom:20px;animation:badge-glow 3s ease-in-out infinite; }
    .hero-h1 { font-family:'Syne',sans-serif;font-size:3.2rem;font-weight:900;color:#fff;line-height:1.05;margin-bottom:18px;animation:text-reveal 1s ease-out 0.3s both; }
    .hero-h1-accent { background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-size:200% auto;animation:gradient-shift 3s linear infinite; }
    .hero-sub { color:rgba(255,255,255,.6);font-size:1rem;line-height:1.75;max-width:460px;margin-bottom:32px;animation:fade-up 0.8s ease 0.5s both; }
    .hero-actions { display:flex;gap:12px;flex-wrap:wrap;margin-bottom:28px;animation:fade-up 0.8s ease 0.6s both; }
    .btn-white-outline { background:transparent;border:2px solid rgba(255,255,255,.4);color:#fff;transition:all .2s ease;position:relative;overflow:hidden; }
    .btn-white-outline::before { content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.1),transparent);transform:translateX(-100%);transition:transform 0.5s ease; }
    .btn-white-outline:hover::before { transform:translateX(100%); }
    .btn-white-outline:hover { background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.7);transform:translateY(-2px);box-shadow:0 8px 20px rgba(255,255,255,.1); }
    .hero-trust { display:flex;gap:16px;flex-wrap:wrap;animation:fade-up 0.8s ease 0.7s both; }
    .trust-pill { display:flex;align-items:center;gap:5px;color:rgba(255,255,255,.5);font-size:.72rem;font-weight:600;transition:all 0.3s ease; }
    .trust-pill:hover { color:rgba(255,255,255,.8);transform:translateY(-2px); }

    /* Hero Slider */
    .hero-slider-wrap { animation:fade-up .7s .1s ease both; }
    .hero-slider { position:relative;border-radius:20px;overflow:hidden;box-shadow:0 32px 80px rgba(0,0,0,.5);height:360px;background:#0d1b30; }
    .hero-slides { display:flex;height:100%;will-change:transform;transition:transform .55s cubic-bezier(.4,0,.2,1); }
    .hero-slide { min-width:100%;height:360px;position:relative;overflow:hidden; }
    .hero-slide.active .hero-slide-media { animation:slideZoom 8s ease-in-out infinite; }
    .hero-slide-media { width:100%;height:100%;object-fit:cover;transition:transform 0.5s ease; }
    .hero-slide-placeholder { min-width:100%;height:360px; }
    .hero-slide-caption { position:absolute;bottom:0;left:0;right:0;padding:20px;background:linear-gradient(transparent,rgba(0,0,0,.75));z-index:2; }

    @keyframes slideZoom {
      0%, 100% { transform:scale(1); }
      50% { transform:scale(1.1); }
    }
    .hero-slide-badge { display:inline-flex;align-items:center;gap:4px;background:var(--c-accent);color:#fff;border-radius:99px;padding:3px 10px;font-size:.68rem;font-weight:700;margin-bottom:6px; }
    .hero-slide-title { color:#fff;font-weight:700;font-size:.9rem; }
    .slider-arrow { position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.92);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:10;box-shadow:0 2px 12px rgba(0,0,0,.25);transition:all .2s ease;color:var(--c-ink-900); }
    .slider-arrow:hover { background:#fff;transform:translateY(-50%) scale(1.1);box-shadow:0 4px 20px rgba(0,0,0,.3); }
    .slider-prev { left:12px; }
    .slider-next { right:12px; }
    .slider-dots { position:absolute;bottom:56px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:10; }
    .slider-dot { width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.4);border:none;cursor:pointer;padding:0;transition:all .3s ease; }
    .slider-dot.active { background:#fff;width:18px;border-radius:3px; }

    .hero-gallery-row { display:flex;gap:8px;margin-top:10px;flex-wrap:wrap; }
    .gallery-teaser-chip { display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:99px;font-size:.72rem;font-weight:600;color:rgba(255,255,255,.7);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);text-decoration:none;transition:all .2s ease; }
    .gallery-teaser-chip:hover { background:rgba(255,255,255,.15);color:#fff; }
    .gallery-teaser-all { color:var(--c-accent);border-color:rgba(249,115,22,.3); }

    /* Stats strip */
    .hero-stats { display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:rgba(255,255,255,.08);border-radius:16px;margin-top:40px;overflow:hidden;animation:fade-up 0.8s ease 0.8s both; }
    .hero-stat { text-align:center;padding:20px 12px;background:rgba(255,255,255,.04);transition:all 0.3s ease; }
    .hero-stat:hover { background:rgba(255,255,255,.08);transform:scale(1.05); }
    .hero-stat-num { font-family:'Syne',sans-serif;font-size:2rem;font-weight:900;color:#fff;line-height:1;animation:count-up 1s ease-out 1s both; }
    .hero-stat-label { font-size:.72rem;color:rgba(255,255,255,.5);margin-top:4px; }

    /* Featured strip */
    .featured-strip { background:var(--c-ink-50);padding:16px 0;border-top:1px solid var(--c-ink-200);border-bottom:1px solid var(--c-ink-200); }
    .featured-scroll { display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none; }
    .featured-scroll::-webkit-scrollbar { display:none; }
    .featured-item { position:relative;width:180px;height:120px;border-radius:12px;overflow:hidden;flex-shrink:0;cursor:pointer;background:var(--c-ink-200);transition:transform .2s ease,box-shadow .2s ease; }
    .featured-item:hover { transform:translateY(-3px);box-shadow:var(--sh-lg); }
    .featured-play { position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.3); }
    .featured-label { position:absolute;bottom:0;left:0;right:0;padding:6px 8px;background:linear-gradient(transparent,rgba(0,0,0,.7));color:#fff;font-size:.68rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }

    /* Services */
    .section-head { text-align:center;margin-bottom:36px; }
    .section-head .badge { margin-bottom:10px;animation:scale-in 0.5s ease-out; }
    .section-head h2 { margin-bottom:10px;animation:fade-up 0.6s ease 0.1s both; }
    .service-card { background:var(--c-white);border:1px solid var(--c-ink-200);border-radius:20px;padding:28px 24px;transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease;animation:fade-up .6s ease both;position:relative;overflow:hidden; }
    .service-card::before { content:'';position:absolute;top:0;left:-100%;width:100%;height:100%;background:linear-gradient(90deg,transparent,rgba(24,106,220,.03),transparent);transition:left 0.5s ease; }
    .service-card:hover::before { left:100%; }
    .service-card:hover { transform:translateY(-6px);box-shadow:0 16px 40px rgba(24,106,220,.12);border-color:var(--c-brand); }
    .service-icon { width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;margin-bottom:16px;transition:transform 0.3s ease; }
    .service-card:hover .service-icon { transform:rotate(10deg) scale(1.1); }
    .service-title { font-weight:800;font-size:1rem;margin-bottom:8px;color:var(--c-ink-900); }
    .service-desc { font-size:.85rem;color:var(--c-ink-500);line-height:1.7;margin-bottom:16px; }
    .service-link { font-size:.82rem;font-weight:700;color:var(--c-brand);text-decoration:none;display:inline-flex;align-items:center;gap:4px;transition:gap .2s ease; }
    .service-link:hover { gap:8px; }

    /* Steps */
    .bg-light { background:var(--c-ink-50);position:relative;overflow:hidden; }
    .bg-light::before { content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,rgba(24,106,220,.1),transparent); }
    .steps-grid { display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center; }
    .step-card { background:var(--c-white);border:1px solid var(--c-ink-200);border-radius:16px;padding:24px 20px;text-align:center;flex:1;min-width:160px;max-width:200px;transition:all .25s ease;animation:fade-up 0.5s ease both;position:relative;overflow:hidden; }
    .step-card::after { content:'';position:absolute;bottom:0;left:0;width:0;height:3px;background:linear-gradient(90deg,var(--c-brand),var(--c-accent));transition:width 0.3s ease; }
    .step-card:hover::after { width:100%; }
    .step-card:hover { border-color:var(--c-brand);box-shadow:0 8px 24px rgba(24,106,220,.1);transform:translateY(-4px); }
    .step-num { width:40px;height:40px;border-radius:50%;background:var(--c-brand);color:#fff;font-weight:900;font-size:.95rem;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;box-shadow:0 4px 12px rgba(24,106,220,.35);transition:transform 0.3s ease; }
    .step-card:hover .step-num { transform:scale(1.1) rotate(5deg); }
    .step-title { font-weight:700;font-size:.88rem;margin-bottom:6px;color:var(--c-ink-900); }
    .step-desc { font-size:.78rem;color:var(--c-ink-500);line-height:1.6; }
    .step-arrow { color:var(--c-ink-300);display:flex;align-items:center;padding:0 4px;transition:transform 0.3s ease; }
    .step-arrow:hover { transform:translateX(3px);color:var(--c-brand); }

    /* Why Choose Us */
    .wcu-grid { display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:start; }
    .reason-row { display:flex;align-items:flex-start;gap:12px;padding:12px;border-radius:12px;transition:background .2s ease,transform 0.2s ease;animation:fade-up 0.5s ease both; }
    .reason-row:hover { background:var(--c-brand-light);transform:translateX(5px); }
    .reason-icon { width:36px;height:36px;border-radius:10px;background:var(--c-brand-light);display:flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--c-brand);transition:transform 0.3s ease; }
    .reason-row:hover .reason-icon { transform:rotate(10deg) scale(1.1); }
    .wcu-stats-grid { display:grid;grid-template-columns:1fr 1fr;gap:16px; }
    .wcu-stat-card { background:var(--c-white);border:1px solid var(--c-ink-200);border-radius:16px;padding:24px;text-align:center;transition:all .25s ease;animation:scale-in 0.5s ease both;position:relative;overflow:hidden; }
    .wcu-stat-card::before { content:'';position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:radial-gradient(circle,rgba(24,106,220,.05) 0%,transparent 70%);opacity:0;transition:opacity 0.3s ease; }
    .wcu-stat-card:hover::before { opacity:1; }
    .wcu-stat-card:hover { transform:translateY(-3px);box-shadow:var(--sh-lg);border-color:var(--c-brand); }
    .wcu-stat-emoji { font-size:2rem;margin-bottom:8px;transition:transform 0.3s ease; }
    .wcu-stat-card:hover .wcu-stat-emoji { transform:scale(1.2) rotate(5deg); }
    .wcu-stat-num { font-family:'Syne',sans-serif;font-size:2rem;font-weight:900;color:var(--c-ink-900); }
    .wcu-stat-label { font-size:.72rem;color:var(--c-ink-500);margin-top:4px; }

    /* Courses */
    .course-card-header { height:140px;display:flex;align-items:center;justify-content:center;border-radius:16px 16px 0 0;position:relative;overflow:hidden; }
    .course-card-header::before { content:'';position:absolute;inset:0;background:linear-gradient(45deg,transparent,rgba(255,255,255,.1),transparent);transform:translateX(-100%);transition:transform 0.6s ease; }
    .course-card:hover .course-card-header::before { transform:translateX(100%); }
    .course-card-body { padding:20px; }
    .course-card { background:var(--c-white);border:1px solid var(--c-ink-200);border-radius:16px;overflow:hidden;transition:all .3s ease;animation:fade-up 0.6s ease both; }
    .course-card:hover { transform:translateY(-8px);box-shadow:0 20px 50px rgba(24,106,220,.15);border-color:var(--c-brand); }

    /* Testimonials */
    .testimonial-card { background:var(--c-white);border:1px solid var(--c-ink-200);border-radius:16px;padding:24px;transition:all .3s ease;animation:fade-up 0.6s ease both;position:relative;overflow:hidden; }
    .testimonial-card::before { content:'';position:absolute;top:0;left:0;width:4px;height:0;background:linear-gradient(180deg,var(--c-brand),var(--c-accent));transition:height 0.3s ease; }
    .testimonial-card:hover::before { height:100%; }
    .testimonial-card:hover { transform:translateY(-5px);box-shadow:0 12px 35px rgba(24,106,220,.1);border-color:var(--c-brand); }
    .stars { color:#fbbf24;letter-spacing:2px;animation:star-twinkle 2s ease-in-out infinite; }

    /* Gallery mosaic */
    .gallery-mosaic { display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:180px 180px;gap:12px; }
    .gallery-mosaic-item { position:relative;overflow:hidden;border-radius:16px;cursor:pointer;transition:transform .25s ease,box-shadow .25s ease;animation:scale-in 0.5s ease both; }
    .gallery-mosaic-item:hover { transform:scale(1.02);box-shadow:var(--sh-xl); }
    .gallery-mosaic-item:hover .mosaic-hover { opacity:1 !important; }
    .gm-1 { grid-row:span 2; }
    .gm-2,.gm-3,.gm-4,.gm-5 { grid-row:span 1; }

    /* CTA */
    .cta-section { background:linear-gradient(135deg,#0a1628,#186adc);padding:80px 0;position:relative;overflow:hidden; }
    .cta-section::before { content:'';position:absolute;top:-50%;right:-20%;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.1) 0%,transparent 70%);animation:pulse-glow 4s ease-in-out infinite; }
    .cta-section::after { content:'';position:absolute;bottom:-30%;left:-10%;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.1) 0%,transparent 70%);animation:pulse-glow 5s ease-in-out infinite 1s; }

    /* Lightbox */
    .lightbox-overlay { position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;animation:fade-in .2s ease; }
    .lightbox-box { position:relative;max-width:90vw;animation:scale-in 0.3s ease; }
    .lightbox-close { position:absolute;top:-40px;right:0;color:#fff;background:none;border:none;cursor:pointer;display:flex;align-items:center;opacity:.7;transition:opacity .15s; }
    .lightbox-close:hover { opacity:1; }

    /* Keyframe Animations */
    @keyframes slideDown {
      from { opacity:0;transform:translateY(-20px); }
      to { opacity:1;transform:translateY(0); }
    }
    @keyframes fade-up {
      from { opacity:0;transform:translateY(30px); }
      to { opacity:1;transform:translateY(0); }
    }
    @keyframes fade-in {
      from { opacity:0; }
      to { opacity:1; }
    }
    @keyframes scale-in {
      from { opacity:0;transform:scale(0.9); }
      to { opacity:1;transform:scale(1); }
    }
    @keyframes pulse-glow {
      0%, 100% { opacity:0.5;transform:scale(1); }
      50% { opacity:0.8;transform:scale(1.1); }
    }
    @keyframes float-c1 {
      0%, 100% { transform:translate(0,0) rotate(0deg); }
      25% { transform:translate(30px,-20px) rotate(5deg); }
      50% { transform:translate(60px,0) rotate(0deg); }
      75% { transform:translate(30px,20px) rotate(-5deg); }
    }
    @keyframes float-c2 {
      0%, 100% { transform:translate(0,0) rotate(0deg); }
      25% { transform:translate(-20px,30px) rotate(-5deg); }
      50% { transform:translate(0,60px) rotate(0deg); }
      75% { transform:translate(20px,30px) rotate(5deg); }
    }
    @keyframes float-c3 {
      0%, 100% { transform:translate(0,0) rotate(0deg); }
      33% { transform:translate(-25px,-15px) rotate(10deg); }
      66% { transform:translate(25px,-15px) rotate(-10deg); }
    }
    @keyframes float-icon {
      0%, 100% { transform:translateY(0) rotate(0deg); }
      50% { transform:translateY(-15px) rotate(5deg); }
    }
    @keyframes particle-float {
      0% { background-position:0 0, 0 0, 0 0; }
      100% { background-position:100px 100px, 150px 150px, 80px 80px; }
    }
    @keyframes badge-glow {
      0%, 100% { box-shadow:0 0 5px rgba(24,106,220,.2); }
      50% { box-shadow:0 0 15px rgba(24,106,220,.4); }
    }
    @keyframes text-reveal {
      from { opacity:0;transform:translateY(20px);letter-spacing:2px; }
      to { opacity:1;transform:translateY(0);letter-spacing:normal; }
    }
    @keyframes gradient-shift {
      0% { background-position:0% center; }
      50% { background-position:100% center; }
      100% { background-position:0% center; }
    }
    @keyframes count-up {
      from { opacity:0;transform:scale(0.5); }
      to { opacity:1;transform:scale(1); }
    }
    @keyframes star-twinkle {
      0%, 100% { opacity:1; }
      50% { opacity:0.7; }
    }
    @keyframes float-light-c1 {
      0%, 100% { transform:translate(0,0) scale(1); }
      50% { transform:translate(20px,-15px) scale(1.1); }
    }
    @keyframes float-light-c2 {
      0%, 100% { transform:translate(0,0) scale(1); }
      50% { transform:translate(-15px,20px) scale(1.05); }
    }
    @keyframes float-light-c3 {
      0%, 100% { transform:translate(0,0) scale(1); }
      50% { transform:translate(15px,15px) scale(1.08); }
    }
    @keyframes float-light-icon {
      0%, 100% { transform:translateY(0) rotate(0deg);opacity:0.15; }
      50% { transform:translateY(-10px) rotate(3deg);opacity:0.25; }
    }

    /* Section Background Elements */
    .section-bg { position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0; }
    .floating-circle-light { position:absolute;border-radius:50%;opacity:0.08;filter:blur(60px); }
    .floating-circle-light.c1 { width:250px;height:250px;background:linear-gradient(45deg,#186adc,#7c3aed);top:5%;right:5%;animation:float-light-c1 10s ease-in-out infinite; }
    .floating-circle-light.c2 { width:200px;height:200px;background:linear-gradient(45deg,#7c3aed,#ec4899);bottom:10%;left:10%;animation:float-light-c2 12s ease-in-out infinite 1s; }
    .floating-circle-light.c3 { width:180px;height:180px;background:linear-gradient(45deg,#059669,#186adc);top:50%;left:50%;animation:float-light-c3 14s ease-in-out infinite 2s; }
    .floating-icon-light { position:absolute;font-size:1.5rem;color:var(--c-brand);animation:float-light-icon 8s ease-in-out infinite; }
    .floating-icon-light.icon1 { top:20%;right:15%;animation-delay:0s; }
    .floating-icon-light.icon2 { top:30%;left:10%;animation-delay:1s; }
    .floating-icon-light.icon3 { bottom:20%;right:20%;animation-delay:2s; }
    .floating-icon-light.icon4 { top:40%;left:20%;animation-delay:3s; }
    .floating-icon-light.icon5 { bottom:30%;left:15%;animation-delay:4s; }
    .floating-icon-light.icon6 { top:25%;right:25%;animation-delay:5s; }

    /* Card Hover Effects */
    .service-card:hover { transform:translateY(-8px) scale(1.02);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .service-card:hover .service-icon { transform:scale(1.1) rotate(5deg);box-shadow:0 12px 24px rgba(24,106,220,.4); }
    .service-card:hover .service-link { transform:translateX(5px); }
    .step-card:hover { transform:translateY(-8px) scale(1.02);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .step-card:hover .step-num { transform:scale(1.15) rotate(10deg); }
    .step-card-modern:hover { transform:translateY(-12px) scale(1.03);box-shadow:0 20px 40px rgba(24,106,220,.15);border-color:rgba(24,106,220,.3);background:linear-gradient(135deg,rgba(24,106,220,0.05),rgba(124,58,237,0.08)); }
    .step-card-modern:hover .step-num-modern { transform:scale(1.15);box-shadow:0 12px 40px rgba(24,106,220,.5),0 0 0 6px rgba(24,106,220,.15); }
    .step-card-modern:hover .step-glow { opacity:0.6;filter:blur(30px); }
    .reason-row:hover { transform:translateX(8px);box-shadow:0 8px 16px rgba(24,106,220,.15);border-color:#186adc; }
    .reason-row:hover .reason-icon { transform:scale(1.2) rotate(15deg); }
    .wcu-stat-card:hover { transform:translateY(-8px) scale(1.05);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .wcu-stat-card:hover .wcu-stat-emoji { transform:scale(1.3) rotate(10deg); }
    .course-card:hover { transform:translateY(-8px) scale(1.02);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .course-card:hover .course-card-header { transform:scale(1.05); }
    .course-card-modern:hover { transform:translateY(-12px) scale(1.02);box-shadow:0 25px 50px rgba(24,106,220,.2);border-color:rgba(24,106,220,.4);background:linear-gradient(135deg,rgba(24,106,220,0.05),rgba(124,58,237,0.08)); }
    .course-card-modern:hover > div:last-of-type { opacity:1; }
    .course-card-modern:hover > div:nth-of-type(2) { opacity:0.3; }
    .course-card-modern:hover .btn-primary { transform:scale(1.05);box-shadow:0 8px 25px rgba(24,106,220,.45); }
    .course-card-modern:hover .course-card-modern > div:first-of-type { height:6px; }
    .testimonial-card:hover { transform:translateY(-8px) scale(1.02);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .testimonial-card:hover .avatar { transform:scale(1.2) rotate(10deg); }
    .gallery-mosaic-item:hover { transform:translateY(-8px) scale(1.05);box-shadow:0 12px 24px rgba(24,106,220,.2);border-color:#186adc; }
    .gallery-mosaic-item:hover .mosaic-hover { opacity:1; }
    .faq-item:hover { transform:translateX(5px);box-shadow:0 8px 16px rgba(24,106,220,.15);border-color:#186adc; }
    .faq-item-modern:hover { transform:translateY(-4px);box-shadow:0 12px 30px rgba(24,106,220,.15);border-color:rgba(24,106,220,.3); }
    .faq-item-modern:hover > div:first-of-type { opacity:1; }
    .faq-item-modern:hover > div:last-of-type { opacity:1; }
    .faq-item-modern.open { background:linear-gradient(135deg,rgba(24,106,220,0.03),rgba(124,58,237,0.05)); }
    .faq-item-modern.open > div:first-of-type { opacity:1; }
    .faq-item-modern.open .faq-icon-modern { transform:rotate(180deg); }
    .faq-item-modern.open .faq-a-modern { max-height:1000px !important;padding:0 24px 20px !important; }

    /* Glass Effect Cards */
    .glass-card {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    }

    /* Animated Background Cards */
    .animated-bg-card {
      background: linear-gradient(-45deg, #186adc, #7c3aed, #ec4899, #059669);
      background-size: 400% 400%;
      animation: gradientShift 8s ease infinite;
    }

    /* Floating Effect Cards */
    .floating-card {
      animation: cardFloat 3s ease-in-out infinite;
    }

    @keyframes cardFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-10px); }
    }

    /* Fade In/Out Effect */
    .fade-in-out {
      animation: fadeInOut 4s ease-in-out infinite;
    }

    @keyframes fadeInOut {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }

    /* Glassmorphism with animated background */
    .glass-animated {
      background: rgba(255, 255, 255, 0.6);
      backdrop-filter: blur(15px);
      -webkit-backdrop-filter: blur(15px);
      border: 1px solid rgba(255, 255, 255, 0.4);
      position: relative;
      overflow: hidden;
    }

    .glass-animated::before {
      content: '';
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: linear-gradient(45deg, transparent, rgba(255,255,255,0.3), transparent);
      transform: rotate(45deg);
      animation: shimmer 3s infinite;
    }

    @keyframes shimmer {
      0% { transform: translateX(-100%) rotate(45deg); }
      100% { transform: translateX(100%) rotate(45deg); }
    }

    @keyframes cardShimmer {
      0% { transform: translateX(-100%) translateY(-100%) rotate(45deg); }
      100% { transform: translateX(100%) translateY(100%) rotate(45deg); }
    }

    @keyframes iconFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-8px); }
    }

    @keyframes particleFloat {
      0%, 100% { transform: translateY(0px) scale(1); opacity:0.3; }
      50% { transform: translateY(-15px) scale(1.2); opacity:0.5; }
    }

    @keyframes slideInRight {
      from {
        opacity: 0;
        transform: translateX(80px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    .animate-right {
      animation: slideInRight 1s ease-out forwards;
    }

    /* Gradient Text Effects */
    .gradient-text {
      background: linear-gradient(135deg, #186adc, #7c3aed);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .gradient-text-violet {
      background: linear-gradient(135deg, #7c3aed, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .gradient-text-green {
      background: linear-gradient(135deg, #059669, #186adc);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .gradient-text-orange {
      background: linear-gradient(135deg, #f97316, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .hero-grid { grid-template-columns:1fr;gap:32px; }
      .hero-h1 { font-size:2.4rem; }
      .hero-slider { height:280px; }
      .hero-slide { height:280px; }
    }
    @media (max-width: 768px) {
      .hero-grid { grid-template-columns:1fr; }
      .hero-h1 { font-size:2rem; }
      .hero-stats { grid-template-columns:repeat(2,1fr); }
      .wcu-grid { grid-template-columns:1fr; }
      .wcu-stats-grid { grid-template-columns:repeat(2,1fr); }
      .gallery-mosaic { grid-template-columns:1fr 1fr;grid-template-rows:auto; }
      .gm-1 { grid-row:span 1; }
      .steps-grid { flex-direction:column;align-items:stretch; }
      .step-arrow { display:none; }
    }

    /* ── Scroll Progress Bar ─────────────────────────────────── */
    .scroll-progress-track {
      position: fixed; top: 0; left: 0; right: 0; height: 3px;
      background: transparent; z-index: 9999; pointer-events: none;
    }
    .scroll-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #186adc, #7c3aed, #ec4899, #186adc);
      background-size: 300% 100%;
      animation: progressGradient 3s linear infinite;
      transition: width 0.1s linear;
      box-shadow: 0 0 8px rgba(124,58,237,.6);
    }
    @keyframes progressGradient {
      0%   { background-position: 0% 50%; }
      100% { background-position: 300% 50%; }
    }

    /* ── Step Pulse Ring ─────────────────────────────────────── */
    .step-num-wrapper { position: relative; width: 64px; margin: 0 auto 20px; }
    .step-pulse-ring {
      position: absolute; inset: -8px; border-radius: 50%;
      background: transparent;
      border: 2px solid rgba(24,106,220,.4);
      animation: pulseRing 2s ease-out infinite;
    }
    .step-pulse-ring::after {
      content: '';
      position: absolute; inset: -8px; border-radius: 50%;
      border: 2px solid rgba(124,58,237,.25);
      animation: pulseRing 2s ease-out infinite 0.6s;
    }
    @keyframes pulseRing {
      0%   { transform: scale(1); opacity: 0.8; }
      100% { transform: scale(1.5); opacity: 0; }
    }
    .step-card-modern:hover .step-pulse-ring { border-color: rgba(24,106,220,.7); }

    /* ── Carousel Caption Re-animation ──────────────────────── */
    .carousel-caption { animation: none; } /* managed by [@captionSlide] */

    /* ── Card 3D Tilt via CSS perspective ────────────────────── */
    .service-card, .course-card-modern {
      transform-style: preserve-3d;
      perspective: 1000px;
      will-change: transform;
    }

    /* ── Staggered card entrance via nth-child ───────────────── */
    .grid-3 .service-card:nth-child(1) { animation-delay: 0s; }
    .grid-3 .service-card:nth-child(2) { animation-delay: 0.12s; }
    .grid-3 .service-card:nth-child(3) { animation-delay: 0.24s; }
    .grid-3 .course-card-modern:nth-child(1) { animation-delay: 0s; }
    .grid-3 .course-card-modern:nth-child(2) { animation-delay: 0.15s; }
    .grid-3 .course-card-modern:nth-child(3) { animation-delay: 0.30s; }
    .grid-3 .testimonial-card:nth-child(1) { animation-delay: 0s; }
    .grid-3 .testimonial-card:nth-child(2) { animation-delay: 0.13s; }
    .grid-3 .testimonial-card:nth-child(3) { animation-delay: 0.26s; }

    /* ── Hero stat pop-in ────────────────────────────────────── */
    .hero-stat:nth-child(1) .hero-stat-num { animation: statPop 0.6s cubic-bezier(0.34,1.56,0.64,1) 1.0s both; }
    .hero-stat:nth-child(2) .hero-stat-num { animation: statPop 0.6s cubic-bezier(0.34,1.56,0.64,1) 1.2s both; }
    .hero-stat:nth-child(3) .hero-stat-num { animation: statPop 0.6s cubic-bezier(0.34,1.56,0.64,1) 1.4s both; }
    .hero-stat:nth-child(4) .hero-stat-num { animation: statPop 0.6s cubic-bezier(0.34,1.56,0.64,1) 1.6s both; }
    @keyframes statPop {
      0%   { opacity: 0; transform: scale(0.5) translateY(10px); }
      70%  { transform: scale(1.15) translateY(-3px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* ── Animated underline on hero h2 ──────────────────────── */
    .carousel-caption h2 {
      position: relative; display: inline-block;
    }
    .carousel-caption h2::after {
      content: '';
      position: absolute; bottom: -6px; left: 0; width: 0; height: 3px;
      background: linear-gradient(90deg, #60a5fa, #a78bfa, #f472b6);
      border-radius: 3px;
      animation: underlineExpand 0.8s cubic-bezier(0.34,1.56,0.64,1) 0.5s forwards;
    }
    @keyframes underlineExpand {
      to { width: 100%; }
    }

    /* ── Feature strip item pop ──────────────────────────────── */
    .featured-item:nth-child(1) { animation: featuredPop 0.5s ease 0.1s both; }
    .featured-item:nth-child(2) { animation: featuredPop 0.5s ease 0.2s both; }
    .featured-item:nth-child(3) { animation: featuredPop 0.5s ease 0.3s both; }
    .featured-item:nth-child(4) { animation: featuredPop 0.5s ease 0.4s both; }
    .featured-item:nth-child(5) { animation: featuredPop 0.5s ease 0.5s both; }
    @keyframes featuredPop {
      from { opacity: 0; transform: translateY(16px) scale(0.95); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* ── Announcement bar shimmer ─────────────────────────────── */
    .announce-bar {
      position: relative; overflow: hidden;
      background: linear-gradient(90deg,#0f3060,#186adc,#7c3aed,#186adc,#0f3060);
      background-size: 300% 100%;
      animation: announceGradient 4s linear infinite;
    }
    @keyframes announceGradient {
      0%   { background-position: 0% 50%; }
      100% { background-position: 300% 50%; }
    }

    /* ── CTA section particles ────────────────────────────────── */
    .cta-section { position: relative; overflow: hidden; }
    .cta-section::before, .cta-section::after { animation: ctaPulse 4s ease-in-out infinite; }
    @keyframes ctaPulse {
      0%, 100% { opacity: 0.4; transform: scale(1); }
      50%       { opacity: 0.8; transform: scale(1.15); }
    }

    /* ── Reason row animated left border on hover ────────────── */
    .reason-row {
      border-left: 3px solid transparent;
      transition: border-color 0.3s ease, transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease;
    }
    .reason-row:hover { border-left-color: #186adc; }

    /* ── Gallery mosaic item enter stagger ───────────────────── */
    .gm-1 { animation: mosaicIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.0s both; }
    .gm-2 { animation: mosaicIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.1s both; }
    .gm-3 { animation: mosaicIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.2s both; }
    .gm-4 { animation: mosaicIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.3s both; }
    .gm-5 { animation: mosaicIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.4s both; }
    @keyframes mosaicIn {
      from { opacity: 0; transform: scale(0.88) translateY(20px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* ── Service icon ripple on hover ─────────────────────────── */
    .service-icon { position: relative; }
    .service-icon::after {
      content: '';
      position: absolute; inset: 0;
      border-radius: inherit;
      background: radial-gradient(circle, rgba(255,255,255,.4) 0%, transparent 70%);
      opacity: 0; transform: scale(0);
      transition: opacity 0.4s ease, transform 0.4s ease;
    }
    .service-card:hover .service-icon::after {
      opacity: 1; transform: scale(1.8);
    }

    /* ── Step number hover bounce ─────────────────────────────── */
    .step-card-modern:hover .step-num-modern {
      animation: numBounce 0.4s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes numBounce {
      0%   { transform: scale(1); }
      50%  { transform: scale(1.25) rotate(-5deg); }
      100% { transform: scale(1.15); }
    }

    /* ── Testimonial quote mark ───────────────────────────────── */
    .testimonial-card::after {
      content: '"';
      position: absolute; top: 12px; right: 20px;
      font-size: 5rem; line-height: 1;
      color: rgba(24,106,220,.06);
      font-family: Georgia, serif;
      pointer-events: none;
      transition: color 0.3s ease;
    }
    .testimonial-card:hover::after { color: rgba(24,106,220,.12); }


    /* ══ REPAIR SHOWCASE ════════════════════════════════════════ */
    .repair-showcase-section{padding:96px 0;}
    .repair-showcase-grid{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center;}
    .repair-starfield{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
    .repair-star{position:absolute;border-radius:50%;background:#fff;animation:starTwinkle 3s ease-in-out infinite;}
    @keyframes starTwinkle{0%,100%{opacity:.1;transform:scale(1)}50%{opacity:.7;transform:scale(1.4)}}
    .repair-phone-scene{position:relative;display:flex;align-items:center;justify-content:center;height:420px;}
    .rph-body{width:160px;height:310px;background:linear-gradient(160deg,#1e293b,#0f172a);border-radius:28px;border:2px solid rgba(96,165,250,.3);box-shadow:0 0 40px rgba(24,106,220,.25),inset 0 0 30px rgba(0,0,0,.5);position:relative;z-index:2;animation:phoneHover 4s ease-in-out infinite;}
    @keyframes phoneHover{0%,100%{transform:translateY(0) rotateY(-8deg) rotateX(4deg)}50%{transform:translateY(-12px) rotateY(8deg) rotateX(-4deg)}}
    .rph-screen{margin:8px;height:calc(100% - 16px);background:linear-gradient(160deg,#0d1b30,#0a0f1e);border-radius:22px;overflow:hidden;}
    .rph-screen-inner{padding:16px 10px;display:flex;flex-direction:column;gap:10px;}
    .rph-notch{width:50px;height:14px;background:#000;border-radius:0 0 10px 10px;margin:0 auto;}
    .rph-scan-line{height:2px;background:linear-gradient(90deg,transparent,#4ade80,transparent);animation:scanMove 2s linear infinite;box-shadow:0 0 8px #4ade80;}
    @keyframes scanMove{0%{transform:translateY(0);opacity:1}80%{transform:translateY(180px);opacity:1}100%{transform:translateY(180px);opacity:0}}
    .rph-scan-result{display:flex;align-items:center;gap:4px;padding:4px 6px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.25);border-radius:6px;opacity:0;animation:resultAppear 2s ease 1.8s infinite;}
    @keyframes resultAppear{0%,80%{opacity:0}85%,95%{opacity:1}100%{opacity:0}}
    .rph-battery-row{display:flex;align-items:center;gap:6px;margin-top:4px;}
    .rph-battery-bar{flex:1;height:5px;background:rgba(255,255,255,.1);border-radius:3px;overflow:hidden;}
    .rph-battery-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,#4ade80,#22d3ee);animation:batteryCharge 3s ease-in-out infinite;box-shadow:0 0 6px #4ade80;}
    @keyframes batteryCharge{0%{width:10%}70%{width:95%}100%{width:100%}}
    .rph-part{position:absolute;display:flex;align-items:center;gap:5px;background:rgba(255,255,255,.08);backdrop-filter:blur(10px);border:1px solid rgba(96,165,250,.25);border-radius:20px;padding:6px 12px;font-size:.68rem;font-weight:600;color:rgba(255,255,255,.8);box-shadow:0 4px 15px rgba(0,0,0,.3);white-space:nowrap;}
    .rph-part-1{top:8%;left:0;animation:partFloat1 5s ease-in-out infinite;}
    .rph-part-2{top:28%;right:0;animation:partFloat2 6s ease-in-out infinite .5s;}
    .rph-part-3{top:52%;left:2%;animation:partFloat1 5.5s ease-in-out infinite 1s;}
    .rph-part-4{top:72%;right:2%;animation:partFloat2 7s ease-in-out infinite 1.5s;}
    .rph-part-5{top:88%;left:8%;animation:partFloat1 6.5s ease-in-out infinite 2s;}
    @keyframes partFloat1{0%,100%{transform:translate(0,0)}50%{transform:translate(-8px,-12px)}}
    @keyframes partFloat2{0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-10px)}}
    .rph-orbit{position:absolute;width:280px;height:280px;border:1px dashed rgba(96,165,250,.2);border-radius:50%;animation:orbitSpin 12s linear infinite;}
    .rph-orbit-2{width:360px;height:360px;animation-direction:reverse;animation-duration:18s;}
    .rph-orbit-dot{position:absolute;top:-5px;left:50%;width:10px;height:10px;border-radius:50%;background:#60a5fa;box-shadow:0 0 10px #60a5fa;transform:translateX(-50%);}
    @keyframes orbitSpin{to{transform:rotate(360deg)}}
    .repair-spec-card{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);backdrop-filter:blur(12px);border:1px solid rgba(96,165,250,.15);border-radius:14px;padding:14px 16px;transition:all .3s ease;animation:specSlideIn .5s cubic-bezier(0.34,1.56,0.64,1) both;}
    .repair-spec-card:hover{background:rgba(255,255,255,.1);border-color:rgba(96,165,250,.4);transform:translateY(-3px);}
    @keyframes specSlideIn{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:none}}
    .repair-spec-icon{width:38px;height:38px;border-radius:10px;flex-shrink:0;background:linear-gradient(135deg,#186adc,#7c3aed);display:flex;align-items:center;justify-content:center;color:#fff;}
    .repair-spec-val{font-size:1.1rem;font-weight:800;color:#fff;}
    .repair-spec-label{font-size:.68rem;color:rgba(255,255,255,.5);margin-top:1px;}
    .repair-ticker{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.05);border:1px solid rgba(74,222,128,.2);border-radius:10px;padding:10px 14px;overflow:hidden;}
    .repair-ticker-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;flex-shrink:0;box-shadow:0 0 8px #4ade80;animation:tickerDotPulse 1s ease-in-out infinite;}
    @keyframes tickerDotPulse{0%,100%{opacity:1}50%{opacity:.3}}
    .repair-ticker-track{position:relative;flex:1;height:22px;overflow:hidden;}
    .repair-ticker-item{position:absolute;inset:0;color:rgba(255,255,255,.65);font-size:.72rem;opacity:0;animation:tickerScroll 12.5s linear infinite;white-space:nowrap;line-height:22px;}
    @keyframes tickerScroll{0%{opacity:0;transform:translateY(100%)}5%{opacity:1;transform:translateY(0)}18%{opacity:1;transform:translateY(0)}22%{opacity:0;transform:translateY(-100%)}100%{opacity:0;transform:translateY(-100%)}}
    .repair-cta-btn{display:inline-flex;align-items:center;gap:10px;background:linear-gradient(135deg,#186adc,#7c3aed);color:#fff;border:none;border-radius:14px;padding:14px 28px;font-weight:700;font-size:.95rem;box-shadow:0 8px 30px rgba(24,106,220,.4);transition:all .3s cubic-bezier(0.34,1.56,0.64,1);}
    .repair-cta-btn:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 14px 40px rgba(24,106,220,.5);color:#fff;}
    .repair-cta-arrow,.training-cta-arrow,.products-cta-arrow{transition:transform .3s ease;display:inline-block;}
    .repair-cta-btn:hover .repair-cta-arrow,.training-cta-btn:hover .training-cta-arrow,.products-cta-btn:hover .products-cta-arrow{transform:translateX(5px);}
    .badge-dark-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(96,165,250,.15);border:1px solid rgba(96,165,250,.3);color:#60a5fa;border-radius:99px;padding:5px 14px;font-size:.75rem;font-weight:700;}
    .badge-violet-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(124,58,237,.12);border:1px solid rgba(124,58,237,.3);color:#7c3aed;border-radius:99px;padding:5px 14px;font-size:.75rem;font-weight:700;}
    .badge-green-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(5,150,105,.12);border:1px solid rgba(5,150,105,.3);color:#059669;border-radius:99px;padding:5px 14px;font-size:.75rem;font-weight:700;}
    .txt-glow-blue{background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}
    .txt-glow-violet{background:linear-gradient(90deg,#7c3aed,#ec4899);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}
    .txt-glow-green{background:linear-gradient(90deg,#059669,#22d3ee);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}

    /* ══ TRAINING SHOWCASE ══════════════════════════════════════ */
    .training-showcase-section{padding:96px 0;}
    .training-showcase-grid{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center;}
    .training-circuit-bg{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(124,58,237,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(124,58,237,.07) 1px,transparent 1px);background-size:40px 40px;animation:circuitPulse 6s ease-in-out infinite;}
    @keyframes circuitPulse{0%,100%{opacity:.5}50%{opacity:1}}
    .skill-bar-row{animation:skillRowIn .5s cubic-bezier(0.34,1.56,0.64,1) both;}
    @keyframes skillRowIn{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
    .skill-bar-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;}
    .skill-bar-name{font-size:.82rem;font-weight:600;color:#1a1a2e;display:flex;align-items:center;gap:5px;}
    .skill-bar-pct{font-size:.75rem;font-weight:700;color:#7c3aed;}
    .skill-bar-track{height:8px;background:rgba(124,58,237,.1);border-radius:99px;overflow:hidden;}
    .skill-bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#7c3aed,#ec4899);box-shadow:0 0 8px rgba(124,58,237,.4);animation:skillFill 1.2s cubic-bezier(0.34,1.56,0.64,1) both;}
    @keyframes skillFill{from{width:0}}
    .training-badges-row{display:flex;flex-wrap:wrap;gap:8px;}
    .training-badge-chip{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid rgba(124,58,237,.2);border-radius:99px;padding:6px 14px;font-size:.75rem;font-weight:600;color:#4c1d95;box-shadow:0 2px 8px rgba(124,58,237,.1);transition:all .25s ease;}
    .training-badge-chip:hover{background:rgba(124,58,237,.08);transform:translateY(-2px);}
    .training-cta-btn{display:inline-flex;align-items:center;gap:10px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;border:none;border-radius:14px;padding:14px 28px;font-weight:700;font-size:.95rem;box-shadow:0 8px 30px rgba(124,58,237,.35);transition:all .3s cubic-bezier(0.34,1.56,0.64,1);}
    .training-cta-btn:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 14px 40px rgba(124,58,237,.5);color:#fff;}
    .training-visual{position:relative;display:flex;align-items:center;justify-content:center;height:380px;}
    .cert-card{background:#fff;border-radius:20px;border:2px solid rgba(124,58,237,.2);box-shadow:0 20px 60px rgba(124,58,237,.2);padding:24px;width:230px;animation:certFloat 5s ease-in-out infinite;position:relative;z-index:2;}
    @keyframes certFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-14px) rotate(2deg)}}
    .cert-header{display:flex;align-items:center;gap:10px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #f0e7ff;}
    .cert-body{display:flex;flex-direction:column;align-items:center;gap:12px;margin-bottom:16px;}
    .cert-seal{width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#ec4899);display:flex;align-items:center;justify-content:center;color:#fff;font-size:1.5rem;box-shadow:0 8px 20px rgba(124,58,237,.4);animation:sealPulse 2s ease-in-out infinite;}
    @keyframes sealPulse{0%,100%{box-shadow:0 8px 20px rgba(124,58,237,.4)}50%{box-shadow:0 8px 35px rgba(124,58,237,.7),0 0 0 6px rgba(124,58,237,.1)}}
    .cert-footer{display:flex;flex-direction:column;align-items:center;gap:2px;padding-top:12px;border-top:1px solid #f0e7ff;}
    .cert-stars{color:#f59e0b;letter-spacing:3px;font-size:.85rem;}
    .skill-node{position:absolute;display:flex;align-items:center;gap:5px;background:rgba(124,58,237,.1);border:1px solid rgba(124,58,237,.3);border-radius:20px;padding:7px 13px;font-size:.7rem;font-weight:600;color:#5b21b6;backdrop-filter:blur(8px);box-shadow:0 4px 15px rgba(124,58,237,.15);}
    .sn-1{top:5%;left:0;animation:snFloat 5s ease-in-out infinite;}
    .sn-2{top:20%;right:0;animation:snFloat 6s ease-in-out infinite .7s;}
    .sn-3{bottom:20%;left:0;animation:snFloat 5.5s ease-in-out infinite 1.2s;}
    .sn-4{bottom:5%;right:0;animation:snFloat 7s ease-in-out infinite 1.8s;}
    @keyframes snFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
    .skill-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;animation:linesRotate 20s linear infinite;}
    @keyframes linesRotate{to{transform:rotate(360deg)}}

    /* ══ PRODUCTS SHOWCASE ══════════════════════════════════════ */
    .products-showcase-section{padding:96px 0;}
    .products-dots-bg{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,rgba(5,150,105,.15) 1px,transparent 1px);background-size:28px 28px;animation:dotsPulse 4s ease-in-out infinite;}
    @keyframes dotsPulse{0%,100%{opacity:.6}50%{opacity:1}}
    .products-cards-row{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:40px 0;}
    .product-cat-card{position:relative;background:#fff;border:1px solid rgba(5,150,105,.12);border-radius:18px;padding:24px 20px;overflow:hidden;transition:all .35s cubic-bezier(0.34,1.56,0.64,1);cursor:pointer;animation:catCardIn .5s cubic-bezier(0.34,1.56,0.64,1) both;}
    @keyframes catCardIn{from{opacity:0;transform:scale(.9) translateY(16px)}to{opacity:1;transform:none}}
    .product-cat-card:hover{transform:translateY(-8px) scale(1.03);box-shadow:0 16px 40px rgba(0,0,0,.12);}
    .product-cat-blob{position:absolute;top:-30px;right:-30px;width:100px;height:100px;border-radius:50%;opacity:.12;filter:blur(30px);transition:opacity .3s ease;}
    .product-cat-card:hover .product-cat-blob{opacity:.25;}
    .product-cat-icon{font-size:2rem;margin-bottom:12px;display:flex;align-items:center;transition:transform .4s cubic-bezier(0.34,1.56,0.64,1);}
    .product-cat-card:hover .product-cat-icon{transform:scale(1.2) rotate(-5deg);}
    .product-cat-name{font-weight:700;font-size:.9rem;color:#1a1a2e;margin-bottom:4px;}
    .product-cat-count{font-size:.72rem;color:#888;}
    .product-cat-hover-bar{position:absolute;bottom:0;left:0;right:0;height:3px;transform:scaleX(0);transform-origin:left;transition:transform .35s ease;}
    .product-cat-card:hover .product-cat-hover-bar{transform:scaleX(1);}
    .products-delivery-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;background:#fff;border:1px solid rgba(5,150,105,.15);border-radius:16px;padding:20px 24px;box-shadow:0 4px 20px rgba(0,0,0,.05);}
    .delivery-feature{display:flex;align-items:center;gap:12px;}
    .delivery-icon{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#059669,#22d3ee);display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;transition:transform .3s cubic-bezier(0.34,1.56,0.64,1);}
    .delivery-feature:hover .delivery-icon{transform:rotate(-10deg) scale(1.1);}
    .delivery-label{font-size:.82rem;font-weight:700;color:#1a1a2e;}
    .delivery-sub{font-size:.68rem;color:#888;}
    .products-cta-btn{display:inline-flex;align-items:center;gap:10px;background:linear-gradient(135deg,#059669,#22d3ee);color:#fff;border:none;border-radius:14px;padding:14px 32px;font-weight:700;font-size:.95rem;box-shadow:0 8px 30px rgba(5,150,105,.3);transition:all .3s cubic-bezier(0.34,1.56,0.64,1);}
    .products-cta-btn:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 14px 40px rgba(5,150,105,.45);color:#fff;}
    @media(max-width:900px){
      .repair-showcase-grid{grid-template-columns:1fr;gap:40px;}
      .repair-phone-scene{height:280px;}
      .training-showcase-grid{grid-template-columns:1fr;gap:40px;}
      .training-visual{display:none;}
      .products-cards-row{grid-template-columns:repeat(2,1fr);}
      .products-delivery-strip{grid-template-columns:repeat(2,1fr);}
    }
    @media(max-width:540px){
      .products-cards-row{grid-template-columns:1fr 1fr;}
      .products-delivery-strip{grid-template-columns:1fr 1fr;}
    }

    /* ── Reduced motion ───────────────────────────────────────── */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {  transition-duration: 0.01ms !important; }
    }

    /* ── Reviews (combined) ───────────────────────────────────── */
    .reviews-combined-rating { display:flex; align-items:center; justify-content:center; gap:8px; margin-top:6px; flex-wrap:wrap; }
    .reviews-combined-num { font-weight:800; color:#1a1a2e; }
    .reviews-combined-count { color:#666; font-size:.82rem; }
    .google-rating-strip { display:flex; align-items:center; gap:14px; background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:14px 20px; margin-bottom:24px; box-shadow:0 4px 16px rgba(0,0,0,.05); flex-wrap:wrap; }
    .google-g-icon { width:28px; height:28px; }
    .google-rating-num { font-weight:800; font-size:1.05rem; color:#1a1a2e; display:flex; align-items:center; gap:8px; }
    .google-rating-sub { font-size:.78rem; color:#666; margin-top:2px; }
    .testimonial-card { position:relative; }
    .testimonial-source-badge { position:absolute; top:14px; right:14px; }
    .testimonial-source-badge img { width:18px; height:18px; }
    .reviews-empty-home { grid-column:1/-1; text-align:center; color:#888; font-size:.9rem; padding:24px; }

    /* ── Map ───────────────────────────────────────────────────── */
    .map-embed-wrap { border-radius:20px; overflow:hidden; box-shadow:0 12px 40px rgba(0,0,0,.1); border:1px solid #e5e7eb; }
    .map-embed-wrap iframe { display:block; }
    .map-embed-placeholder { display:flex; flex-direction:column; align-items:center; gap:10px; padding:60px 20px; color:#999; background:#fff; border:1px dashed #e5e7eb; border-radius:20px; }

  `]
})
export class HomeComponent implements OnInit, OnDestroy {
  private platform = inject(PlatformService);
  private auth     = inject(AuthService);
  private sanitizer = inject(DomSanitizer);

  // Scroll progress
  readonly scrollPercent = signal(0);
  private onScroll = () => {
    const el = document.documentElement;
    const scrolled = el.scrollTop || document.body.scrollTop;
    const total = el.scrollHeight - el.clientHeight;
    this.scrollPercent.set(total > 0 ? Math.round((scrolled / total) * 100) : 0);
  };

  isAdmin(): boolean {
    const role = this.auth.user?.()?.role;
    return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'STAFF';
  }

  get totalCarouselSlides(): number {
    return this.heroSlides().length > 0 ? this.heroSlides().length : 4;
  }

  readonly s               = signal<Record<string,string>>({});
  readonly featuredGallery = signal<GalleryItem[]>([]);
  readonly galleryCategories = signal<string[]>([]);
  readonly lightboxItem    = signal<GalleryItem | null>(null);
  readonly heroSlide       = signal(0);
  readonly carouselIndex   = signal(0);
  readonly heroSlides      = signal<GalleryItem[]>([]);

  // ── Reviews (site + Google combined) ──
  readonly homeReviewsData = signal<HomeReviewsResponse | null>(null);
  readonly reviewsSummary  = computed(() => this.homeReviewsData()?.summary ?? null);
  readonly homeGoogle      = computed(() => this.homeReviewsData()?.google ?? null);
  readonly mapEmbedUrl     = computed<SafeResourceUrl | null>(() => {
    const url = this.homeGoogle()?.mapsEmbedUrl;
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  // Merge site reviews + Google reviews into one normalized feed for the testimonials grid
  readonly combinedHomeReviews = computed<Array<{ id: string; source: 'SITE'|'GOOGLE'; rating: number; comment: string; reviewerName: string; targetName?: string }>>(() => {
    const data = this.homeReviewsData();
    if (!data) return [];
    const site = data.siteReviews.map(r => ({
      id: r.id, source: 'SITE' as const, rating: r.rating, comment: r.comment,
      reviewerName: r.reviewerName, targetName: r.targetName
    }));
    const google = (data.google.reviews || []).map((g: GoogleReviewItem, i: number) => ({
      id: 'g-' + i, source: 'GOOGLE' as const, rating: g.rating, comment: g.text,
      reviewerName: g.authorName, targetName: g.relativeTime
    }));
    // Interleave so neither source dominates, newest-ish first, cap at 6 for the home grid
    const merged: Array<{ id: string; source: 'SITE'|'GOOGLE'; rating: number; comment: string; reviewerName: string; targetName?: string }> = [];
    const max = Math.max(site.length, google.length);
    for (let i = 0; i < max; i++) {
      if (site[i]) merged.push(site[i]);
      if (google[i]) merged.push(google[i]);
    }
    return merged.slice(0, 6);
  });

  starString(rating: number): string {
    const full = Math.round(rating);
    return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
  }

  readonly carouselDots    = computed(() => {
    const n = this.heroSlides().length;
    return n > 0 ? Array(n).fill(0) : [0,1,2,3];
  });

  // Combine hero media from settings + featured gallery for slider
  readonly sliderItems = computed<GalleryItem[]>(() => {
    const feat = this.featuredGallery();
    if (feat.length > 0) return feat.slice(0, 8);
    // Fallback: generate from settings
    const settings = this.s();
    return [1,2,3].map(i => ({
      id: String(i),
      mediaType: (settings[`hero.media.${i}.type`]?.toLowerCase() === 'video' ? 'VIDEO' : 'IMAGE') as 'IMAGE'|'VIDEO',
      url: settings[`hero.media.${i}.url`] || '',
      thumbnailUrl: undefined,
      title: settings[`hero.media.${i}.caption`] || '',
      description: undefined,
      category: 'Featured',
      featured: true,
      sortOrder: i,
      createdAt: new Date().toISOString(),
    })).filter(x => x.url);
  });

  get slideTransform(): string {
    return 'translateX(-' + (this.heroSlide() * 100) + '%)';
  }

  get carouselTransform(): string {
    return 'translateX(-' + (this.carouselIndex() * 100) + '%)';
  }

  private sliderInterval: ReturnType<typeof setInterval> | null = null;
  private carouselInterval: ReturnType<typeof setInterval> | null = null;

  readonly trust = [
    {icon:'verified_user', label:'100% Genuine Parts'},
    {icon:'support_agent', label:'24/7 Support'},
    {icon:'workspace_premium', label:'Certified Training'},
    {icon:'payments', label:'Secure Payments'},
  ];

  readonly whyCards = [
    {emoji:'🔧', target:50000, suffix:'K+', label:'Repairs Done',        divBy:1000},
    {emoji:'🎓', target:2000,  suffix:'+',  label:'Students Trained',    divBy:1},
    {emoji:'⭐', target:4.9,   suffix:'★',  label:'Avg Rating',          decimals:1, divBy:1},
    {emoji:'🏆', target:10,    suffix:'+',  label:'Years in Business',    divBy:1},
  ];

  readonly services = [
    {icon:'build_circle',  iconClass:'service-icon icon-box-brand',   title:'Mobile Repair',     desc:'Expert screen, battery, charging port, camera, software & chip-level repair with real-time job tracking.', link:'/repairs', cta:'Book a Repair'},
    {icon:'school',        iconClass:'service-icon icon-box-violet',  title:'Training Courses',  desc:'Industry-recognised certification courses. Learn Android, iPhone repair and advanced chip-level techniques.', link:'/courses', cta:'Explore Courses'},
    {icon:'inventory_2',   iconClass:'service-icon icon-box-success', title:'Spare Parts Shop',  desc:'Quality-tested screens, batteries, flex cables, ICs and tools. Pan-India delivery in 3–5 days.', link:'/products', cta:'Shop Now'},
  ];

  readonly steps = [
    {title:'Book Online',     desc:'Fill device details and describe the problem online.'},
    {title:'Get Estimate',    desc:'Receive a transparent cost estimate within 2 hours.'},
    {title:'Repair & Track',  desc:'We fix it — track every step in real-time.'},
    {title:'Pickup & Pay',    desc:'Collect your device and pay securely via Razorpay.'},
  ];

  readonly reasons = [
    {icon:'verified',     title:'Certified Technicians',   desc:'All staff trained and certified with 3+ years hands-on experience.'},
    {icon:'timer',        title:'Fast Turnaround',         desc:'Most repairs completed within 24–48 hours. Express same-day available.'},
    {icon:'price_check',  title:'Transparent Pricing',     desc:'No hidden charges. Get a detailed estimate before we start.'},
    {icon:'security',     title:'30-Day Warranty',         desc:'Genuine parts with warranty on all repairs — quality guaranteed.'},
  ];

  readonly coursePreviews = [
    {badge:'Bestseller', badgeClass:'badge-accent', icon:'phone_android', bg:'linear-gradient(135deg,#186adc,#0b4599)', title:'Complete Mobile Repair Course', desc:'Master Android & iPhone repair from screen replacement to chip-level diagnostics.', price:'4,999', booking:'999'},
    {badge:'Advanced',   badgeClass:'badge-violet', icon:'memory',        bg:'linear-gradient(135deg,#7c3aed,#5b21b6)', title:'Chip-Level Board Repair',       desc:'Deep dive into motherboard repair, IC replacement and advanced diagnostics.', price:'7,999', booking:'1,499'},
    {badge:'New',        badgeClass:'badge-success',icon:'phone_iphone',  bg:'linear-gradient(135deg,#059669,#065f46)', title:'iPhone Repair Specialist',      desc:'Comprehensive iPhone repair covering all models from iPhone 7 to iPhone 15 Pro.', price:'5,999', booking:'1,199'},
  ];

  readonly galleryPreview = [
    {icon:'build_circle', label:'Repair Work',   bg1:'#186adc', bg2:'#0b4599'},
    {icon:'school',       label:'Training',      bg1:'#7c3aed', bg2:'#5b21b6'},
    {icon:'inventory_2',  label:'Accessories',   bg1:'#059669', bg2:'#065f46'},
    {icon:'event',        label:'Events',        bg1:'#d97706', bg2:'#92400e'},
    {icon:'emoji_events', label:'Achievements',  bg1:'#dc2626', bg2:'#991b1b'},
  ];

  readonly faqs = [
    {q:'How long does a typical mobile repair take?',      a:'Most screen, battery and charging port repairs are done within 2–4 hours. Complex board-level work may take 24–48 hours. We always give you a time estimate upfront.'},
    {q:'Do you provide warranty on repairs?',              a:'Yes — 30-day warranty on all repairs covering parts and labour. If the same issue returns within the period, we fix it free of charge.'},
    {q:'What are the enrollment requirements for training?',a:'No prior technical background is needed for basic courses. Chip-level courses recommend completing the basic module first. Minimum age is 16.'},
    {q:'Is the training certificate recognised?',          a:'Our certificates are recognised by industry partners and mobile service centres across India. Many graduates have launched their own businesses after the course.'},
    {q:'Do you deliver spare parts outside Pune?',         a:'Yes — we ship to all major cities across India. Standard delivery is 3–5 business days; express 1–2 day delivery is available for most pin codes.'},
    {q:'What payment methods do you accept?',              a:'UPI, Credit/Debit Cards, Net Banking and Cash on Delivery. Payments are processed securely via Razorpay.'},
  ];

  openFaq = -1;

  // ── Repair showcase data ─────────────────────────────────────
  readonly repairSpecs = [
    { icon: 'timer',          val: '2–4 hrs',  label: 'Avg Turnaround' },
    { icon: 'verified',       val: '30 Days',  label: 'Warranty' },
    { icon: 'build_circle',   val: '50,000+',  label: 'Repairs Done' },
    { icon: 'phone_android',  val: '200+',     label: 'Device Models' },
  ];
  readonly repairTicker = [
    '✅ Screen replaced — Samsung S23 · just now',
    '⚡ Battery swap — iPhone 14 · 3 min ago',
    '🔧 Board repaired — OnePlus 12 · 8 min ago',
    '📷 Camera fixed — Redmi Note 13 · 15 min ago',
    '💧 Water damage — Pixel 8 · 22 min ago',
  ];
  readonly repairStars = Array.from({ length: 60 }, (_, i) => {
    const size  = Math.random() * 2.5 + 0.5;
    const x     = Math.random() * 100;
    const y     = Math.random() * 100;
    const delay = Math.random() * 4;
    const dur   = Math.random() * 3 + 2;
    return `left:${x}%;top:${y}%;width:${size}px;height:${size}px;animation-delay:${delay}s;animation-duration:${dur}s`;
  });

  // ── Training showcase data ────────────────────────────────────
  readonly trainingSkills = [
    { icon: 'phone_android', name: 'Android Repair',    pct: 92 },
    { icon: 'phone_iphone',  name: 'iPhone Repair',     pct: 88 },
    { icon: 'memory',        name: 'Chip-Level / PCB',  pct: 76 },
    { icon: 'wifi',          name: 'Network Unlocking',  pct: 82 },
  ];
  readonly trainingBadges = [
    { emoji: '🏆', label: '2,000+ Graduates' },
    { emoji: '⭐', label: '4.9 Avg Rating'   },
    { emoji: '🎓', label: 'Certified Courses' },
    { emoji: '🚀', label: '85% Placed'        },
  ];

  // ── Product showcase data ─────────────────────────────────────
  readonly productCategories = [
    { icon: 'screen_rotation', name: 'Screens & LCDs',     count: '120+', c1: '#186adc', c2: '#0b4599' },
    { icon: 'battery_full',    name: 'Batteries',           count: '80+',  c1: '#059669', c2: '#065f46' },
    { icon: 'cable',           name: 'Flex Cables',         count: '200+', c1: '#7c3aed', c2: '#5b21b6' },
    { icon: 'memory',          name: 'ICs & Chips',         count: '150+', c1: '#d97706', c2: '#92400e' },
    { icon: 'build',           name: 'Repair Tools',        count: '60+',  c1: '#dc2626', c2: '#991b1b' },
    { icon: 'headphones',      name: 'Accessories',         count: '90+',  c1: '#0891b2', c2: '#164e63' },
  ];
  readonly deliveryFeatures = [
    { icon: 'local_shipping',  label: '3–5 Day Delivery',   sub: 'Pan-India shipping'   },
    { icon: 'verified',        name: 'Genuine Parts Only',  label: 'Genuine Parts',     sub: 'Quality tested'       },
    { icon: 'replay',          label: 'Easy Returns',       sub: '7-day return policy'  },
    { icon: 'security',        label: 'Secure Payments',    sub: 'UPI · Cards · COD'   },
  ];

  nextSlide(): void {
    const max = this.sliderItems().length;
    if (max <= 1) return;
    this.heroSlide.update(i => (i + 1) % max);
    this.restartTimer();
  }

  prevSlide(): void {
    const max = this.sliderItems().length;
    if (max <= 1) return;
    this.heroSlide.update(i => (i - 1 + max) % max);
    this.restartTimer();
  }

  goToSlide(i: number): void {
    this.heroSlide.set(i);
    this.restartTimer();
  }

  nextCarouselSlide(): void {
    this.carouselIndex.update(i => (i + 1) % this.totalCarouselSlides);
    this.restartCarouselTimer();
  }

  prevCarouselSlide(): void {
    this.carouselIndex.update(i => (i - 1 + this.totalCarouselSlides) % this.totalCarouselSlides);
    this.restartCarouselTimer();
  }

  goToCarouselSlide(i: number): void {
    this.carouselIndex.set(i);
    this.restartCarouselTimer();
  }

  private startCarouselTimer(): void {
    this.carouselInterval = setInterval(() => this.nextCarouselSlide(), 5000);
  }

  private restartCarouselTimer(): void {
    if (this.carouselInterval) clearInterval(this.carouselInterval);
    this.startCarouselTimer();
  }

  private startSliderTimer(): void {
    this.sliderInterval = setInterval(() => this.nextSlide(), 4500);
  }

  private restartTimer(): void {
    if (this.sliderInterval) clearInterval(this.sliderInterval);
    this.startSliderTimer();
  }

  openLightbox(item: GalleryItem): void { this.lightboxItem.set(item); }
  closeLightbox(): void { this.lightboxItem.set(null); }

  ngOnInit() {
    this.platform.publicSettings().subscribe({next: v => this.s.set(v.settings), error: () => {}});
    // Load Hero category for carousel
    this.platform.galleryItems({ category: 'Hero', size: 10 }).subscribe({
      next: res => {
        this.heroSlides.set(res.content);
        const n = res.content.length;
        if (n > 1) this.startCarouselTimer();
      },
      error: () => {}
    });

    this.platform.galleryFeatured().subscribe({
      next: items => {
        this.featuredGallery.set(items);
        if (items.length > 1) this.startSliderTimer();
      },
      error: () => { this.startSliderTimer(); }
    });
    this.platform.galleryCategories().subscribe({next: c => this.galleryCategories.set(c), error: () => {}});
    this.platform.homeReviews(9).subscribe({ next: data => this.homeReviewsData.set(data), error: () => {} });
    this.startCarouselTimer();
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  ngOnDestroy() {
    if (this.sliderInterval) clearInterval(this.sliderInterval);
    if (this.carouselInterval) clearInterval(this.carouselInterval);
    window.removeEventListener('scroll', this.onScroll);
  }
}