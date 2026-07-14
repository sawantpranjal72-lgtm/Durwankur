import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Converts relative API media paths (e.g. /api/files/media/xxx.png)
 * to absolute URLs using the configured API server origin.
 * Usage: [src]="item.url | mediaUrl"
 */
@Pipe({ name: 'mediaUrl', standalone: true, pure: true })
export class MediaUrlPipe implements PipeTransform {
  private readonly origin = environment.apiUrl.replace(/\/api$/, '');

  transform(url: string | null | undefined): string {
    if (!url) return '';
    return url.startsWith('/') ? this.origin + url : url;
  }
}
