# Карта проекта (Project Map)

> Полнофункциональная платформа объявлений о недвижимости Locus: бэкенд на ASP.NET Core (.NET 10 Minimal API / MVC), клиентское приложение на Angular 19+ (Signals & httpResource) и встроенный веб-портал с интерактивными практикумами по Урокам 1–9, структурам данных C# и принципам SOLID.

## Навигация по модулям

| Путь | Назначение | Главная точка входа / Ключевые зависимости |
| --- | --- | --- |
| `ListingsApi/` | Бэкенд REST API: CRUD операции, пагинация (по 6 шт.), сортировка, JWT Bearer авторизация, FluentValidation, ProblemDetails (RFC 7807), загрузка фото через IPhotoStorage, Swagger OpenAPI | `Program.cs` -> `Endpoints/ListingEndpoints.cs`, `Endpoints/AuthEndpoints.cs`, `Services/ListingService.cs` |
| `ListingsApi/Models/` | Доменные сущности (`Listing`, `User`, `District`) со связями один-ко-многим, автором (`OwnerId`) и адресом фото (`PhotoUrl`) | `Models/Listing.cs`, `Models/User.cs`, `Models/District.cs` |
| `ListingsApi/Data/` | Контекст базы данных SQLite (`listings.db`), настройка ограничений, индексов по Email и авто-инициализация данных | `Data/ListingsDbContext.cs`, `Data/DbInitializer.cs` |
| `ListingsApi/Contracts/` | DTO контракты запросов и ответов (`CreateListingRequest`, `UpdateListingRequest`, `IListingFields`, `ListingResponse`, `PagedResponse<T>`, `RegisterRequest`, `LoginRequest`, `AuthResponse`) | `Contracts/ListingContracts.cs`, `Contracts/AuthContracts.cs` |
| `ListingsApi/Auth/` | Безопасность и токены: валидация параметров `JwtOptions` при старте (`ValidateOnStart`), создание JWT на HMAC SHA256 и метод расширения `GetUserId()` | `Auth/JwtOptions.cs`, `Auth/TokenService.cs`, `Auth/ClaimsPrincipalExtensions.cs` |
| `ListingsApi/Validators/` | Серверная валидация FluentValidation и endpoint-фильтр `ValidationFilter<T>` для генерации `ValidationProblemDetails` с camelCase именами | `Validators/ListingValidators.cs`, `Validators/RegisterRequestValidator.cs`, `Validators/ValidationFilter.cs` |
| `ListingsApi/Services/` | Бизнес-логика: `ListingService` (пагинация, сортировка, права автора), `AuthService` (PBKDF2 хеширование паролей), абстракция `IPhotoStorage` (`LocalPhotoStorage`) и правила `PhotoRules` | `Services/ListingService.cs`, `Services/AuthService.cs`, `Services/IPhotoStorage.cs`, `Services/PhotoRules.cs` |
| `ListingsApi/Errors/` | Единая обработка необработанных исключений: логирование ошибки и возврат клиенту ProblemDetails 500 с уникальным `traceId` | `Errors/GlobalExceptionHandler.cs` |
| `ListingsApi/wwwroot/` | Встроенный веб-портал Locus: каталог с пагинацией по 6 объявлений и сортировкой, модальное окно авторизации/регистрации с JWT, просмотр и загрузка фото, галерея Stitch 1–9, интерактивные стенды Уроков 5–9, коллекций C# и SOLID | `wwwroot/index.html`, `wwwroot/catalog.html`, `wwwroot/hub.html`, `wwwroot/script.js` |
| `ListingsApi.Tests/` | Автоматические тесты xUnit: модульные тесты `PhotoRulesTests`, заглушка `FakePhotoStorage`, компонентные тесты `ListingServiceTests` (SQLite in-memory) и интеграционные HTTP тесты `ListingsApiTests` через `ApiFactory` | `ListingsApi.Tests/PhotoRulesTests.cs`, `ListingsApi.Tests/ListingServiceTests.cs`, `ListingsApi.Tests/ListingsApiTests.cs` |
| `listings-web/` | Клиентское SPA на Angular 19+: сигналы (`signal`, `computed`), `httpResource`, страницы каталога, деталей, форм создания/редактирования, входа и регистрации, `AuthInterceptor`, `AuthGuard`, тесты Vitest | `src/main.ts` -> `src/app/app.ts`, `src/app/app.routes.ts`, `src/app/services/` |
| `.agents/` | Конфигурация агента, локальные правила поведения и активные навыки (`context-first-code`, `project-map`, `antigravity-skill-selection`) | `.agents/AGENTS.md`, `.agents/skills/` |

## Основные потоки запросов и данных

1. **Каталог с пагинацией и сортировкой**: `GET /api/listings?page=1&pageSize=6&sort=price_asc` -> `ListingEndpoints` -> `ListingService.GetPageAsync()` -> LINQ `Skip`/`Take` в SQLite -> DTO ответа `PagedResponse<ListingResponse>`.
2. **Аутентификация и защита автора**: `POST /api/auth/login` -> `AuthService.LoginAsync()` -> проверка хеша пароля через `IPasswordHasher<User>` -> выпуск JWT токена -> клиент передаёт заголовок `Authorization: Bearer <token>` -> `RequireAuthorization()` и проверка `listing.OwnerId == user.GetUserId()`.
3. **Создание и валидация**: `POST /api/listings` -> `ValidationFilter<CreateListingRequest>` -> `ListingFieldsValidator` (FluentValidation) -> при ошибке возврат `ValidationProblemDetails` (400) с привязкой ошибок к полям в Angular.
4. **Загрузка фотографии**: `POST /api/listings/{id}/photo` (multipart/form-data) -> проверка авторства -> валидация в `PhotoRules.Check()` (до 5 МБ, .jpg/.png/.webp) -> сохранение через `IPhotoStorage` в `wwwroot/uploads/{guid}.ext` -> обновление `listing.PhotoUrl`.
5. **Централизованный перехват сбоев**: Любое непредвиденное исключение перехватывается `GlobalExceptionHandler` -> логирование с `ILogger` -> клиент получает стандартный `ProblemDetails` со статусом 500 и `traceId`.
