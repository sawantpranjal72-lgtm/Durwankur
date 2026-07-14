import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({ selector: '[appTilt]', standalone: true })
export class TiltDirective {
  private el = inject(ElementRef<HTMLElement>);

  @HostListener('mousemove', ['$event'])
  onMove(e: MouseEvent) {
    const r    = this.el.nativeElement.getBoundingClientRect();
    const cx   = r.left + r.width  / 2;
    const cy   = r.top  + r.height / 2;
    const rotX = ((e.clientY - cy) / (r.height / 2)) * -6;
    const rotY = ((e.clientX - cx) / (r.width  / 2)) *  6;
    this.el.nativeElement.style.transform =
      `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(4px)`;
    this.el.nativeElement.style.transition = 'transform 0.1s ease';
  }

  @HostListener('mouseleave')
  onLeave() {
    this.el.nativeElement.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateZ(0)';
    this.el.nativeElement.style.transition = 'transform 0.4s ease';
  }
}
