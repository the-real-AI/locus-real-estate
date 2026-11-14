import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ListingApi } from '../../services/listing-api';
import { District } from '../../models/district';
import { getFieldErrors, getFirstFieldError } from '../../utils/problem-details';

@Component({
  selector: 'app-listing-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './listing-form-page.html'
})
export class ListingFormPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ListingApi);

  isEdit = signal<boolean>(false);
  listingId = signal<number | null>(null);

  title = signal<string>('');
  price = signal<number | null>(null);
  rooms = signal<number>(2);
  districtId = signal<number | null>(null);
  districtName = signal<string>('Чиланзар');
  address = signal<string>('');

  districts = signal<District[]>([]);
  saving = signal<boolean>(false);
  serverErrors = signal<Record<string, string[]>>({});
  generalError = signal<string | null>(null);

  constructor() {
    this.loadDistricts();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.listingId.set(Number(id));
      this.loadListingData(Number(id));
    }
  }

  loadDistricts() {
    this.api.getDistricts().subscribe({
      next: (list) => {
        this.districts.set(list);
        if (list.length > 0 && !this.districtId()) {
          this.districtId.set(list[0].id);
          this.districtName.set(list[0].name);
        }
      }
    });
  }

  loadListingData(id: number) {
    this.api.getById(id).subscribe({
      next: (item) => {
        this.title.set(item.title);
        this.price.set(item.price);
        this.rooms.set(item.rooms);
        this.address.set(item.address);
        this.districtName.set(item.district);
      },
      error: () => {
        this.generalError.set('Не удалось загрузить данные для редактирования');
      }
    });
  }

  onDistrictChange(id: number) {
    this.districtId.set(id);
    const found = this.districts().find(d => d.id === id);
    if (found) this.districtName.set(found.name);
  }

  getError(field: string): string | null {
    return getFirstFieldError(this.serverErrors(), field);
  }

  onSubmit() {
    this.serverErrors.set({});
    this.generalError.set(null);

    // Базовая клиентская валидация
    if (!this.title().trim()) {
      this.serverErrors.set({ title: ['Укажите заголовок объявления'] });
      return;
    }
    if (!this.price() || this.price()! <= 0) {
      this.serverErrors.set({ price: ['Цена должна быть больше нуля'] });
      return;
    }
    if (!this.address().trim()) {
      this.serverErrors.set({ address: ['Укажите точный адрес'] });
      return;
    }

    this.saving.set(true);

    const payload = {
      title: this.title(),
      price: this.price()!,
      rooms: this.rooms(),
      district: this.districtName(),
      districtId: this.districtId() ?? undefined,
      address: this.address()
    };

    if (this.isEdit()) {
      this.api.update(this.listingId()!, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.router.navigate(['/listings', this.listingId()!]);
        },
        error: (err) => {
          this.saving.set(false);
          this.handleError(err);
        }
      });
    } else {
      this.api.create(payload).subscribe({
        next: (created) => {
          this.saving.set(false);
          this.router.navigate(['/listings', created.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.handleError(err);
        }
      });
    }
  }

  private handleError(err: any) {
    const fieldErrs = getFieldErrors(err);
    if (Object.keys(fieldErrs).length > 0) {
      this.serverErrors.set(fieldErrs);
    } else {
      this.generalError.set(err?.error?.title || 'Произошла ошибка при сохранении');
    }
  }
}
