import { Component, OnInit, signal } from '@angular/core';
import { PlatformService } from '../../core/services/platform.service';
import { GalleryItem } from '../../core/models';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  heroSlide = signal(0);

  sliderItems = signal<GalleryItem[]>([]);

  constructor(
    private platformService: PlatformService
  ) {}

  ngOnInit(): void {

    this.loadGallerySlider();

    setInterval(() => {
      this.nextSlide();
    }, 5000);

  }

  loadGallerySlider(): void {

    this.platformService.galleryFeatured().subscribe({
      next: (data) => {

        console.log('Gallery Data', data);

        this.sliderItems.set(data);

      },
      error: (err) => {
        console.error(err);
      }
    });

  }

  get slideTransform(): string {
    return `translateX(-${this.heroSlide() * 100}%)`;
  }

  nextSlide(): void {

    const items = this.sliderItems();

    if (!items.length) return;

    this.heroSlide.update(
      current => (current + 1) % items.length
    );

  }

  prevSlide(): void {

    const items = this.sliderItems();

    if (!items.length) return;

    this.heroSlide.update(
      current => (current - 1 + items.length) % items.length
    );

  }

  goToSlide(index: number): void {
    this.heroSlide.set(index);
  }

}