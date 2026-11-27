# Locus Real Estate

**Платформа недвижимости Узбекистана** — покупка, аренда и новостройки в Ташкенте.

## 🔥 Стек

| Слой | Технология |
|------|------------|
| Frontend | HTML, Tailwind CSS, Vanilla JS (ES Modules) |
| База данных | Firebase Firestore |
| Аутентификация | Firebase Auth (Email/Password) |
| Хранилище фото | Firebase Storage |
| Хостинг | Netlify |

## 🚀 Быстрый старт

### 1. Настройка Firebase Console

1. Зайдите на [console.firebase.google.com](https://console.firebase.google.com) → проект **locus-c003c**
2. **Firestore Database** → Создать базу данных → Выбрать регион `europe-west3` → Режим «Продакшн»
3. **Authentication** → Sign-in methods → Email/Password → Включить
4. **Storage** → Создать bucket → Правила → вставить содержимое `storage.rules`
5. Firestore → Правила → вставить содержимое `firestore.rules`

### 2. Деплой на Netlify

```bash
# Метод 1: через Netlify CLI
npm install -g netlify-cli
netlify login
netlify deploy --prod --dir=ListingsApi/wwwroot

# Метод 2: через GitHub
# 1. Запушьте репозиторий на GitHub
# 2. Подключите в app.netlify.com → New site from Git
# 3. Build command: (оставить пустым)
# 4. Publish directory: ListingsApi/wwwroot
```

### 3. Локальный запуск (для разработки)

```bash
# Статический сервер (Python)
cd ListingsApi/wwwroot
python -m http.server 8080
# → http://localhost:8080

# Или через Node
npx serve ListingsApi/wwwroot
```

> **Важно:** Локально нужен HTTP-сервер (не открывать HTML напрямую из файловой системы), иначе ES-модули не загрузятся из-за CORS.

## 📁 Структура проекта

```
locus-real-estate/
├── ListingsApi/              # (опционально) .NET Core бэкенд — не деплоится на Netlify
│   └── wwwroot/              # ← Деплоится на Netlify
│       ├── index.html        # Главная страница
│       ├── catalog.html      # Каталог объявлений
│       ├── listing.html      # Страница объявления
│       ├── about.html        # О компании
│       ├── contacts.html     # Контакты
│       ├── admin.html        # Панель управления
│       ├── script.js         # Основная логика (ES Module)
│       ├── firebase-app.js   # Firebase SDK и CRUD-функции
│       ├── style.css         # Стили
│       └── images/           # Статические изображения
├── firestore.rules           # Правила безопасности Firestore
├── storage.rules             # Правила Firebase Storage
├── netlify.toml              # Конфигурация Netlify
└── README.md
```

## 🔐 Безопасность

- Firestore: только авторизованный владелец может редактировать/удалять своё объявление
- Storage: фото привязаны к UID пользователя, размер ограничен 5 МБ, только изображения
- Firebase Config в `firebase-app.js` — это публичные ключи (нормально для клиентских приложений), безопасность обеспечивается правилами Firestore/Storage

## 🏙️ Функциональность

- 📋 Каталог объявлений с фильтрами (район, комнатность, цена, поиск)
- 🔐 Регистрация и вход через Firebase Auth
- ➕ Добавление объявлений с загрузкой фото
- ✏️ Редактирование и удаление своих объявлений
- 💰 Переключение валюты USD ↔ UZS
- 🌙 Тёмная тема
- 📱 Адаптивный дизайн (Mobile First)
- 🧮 Калькулятор ипотеки и стоимости м²
