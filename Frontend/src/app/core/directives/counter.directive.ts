import { Directive, ElementRef, Input, OnInit, OnDestroy, inject } from '@angular/core';

@Directive({ selector: '[appCounter]', standalone: true })
export class CounterDirective implements OnInit, OnDestroy {
  @Input({ required: true }) target!: number;
  @Input() duration = 1600;
  @Input() decimals = 0;
  @Input() prefix = '';
  @Input() suffix = '';

  private el = inject(ElementRef<HTMLElement>);
  private observer!: IntersectionObserver;
  private raf = 0;

  ngOnInit() {
    if (typeof IntersectionObserver === 'undefined') { this.render(this.target); return; }
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { this.observer.disconnect(); this.animate(); }
    }, { threshold: 0.5 });
    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy() { this.observer?.disconnect(); cancelAnimationFrame(this.raf); }

  private animate() {
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / this.duration, 1);
      const e = 1 - Math.pow(1 - p, 3);
      this.render(this.target * e);
      if (p < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private render(v: number) {
    const s = this.decimals > 0 ? v.toFixed(this.decimals) : Math.floor(v).toLocaleString('en-IN');
    this.el.nativeElement.textContent = this.prefix + s + this.suffix;
  }
}
