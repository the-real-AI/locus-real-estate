import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ListingApi } from '../../services/listing-api';
import { Listing } from '../../models/listing';
import { District } from '../../models/district';
import { ErrorMessagePipe } from '../../pipes/error-message.pipe';
import { PhotoSrcPipe } from '../../pipes/photo-src.pipe';

@Component({
  selector: 'app-listings-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ErrorMessagePipe, PhotoSrcPipe],
  templateUrl: './listings-page.html'
})
export class ListingsPage {
  private api = inject(ListingApi);

  items = signal<Listing[]>([]);
  total = signal<number>(0);
  page = signal<number>(1);
  pageSize = signal<number>(6);
  sort = signal<string>('new');
  selectedDistrictId = signal<number | undefined>(undefined);
  maxPrice = signal<number | undefined>(undefined);

  loading = signal<boolean>(false);
  error = signal<unknown | null>(null);

  districts = signal<District[]>([]);

  constructor() {
    this.loadDistricts();
    this.loadListings();
  }

  loadDistricts() {
    this.api.getDistricts().subscribe({
      next: (list) => this.districts.set(list),
      error: () => {}
    });
  }

  loadListings() {
    this.loading.set(true);
    this.error.set(null);

    this.api.getPage(
      this.page(),
      this.pageSize(),
      this.sort(),
      this.selectedDistrictId(),
      this.maxPrice()
    ).subscribe({
      next: (res) => {
        this.items.set(res.items || []);
        this.total.set(res.total || 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err);
        this.loading.set(false);
      }
    });
  }

  onFilterChange() {
    this.page.set(1);
    this.loadListings();
  }

  onSortChange(newSort: string) {
    this.sort.set(newSort);
    this.page.set(1);
    this.loadListings();
  }

  goToPage(newPage: number) {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.page.set(newPage);
    this.loadListings();
  }

  get totalPages(): number {
    return Math.ceil(this.total() / this.pageSize()) || 1;
  }
}
