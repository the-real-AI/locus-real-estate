import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

@Pipe({
  name: 'photoSrc',
  standalone: true
})
export class PhotoSrcPipe implements PipeTransform {
  transform(value?: string | null): string {
    if (!value) return '/images/default_apartment.png';
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    return `${environment.apiUrl}${value.startsWith('/') ? '' : '/'}${value}`;
  }
}
