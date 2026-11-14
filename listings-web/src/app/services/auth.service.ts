import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, Credentials } from '../models/auth';

const TOKEN_KEY = 'locus_auth_token';
const USER_KEY = 'locus_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenSignal = signal<string | null>(typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null);
  private userSignal = signal<{ id: number; email: string } | null>(
    typeof localStorage !== 'undefined' && localStorage.getItem(USER_KEY)
      ? JSON.parse(localStorage.getItem(USER_KEY)!)
      : null
  );

  token = this.tokenSignal.asReadonly();
  currentUser = this.userSignal.asReadonly();
  isLoggedIn = computed(() => !!this.tokenSignal());

  constructor(private http: HttpClient, private router: Router) {}

  register(creds: Credentials) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/api/auth/register`, creds).pipe(
      tap(res => this.setAuth(res))
    );
  }

  login(creds: Credentials) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/api/auth/login`, creds).pipe(
      tap(res => this.setAuth(res))
    );
  }

  logout() {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this.router.navigate(['/login']);
  }

  private setAuth(res: AuthResponse) {
    this.tokenSignal.set(res.token);
    this.userSignal.set({ id: res.userId, email: res.email });
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, res.token);
      localStorage.setItem(USER_KEY, JSON.stringify({ id: res.userId, email: res.email }));
    }
  }
}
