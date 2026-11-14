import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { getFieldErrors, getFirstFieldError } from '../../utils/problem-details';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register-page.html'
})
export class RegisterPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = signal<string>('');
  password = signal<string>('');
  loading = signal<boolean>(false);
  serverErrors = signal<Record<string, string[]>>({});
  generalError = signal<string | null>(null);

  getError(field: string): string | null {
    return getFirstFieldError(this.serverErrors(), field);
  }

  onSubmit() {
    this.serverErrors.set({});
    this.generalError.set(null);

    if (!this.email().trim()) {
      this.serverErrors.set({ email: ['Укажите email'] });
      return;
    }
    if (!this.password().trim() || this.password().length < 8) {
      this.serverErrors.set({ password: ['Пароль должен содержать от 8 символов'] });
      return;
    }

    this.loading.set(true);
    this.auth.register({ email: this.email(), password: this.password() }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.loading.set(false);
        const errs = getFieldErrors(err);
        if (Object.keys(errs).length > 0) {
          this.serverErrors.set(errs);
        } else {
          this.generalError.set(err?.error?.title || 'Ошибка при регистрации');
        }
      }
    });
  }
}
