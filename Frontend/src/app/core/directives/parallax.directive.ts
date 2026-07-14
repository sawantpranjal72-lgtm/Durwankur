import { Directive, ElementRef, Input, OnInit, OnDestroy, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({ selector: '[appParallax]', standalone: true })
export class ParallaxDirective implements OnInit, OnDestroy {
  @Input() speed = 0.3;
  private el      = inject(ElementRef<HTMLElement>);
  private platform = inject(PLATFORM_ID);
  private bound!: () => void;

  ngOnInit() {
    if (!isPlatformBrowser(this.platform)) return;
    this.bound = () => {
      const rect = this.el.nativeElement.getBoundingClientRect();
      const vis  = rect.top / window.innerHeight;
      const y    = vis * this.speed * 80;
      this.el.nativeElement.style.transform = `translateY(${y}px)`;
    };
    window.addEventListener('scroll', this.bound, { passive: true });
  }

  ngOnDestroy() {
    if (this.bound) window.removeEventListener('scroll', this.bound);
  }
}
