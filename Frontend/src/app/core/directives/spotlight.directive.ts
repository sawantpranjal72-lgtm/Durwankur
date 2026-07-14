import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({ selector: '[appSpotlight]', standalone: true })
export class SpotlightDirective {
  private el = inject(ElementRef<HTMLElement>);

  @HostListener('mousemove', ['$event'])
  onMove(e: MouseEvent) {
    const r = this.el.nativeElement.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width)  * 100;
    const y = ((e.clientY - r.top)  / r.height) * 100;
    this.el.nativeElement.style.setProperty('--sx', `${x}%`);
    this.el.nativeElement.style.setProperty('--sy', `${y}%`);
    this.el.nativeElement.classList.add('spotlight-active');
  }

  @HostListener('mouseleave')
  onLeave() { this.el.nativeElement.classList.remove('spotlight-active'); }
}
