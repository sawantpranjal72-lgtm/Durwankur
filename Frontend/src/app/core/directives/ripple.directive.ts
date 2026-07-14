import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({ selector: '[appRipple]', standalone: true })
export class RippleDirective {
  private el = inject(ElementRef<HTMLElement>);

  @HostListener('click', ['$event'])
  onClick(e: MouseEvent) {
    const host = this.el.nativeElement;
    host.style.position = 'relative';
    host.style.overflow = 'hidden';
    const r = host.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const x = e.clientX - r.left - size / 2;
    const y = e.clientY - r.top  - size / 2;
    const span = document.createElement('span');
    span.style.cssText = `position:absolute;border-radius:50%;background:rgba(255,255,255,.35);
      width:${size}px;height:${size}px;left:${x}px;top:${y}px;
      transform:scale(0);opacity:1;pointer-events:none;
      animation:ripple-anim .55s ease-out forwards;`;
    host.appendChild(span);
    span.addEventListener('animationend', () => span.remove());
  }
}
