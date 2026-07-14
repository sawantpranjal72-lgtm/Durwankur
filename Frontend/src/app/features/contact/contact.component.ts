import { CommonModule } from '@angular/common';
import { Component, inject, signal,OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PlatformService } from '../../core/services/platform.service';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule,MediaUrlPipe],
  template: `
<!-- Hero -->
<section class="hero-dark hero-mesh contact-hero">
  <div class="wrap" style="position:relative;z-index:1;">
    <div class="badge badge-dark mb-4" style="background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.12);">
      <span class="i xs f" style="color:var(--c-accent);">mail</span>
      Contact Us
    </div>

    <h1 class="display-xl mb-3" style="color:#fff;">Let's talk</h1>

    <p class="hero-text"
       style="color:rgba(255,255,255,.55);font-size:1rem;max-width:460px;line-height:1.7;">
      Have a question, need a repair estimate, or want to enroll? We're always happy to help.
    </p>
  </div>
</section>

<section class="section">
  <div class="wrap">

    <div class="contact-layout">

      <!-- Form -->
      <div class="card-lifted contact-card">

        <h2 style="font-family:'Syne',sans-serif;font-size:1.3rem;font-weight:800;margin-bottom:24px;">
          Send us a message
        </h2>

        @if (submitted()) {

        <div style="background:var(--c-success-bg);border:1px solid rgba(22,163,74,.25);border-radius:var(--r-lg);padding:40px;text-align:center;" class="anim-bounce">

          <div class="icon-box icon-box-success xl round" style="margin:0 auto 16px;">
            <span class="i xl f">check_circle</span>
          </div>

          <h3 style="font-weight:800;color:var(--c-success);margin-bottom:8px;">
            Message sent!
          </h3>

          <p class="text-sm text-muted">
            We'll get back to you within 2 business hours.
          </p>

          <button class="btn btn-success btn-sm mt-4"
                  (click)="submitted.set(false)">
            Send another
          </button>

        </div>

        } @else {

        <form [formGroup]="form"
              (ngSubmit)="submit()"
              style="display:flex;flex-direction:column;gap:16px;">

          <div class="stack-mobile">

            <div class="field">

              <label class="label">
                Full Name
                <span style="color:var(--c-error);">*</span>
              </label>

              <input
                class="input"
                formControlName="name"
                placeholder="Your name"
                [class.error]="form.get('name')?.invalid && form.get('name')?.touched">

              @if (form.get('name')?.hasError('required') &&
              form.get('name')?.touched) {

              <span style="color:var(--c-error);font-size:.75rem;margin-top:3px;display:block;">
                Name is required
              </span>

              }

            </div>

            <div class="field">

              <label class="label">
                Email
                <span style="color:var(--c-error);">*</span>
              </label>

              <input
                class="input"
                type="email"
                formControlName="email"
                placeholder="you@example.com"
                [class.error]="form.get('email')?.invalid && form.get('email')?.touched">

              @if (form.get('email')?.touched) {

              @if (form.get('email')?.hasError('required')) {

              <span style="color:var(--c-error);font-size:.75rem;margin-top:3px;display:block;">
                Email is required
              </span>

              } @else if (form.get('email')?.hasError('email')) {

              <span style="color:var(--c-error);font-size:.75rem;margin-top:3px;display:block;">
                Enter a valid email address
              </span>

              }

              }

            </div>

          </div>

          <div class="field">
            <label class="label">Phone</label>

            <input
              class="input"
              type="tel"
              formControlName="phone"
              placeholder="+91 99999 99999">
          </div>

          <div class="field">

            <label class="label">
              Subject
              <span style="color:var(--c-error);">*</span>
            </label>

            <select
              class="select"
              formControlName="subject"
              [class.error]="form.get('subject')?.invalid && form.get('subject')?.touched">

              <option value="">Select a topic…</option>
              <option value="Repair Inquiry">Repair Inquiry</option>
              <option value="Course Enrollment">Course Enrollment</option>
              <option value="Spare Parts">Spare Parts Order</option>
              <option value="Payment Issue">Payment Issue</option>
              <option value="Other">Other</option>

            </select>

          </div>

          <div class="field">

            <label class="label">
              Message
              <span style="color:var(--c-error);">*</span>
            </label>

            <textarea
              class="textarea"
              formControlName="message"
              rows="5"
              placeholder="Describe your query in detail…"
              [class.error]="form.get('message')?.invalid && form.get('message')?.touched">
            </textarea>

          </div>

          <button
            class="btn btn-primary btn-lg w-full justify-center"
            type="submit"
            [disabled]="form.invalid || sending()">

            @if (sending()) {
            <div class="spinner white sm"></div>
            } @else {
            <span class="i sm">send</span>
            }

            Send Message

          </button>

        </form>

        }

      </div>

      <!-- Sidebar -->

      <div class="contact-sidebar">

        @for (info of contactCards; track info.label) {

        <div class="card p-5 flex items-start gap-4 card-hover">

          <div class="icon-box icon-box-brand">
            <span class="i sm">{{ info.icon }}</span>
          </div>

          <div>

            <div style="font-weight:700;font-size:.875rem;color:var(--c-ink-900);margin-bottom:4px;">
              {{ info.label }}
            </div>

            @for (line of info.lines; track line) {
            <div class="text-sm text-muted">{{ line }}</div>
            }

          </div>

        </div>

        }

        <!-- Hours -->

        <div class="card p-5">

          <h3 style="font-weight:700;font-size:.875rem;margin-bottom:14px;display:flex;align-items:center;gap:6px;">
            <span class="i xs">schedule</span>
            Business Hours
          </h3>

          @for (h of hours; track h.day) {

          <div class="flex justify-between"
               style="padding:7px 0;border-bottom:1px solid var(--c-ink-50);font-size:.84rem;">

            <span class="text-muted">{{ h.day }}</span>

            <span style="font-weight:600;color:var(--c-ink-900);">
              {{ h.time }}
            </span>

          </div>

          }

        </div>

        <!-- WhatsApp -->

        <div class="whatsapp-card"
             style="background:linear-gradient(135deg,#25D366,#128C7E);border-radius:var(--r-lg);padding:20px;color:#fff;text-align:center;">

          <span class="i lg f" style="display:block;margin-bottom:8px;">
            chat
          </span>

          <div style="font-weight:700;margin-bottom:4px;">
            Quick WhatsApp Support
          </div>

          <div style="font-size:.82rem;opacity:.85;margin-bottom:16px;">
            Get instant help from our team
          </div>

          <a href="https://wa.me/919028770001"
             target="_blank"
             class="btn btn-white btn-sm w-full justify-center">

            <span class="i xs">chat</span>

            Chat Now

          </a>

        </div>

      </div>

    </div>

  </div>
</section>
   `,
  styles: [`
    .contact-hero{
    padding:64px 0 56px;
}

.contact-layout{
    display:grid;
    grid-template-columns:1fr 400px;
    gap:40px;
    align-items:start;
}

.contact-card{
    padding:36px;
}

.contact-sidebar{
    display:flex;
    flex-direction:column;
    gap:16px;
}

.stack-mobile{
    display:grid;
    grid-template-columns:repeat(2,1fr);
    gap:16px;
}

@media(max-width:992px){

.contact-layout{
    grid-template-columns:1fr;
}

}

@media(max-width:768px){

.contact-hero{
    padding:48px 20px;
    text-align:center;
}

.hero-text{
    max-width:100%!important;
    margin:auto;
}

.contact-card{
    padding:22px;
}

.stack-mobile{
    grid-template-columns:1fr;
}

.btn{
    width:100%;
}

.input,
.select,
.textarea{
    font-size:16px;
}

}

@media(max-width:480px){

.contact-hero{
    padding:40px 16px;
}

.contact-card{
    padding:18px;
}

.whatsapp-card{
    padding:18px!important;
}

.card{
    padding:18px!important;
}

}

 `]
})
export class ContactComponent implements OnInit, OnDestroy{

  ngOnInit() {
      const viewport = document.querySelector('meta[name="viewport"]');
      document.querySelector('meta[name="viewport"]');
      viewport?.setAttribute('content','width=device-width, initial-scale=1.0, maximum-scale=1.0,user-scalable=no');
  }

  ngOnDestroy() {
      const viewport = document.querySelector('meta[name="viewport"]');
      viewport?.setAttribute('content','width=device-width, initial-scale=1.0');
  }

  private fb = inject(FormBuilder);
  private platform = inject(PlatformService);
  private snack = inject(MatSnackBar);

  readonly submitted = signal(false);
  readonly sending   = signal(false);

  readonly form = this.fb.nonNullable.group({
    name:    ['', Validators.required],
    email:   ['', [Validators.required, Validators.email]],
    phone:   [''],
    subject: ['', Validators.required],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  readonly contactCards = [
    { icon:'call',        label:'Phone',   lines:['+91 90287 70001', 'Available 9AM – 7PM'] },
    { icon:'mail',        label:'Email',   lines:['info@durwankurtraining.in', 'support@durwankurtraining.in'] },
    { icon:'location_on', label:'Address', lines:['Shop No. 25, 41 City Hub', 'Gadital, Pune 411028'] },
  ];

  readonly hours = [
    { day:'Monday – Friday', time:'9:00 AM – 7:00 PM' },
    { day:'Saturday',        time:'10:00 AM – 6:00 PM' },
    { day:'Sunday',          time:'Closed' },
  ];

  submit(): void {
    if (this.form.invalid) return;
    this.sending.set(true);
    this.platform.contact(this.form.getRawValue()).subscribe({
      next:  () => { this.sending.set(false); this.submitted.set(true); },
      error: (e) => { this.sending.set(false); this.snack.open(e?.error?.message || 'Failed to send', 'Close', { duration: 4000 }); }
    });
  }
}
