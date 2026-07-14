import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Enrollment } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';

@Component({
  selector: 'app-my-courses',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
<div class="wrap" style="padding:40px 0 72px;">
  <div class="flex justify-between items-center mb-7 flex-wrap gap-3">
    <h1 style="font-family:'Syne',sans-serif;font-size:1.8rem;font-weight:800;margin:0;">My Courses</h1>
    <a routerLink="/courses" class="btn btn-primary btn-sm"><span class="i xs">add</span> Browse Courses</a>
  </div>
  @if (enrollments().length === 0) {
    <div class="card" style="padding:80px;text-align:center;border-radius:var(--r-xl);">
      <span class="i" style="font-size:60px;color:var(--c-ink-200);display:block;margin-bottom:16px;">school</span>
      <h3 style="font-weight:700;color:var(--c-ink-500);margin-bottom:8px;">No enrollments yet</h3>
      <p class="text-sm text-muted mb-6">Enroll in a course to start your learning journey</p>
      <a routerLink="/courses" class="btn btn-primary"><span class="i sm">school</span> Browse Courses</a>
    </div>
  } @else {
    <div class="grid-3">
      @for (e of enrollments(); track e.id) {
        <div class="course-card">
          <div class="course-ribbon"></div>
          <div style="padding:20px;flex:1;display:flex;flex-direction:column;">
            <span class="chip mb-3" [class]="'chip-'+e.status">{{ e.status }}</span>
            <h3 style="font-weight:800;font-size:.975rem;margin-bottom:8px;line-height:1.4;">{{ e.courseTitle }}</h3>
            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;font-size:.8rem;color:var(--c-ink-600);">
              <div class="flex items-center gap-2"><span class="i xs">confirmation_number</span>{{ e.enrollmentNumber || 'Enrollment pending' }}</div>
              <div class="flex items-center gap-2"><span class="i xs">event</span>{{ e.batchCode || 'Batch assignment pending' }} @if (e.batchTitle) { <span>Â· {{ e.batchTitle }}</span> }</div>
              @if (e.statusNote) { <div class="flex items-start gap-2"><span class="i xs">info</span><span>{{ e.statusNote }}</span></div> }
            </div>
            <div class="text-xs text-muted mb-3">Enrolled: {{ e.enrolledAt | date:'d MMM yyyy' }} · Paid: {{ e.amountPaid | currency:'INR':'₹':'1.0-0' }}</div>
            @if (e.status === 'COMPLETED') {
              <div style="display:flex;align-items:center;gap:6px;color:var(--c-success);font-size:.82rem;font-weight:700;background:var(--c-success-bg);padding:8px 12px;border-radius:var(--r-xs);">
                <span class="i xs f">workspace_premium</span> Certificate Earned
              </div>
            }
          </div>
        </div>
      }
    </div>
  }
</div>
  `
})
export class MyCoursesComponent implements OnInit {
  private platform = inject(PlatformService);
  readonly enrollments = signal<Enrollment[]>([]);
  ngOnInit(): void { this.platform.myEnrollments().subscribe(p => this.enrollments.set(p.content)); }
}
