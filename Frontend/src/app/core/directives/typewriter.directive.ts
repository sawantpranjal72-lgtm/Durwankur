import { Directive, ElementRef, Input, OnInit, OnDestroy, inject } from '@angular/core';

@Directive({ selector: '[appTypewriter]', standalone: true })
export class TypewriterDirective implements OnInit, OnDestroy {
  @Input({ required: true }) words!: string[];
  @Input() speed    = 80;
  @Input() pause    = 1800;
  @Input() deleteSp = 40;

  private el      = inject(ElementRef<HTMLElement>);
  private timer!: ReturnType<typeof setTimeout>;
  private wIdx    = 0;
  private cIdx    = 0;
  private deleting = false;
  private running  = false;
  private observer!: IntersectionObserver;

  ngOnInit() {
    if (typeof IntersectionObserver === 'undefined') { this.start(); return; }
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !this.running) { this.running = true; this.start(); }
    }, { threshold: 0.3 });
    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy() { clearTimeout(this.timer); this.observer?.disconnect(); }

  private start() {
    const word = this.words[this.wIdx];
    const el   = this.el.nativeElement;

    if (!this.deleting && this.cIdx <= word.length) {
      el.textContent = word.slice(0, this.cIdx++);
      this.timer = setTimeout(() => this.start(), this.speed);
    } else if (!this.deleting && this.cIdx > word.length) {
      this.deleting = true;
      this.timer = setTimeout(() => this.start(), this.pause);
    } else if (this.deleting && this.cIdx >= 0) {
      el.textContent = word.slice(0, this.cIdx--);
      this.timer = setTimeout(() => this.start(), this.deleteSp);
    } else {
      this.deleting = false;
      this.wIdx = (this.wIdx + 1) % this.words.length;
      this.timer = setTimeout(() => this.start(), 300);
    }
  }
}
