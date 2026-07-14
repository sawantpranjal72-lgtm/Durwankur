import { Directive, OnInit, OnDestroy, inject, PLATFORM_ID, Renderer2 } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({ selector: '[appScrollProgress]', standalone: true })
export class ScrollProgressDirective implements OnInit, OnDestroy {
  private platform = inject(PLATFORM_ID);
  private renderer = inject(Renderer2);
  private bar!: HTMLElement;
  private onScroll = () => {
    const doc = document.documentElement;
    const scrolled = doc.scrollTop;
    const total    = doc.scrollHeight - doc.clientHeight;
    const pct      = total > 0 ? Math.round((scrolled / total) * 100) : 0;
    this.renderer.setStyle(this.bar, 'width', pct + '%');
  };

  ngOnInit() {
    if (!isPlatformBrowser(this.platform)) return;
    this.bar = this.renderer.createElement('div');
    this.renderer.addClass(this.bar, 'scroll-progress');
    this.renderer.setStyle(this.bar, 'width', '0%');
    this.renderer.appendChild(document.body, this.bar);
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  ngOnDestroy() {
    window.removeEventListener('scroll', this.onScroll);
    this.bar?.remove();
  }
}
