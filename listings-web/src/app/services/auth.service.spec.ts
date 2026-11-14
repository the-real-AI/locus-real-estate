import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let backend: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
    service = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
  });

  it('сохраняет токен и статус входа при успешном login', () => {
    service.login({ email: 'user@test.uz', password: 'password123' }).subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush({
      token: 'jwt-token-xyz',
      expiresAt: new Date().toISOString(),
      userId: 5,
      email: 'user@test.uz'
    });

    expect(service.isLoggedIn()).toBe(true);
    expect(service.token()).toBe('jwt-token-xyz');
    expect(service.currentUser()?.email).toBe('user@test.uz');
  });

  it('очищает токен и пользователя при logout', () => {
    service.logout();
    expect(service.isLoggedIn()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
  });
});
