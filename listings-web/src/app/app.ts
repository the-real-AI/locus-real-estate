import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="min-h-screen flex flex-col bg-[#faf8ff] text-[#171b26] font-sans">
      <!-- Шапка Locus Angular Client -->
      <header class="bg-white/95 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <!-- Логотип -->
          <a routerLink="/" class="flex items-center space-x-2 text-decoration-none">
            <span class="text-2xl">🏢</span>
            <div class="flex flex-col">
              <span class="text-xl font-extrabold tracking-tight text-primary leading-tight font-display">Locus</span>
              <span class="text-[10px] font-bold text-slate-400 leading-none">Angular Client</span>
            </div>
          </a>

          <!-- Навигация -->
          <nav class="hidden md:flex items-center space-x-6 text-sm font-semibold">
            <a routerLink="/" routerLinkActive="text-primary font-bold" [routerLinkActiveOptions]="{exact: true}" class="text-slate-600 hover:text-primary transition">
              Каталог
            </a>
            <a routerLink="/listings/new" routerLinkActive="text-primary font-bold" class="text-slate-600 hover:text-primary transition">
              + Добавить объект
            </a>
            <a href="http://localhost:5000/hub.html" target="_blank" class="text-slate-600 hover:text-primary transition flex items-center gap-1">
              <span>Учебный Хаб</span>
              <span class="text-xs">↗</span>
            </a>
          </nav>

          <!-- Пользовательский блок (Урок 7) -->
          <div class="flex items-center space-x-3">
            @if (auth.isLoggedIn()) {
              <div class="flex items-center space-x-3">
                <span class="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl hidden sm:inline-block">
                  👤 {{ auth.currentUser()?.email }}
                </span>
                <button
                  (click)="auth.logout()"
                  class="text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl transition">
                  Выйти
                </button>
              </div>
            } @else {
              <div class="flex items-center space-x-2">
                <a routerLink="/login" class="text-xs font-bold text-slate-700 hover:text-primary px-3 py-1.5 transition">
                  Войти
                </a>
                <a routerLink="/register" class="text-xs font-bold bg-primary text-white px-3.5 py-1.5 rounded-xl shadow-xs hover:bg-blue-700 transition">
                  Регистрация
                </a>
              </div>
            }
          </div>
        </div>
      </header>

      <!-- Главная область контента с роутером -->
      <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <router-outlet></router-outlet>
      </main>

      <!-- Подвал -->
      <footer class="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        <div class="max-w-7xl mx-auto px-4">
          Locus Real Estate Platform · ASP.NET Core (.NET 10) & Angular Signals
        </div>
      </footer>
    </div>
  `
})
export class App {
  auth = inject(AuthService);
}
