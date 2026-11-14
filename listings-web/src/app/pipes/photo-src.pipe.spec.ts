import { describe, it, expect } from 'vitest';
import { PhotoSrcPipe } from './photo-src.pipe';
import { environment } from '../../environments/environment';

describe('PhotoSrcPipe', () => {
  it('добавляет адрес API к относительному пути файла', () => {
    const pipe = new PhotoSrcPipe();
    const result = pipe.transform('/uploads/a.jpg');
    expect(result).toBe(`${environment.apiUrl}/uploads/a.jpg`);
  });

  it('сохраняет абсолютные http/https ссылки', () => {
    const pipe = new PhotoSrcPipe();
    const result = pipe.transform('https://example.com/photo.jpg');
    expect(result).toBe('https://example.com/photo.jpg');
  });

  it('возвращает заглушку при пустом значении', () => {
    const pipe = new PhotoSrcPipe();
    const result = pipe.transform(null);
    expect(result).toBe('/images/default_apartment.png');
  });
});
