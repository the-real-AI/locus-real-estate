import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="max-w-md mx-auto my-16 text-center space-y-4 bg-white p-10 rounded-3xl border border-slate-200">
      <div class="text-6xl font-black text-primary font-display">404</div>
      <h1 class="text-xl font-bold text-slate-800">Страница не найдена</h1>
      <p class="text-sm text-slate-500">Запрашиваемый адрес не существует или объявление было перемещено.</p>
      <div class="pt-2">
        <a routerLink="/" class="inline-block bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-xs hover:bg-blue-700 transition">
          Вернуться на главную
        </a>
      </div>
    </div>
  `
})
export class NotFoundPage {}
