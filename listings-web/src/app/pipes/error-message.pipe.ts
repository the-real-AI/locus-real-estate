import { Pipe, PipeTransform } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    switch (err.status) {
      case 0: return 'Сервер недоступен. Проверьте, что API запущен, и повторите.';
      case 400:
        if (err.error?.errors) {
          const firstErr = Object.values(err.error.errors)[0] as string[];
          if (firstErr && firstErr.length) return firstErr[0];
        }
        return typeof err.error === 'string' ? err.error : 'Неверные данные запроса.';
      case 401: return 'Требуется авторизация.';
      case 403: return 'Доступ запрещён (вы можете управлять только своими объявлениями).';
      case 404: return 'Объявление не найдено.';
      case 500: return 'Ошибка на сервере. Попробуйте позже.';
      default: return `Ошибка ${err.status}.`;
    }
  }
  return 'Произошла непредвиденная ошибка.';
}

@Pipe({
  name: 'errorMessage',
  standalone: true
})
export class ErrorMessagePipe implements PipeTransform {
  transform(value: unknown): string {
    return errorMessage(value);
  }
}
