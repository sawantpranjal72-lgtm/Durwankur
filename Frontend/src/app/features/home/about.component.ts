import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlatformService } from '../../core/services/platform.service';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
<section class="hero-dark hero-mesh" style="padding:72px 0 64px;">
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="badge badge-dark mb-4" style="background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.12);">
      <span class="i xs f" style="color:var(--c-accent);">info</span> About Us
    </div>
    <h1 class="display-xl mb-4" style="color:#fff;">Powering India's mobile<br><span class="grad-text">repair ecosystem</span></h1>
    <p style="color:rgba(255,255,255,.55);font-size:1rem;max-width:520px;line-height:1.75;">
      {{ s()['about.hero.text'] || "Since 2014, Durwankur Mobile Training Center has been training technicians, fixing devices, and supplying genuine parts. We're more than a repair shop - we're a community." }}
    </p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <!-- Mission/Vision -->
    <div class="grid-2 mb-10">
      <div class="feature-card">
        <div class="icon-box icon-box-brand lg mb-4"><span class="i md">flag</span></div>
        <h2 style="font-family:'Syne',sans-serif;font-size:1.3rem;font-weight:800;margin-bottom:12px;">Our Mission</h2>
        <p class="text-muted" style="line-height:1.8;">{{ s()['about.mission'] || 'To democratize mobile repair knowledge and make professional-grade repair services accessible and affordable for every Indian household and technician.' }}</p>
      </div>
      <div class="card p-8" style="background:#fff;border:1px solid var(--c-ink-200);color:var(--c-ink-900);">
        <div class="icon-box mb-4" style="background:var(--c-brand-light);color:var(--c-brand);width:56px;height:56px;border-radius:var(--r-md);"><span class="i md">visibility</span></div>
        <h2 style="font-family:'Syne',sans-serif;font-size:1.3rem;font-weight:800;margin-bottom:12px;">Our Vision</h2>
        <p style="color:var(--c-ink-600);line-height:1.8;">{{ s()['about.vision'] || 'To be the #1 platform connecting mobile repair technicians, training institutes, and customers across India.' }}</p>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid-4 mb-10">
      @for (stat of stats; track stat.label) {
        <div class="card p-6 text-center card-hover">
          <div style="font-size:2rem;margin-bottom:8px;">{{ stat.emoji }}</div>
          <div class="font-display" style="font-size:1.8rem;font-weight:800;color:var(--c-ink-900);">{{ stat.value }}</div>
          <div class="text-sm text-muted mt-1">{{ stat.label }}</div>
        </div>
      }
    </div>

    <!-- Team -->
    <div class="text-center mb-8">
      <div class="badge badge-brand mb-3">Our Team</div>
      <h2 class="display-lg">The people behind Durwankur Mobile Training Center</h2>
    </div>
    <div class="grid-3">
      @for (m of team; track m.name) {
        <div class="card p-6 text-center card-hover">
          <div class="avatar xl" style="margin:0 auto 16px;">{{ m.name.charAt(0) }}</div>
          <h3 style="font-weight:800;font-size:.975rem;margin-bottom:4px;">{{ m.name }}</h3>
          <span class="badge badge-brand mb-3">{{ m.role }}</span>
          <p class="text-sm text-muted" style="line-height:1.7;">{{ m.bio }}</p>
        </div>
      }
    </div>
  </div>
</section>

<section style="background:var(--c-brand);padding:72px 0;position:relative;overflow:hidden;">
  <div style="position:absolute;inset:0;background:radial-gradient(ellipse 60% 80% at 50% 50%,rgba(255,255,255,.12) 0%,transparent 60%);pointer-events:none;"></div>
  <div class="wrap text-center" style="position:relative;z-index:1;">
    <h2 class="display-xl mb-4" style="color:#fff;">Ready to work with us?</h2>
    <div class="flex gap-4 justify-center flex-wrap mt-6">
      <a routerLink="/contact" class="btn btn-primary btn-xl"><span class="i sm">mail</span> Contact Us</a>
      <a routerLink="/courses" class="btn btn-outline-white btn-xl"><span class="i sm">school</span> View Courses</a>
    </div>
  </div>
</section>
  `
})
export class AboutComponent implements OnInit {
  private platform = inject(PlatformService);
  readonly s = signal<Record<string,string>>({});

  readonly stats = [
    { emoji:'🔧', value:'50K+', label:'Repairs Done' },
    { emoji:'🎓', value:'2K+',  label:'Technicians Trained' },
    { emoji:'⭐', value:'4.9',  label:'Average Rating' },
    { emoji:'🏆', value:'10+',  label:'Years in Business' },
  ];

  readonly team = [
    { name:'Durwankur Joshi',  role:'Founder & CEO',        bio:'15+ years in mobile repair. Built Durwankur Mobile Training Center from a single shop to a national platform.' },
    { name:'Priya Sharma',     role:'Head of Training',     bio:'Certified trainer with 200+ batches conducted across Maharashtra and Gujarat.' },
    { name:'Rohit Desai',      role:'Technical Director',   bio:'Expert in chip-level repair and motherboard diagnostics. Author of flagship training curriculum.' },
  ];

  ngOnInit() { this.platform.publicSettings().subscribe(v => this.s.set(v.settings)); }
}
