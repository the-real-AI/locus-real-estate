import { Routes } from '@angular/router';
import { ListingsPage } from './pages/listings-page/listings-page';
import { ListingPage } from './pages/listing-page/listing-page';
import { ListingFormPage } from './pages/listing-form-page/listing-form-page';
import { LoginPage } from './pages/login-page/login-page';
import { RegisterPage } from './pages/register-page/register-page';
import { NotFoundPage } from './pages/not-found-page/not-found-page';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: ListingsPage, title: 'Объявления недвижимости | Locus' },
  { path: 'listings/new', component: ListingFormPage, title: 'Новое объявление | Locus', canActivate: [authGuard] },
  { path: 'listings/:id', component: ListingPage, title: 'Детали объявления | Locus' },
  { path: 'listings/:id/edit', component: ListingFormPage, title: 'Редактирование | Locus', canActivate: [authGuard] },
  { path: 'login', component: LoginPage, title: 'Вход в систему | Locus' },
  { path: 'register', component: RegisterPage, title: 'Регистрация | Locus' },
  { path: '**', component: NotFoundPage, title: 'Страница не найдена | Locus' }
];
