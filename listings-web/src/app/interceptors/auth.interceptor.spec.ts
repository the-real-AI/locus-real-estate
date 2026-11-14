import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const fakeAuth = { token: () => 'fake-jwt-token-123', logout: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: fakeAuth }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    fakeAuth.logout.mockClear();
  });

  afterEach(() => backend.verify());

  it('добавляет заголовок Authorization: Bearer <token>', () => {
    http.get(`${environment.apiUrl}/api/listings`).subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/api/listings`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer fake-jwt-token-123');
    req.flush([]);
  });
});
