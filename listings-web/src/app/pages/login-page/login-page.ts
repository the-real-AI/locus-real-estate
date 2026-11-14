import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login-page.html'
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = signal<string>('');
  password = signal<string>('');
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  onSubmit() {
    this.error.set(null);
    if (!this.email().trim() || !this.password().trim()) {
      this.error.set('Заполните email и пароль');
      return;
    }

    this.loading.set(true);
    this.auth.login({ email: this.email(), password: this.password() }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.detail || err?.error?.title || 'Неверный email или пароль');
      }
    });
  }
}
