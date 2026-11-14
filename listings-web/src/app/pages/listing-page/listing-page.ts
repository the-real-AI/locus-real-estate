import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ListingApi } from '../../services/listing-api';
import { AuthService } from '../../services/auth.service';
import { Listing } from '../../models/listing';
import { ErrorMessagePipe } from '../../pipes/error-message.pipe';
import { PhotoSrcPipe } from '../../pipes/photo-src.pipe';

@Component({
  selector: 'app-listing-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ErrorMessagePipe, PhotoSrcPipe],
  templateUrl: './listing-page.html'
})
export class ListingPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ListingApi);
  auth = inject(AuthService);

  listing = signal<Listing | null>(null);
  loading = signal<boolean>(true);
  error = signal<unknown | null>(null);
  uploading = signal<boolean>(false);
  uploadError = signal<string | null>(null);

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadListing(id);
    } else {
      this.error.set({ status: 404 });
      this.loading.set(false);
    }
  }

  loadListing(id: number) {
    this.loading.set(true);
    this.error.set(null);
    this.api.getById(id).subscribe({
      next: (item) => {
        this.listing.set(item);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err);
        this.loading.set(false);
      }
    });
  }

  deleteListing() {
    const item = this.listing();
    if (!item || !confirm('Вы уверены, что хотите удалить это объявление?')) return;

    this.api.delete(item.id).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        alert('Ошибка при удалении: ' + (err?.error?.title || 'Нет прав на удаление'));
      }
    });
  }

  onPhotoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const item = this.listing();
    if (!item) return;

    this.uploading.set(true);
    this.uploadError.set(null);

    this.api.uploadPhoto(item.id, file).subscribe({
      next: (res) => {
        this.listing.update(current => current ? { ...current, photoUrl: res.url, imageUrl: res.url } : null);
        this.uploading.set(false);
      },
      error: (err) => {
        const msg = err?.error?.errors?.file?.[0] || 'Ошибка загрузки фотографии';
        this.uploadError.set(msg);
        this.uploading.set(false);
      }
    });
  }
}
