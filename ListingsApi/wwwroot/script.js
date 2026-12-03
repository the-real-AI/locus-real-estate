// ============================================================
// Locus Real Estate — Main Script (Firebase Edition)
// ============================================================
import {
  fsGetListings, fsGetListing, fsCreateListing, fsUpdateListing,
  fsDeleteListing, fsUploadPhoto, fsRegister, fsLogin, fsLogout, onAuthChange,
  fsSeedStarterListings, auth
} from "./firebase-app.js?v=20261203";

console.log("Locus script loaded (Firebase edition)");

// ===== 0. Firebase Auth State =====
let currentAuthUser = null; // Firebase User object (uid, email)

// Подписываемся на изменения авторизации
onAuthChange(user => {
  currentAuthUser = user;
  initAuthHeader();
  if (typeof maybeAutoSeedFirestore === "function") maybeAutoSeedFirestore();
  if (typeof renderCatalog === "function" && document.querySelector("#listingsGrid")) renderCatalog();
  if (typeof renderHeroFeaturedCard === "function" && document.querySelector("#featured-card")) renderHeroFeaturedCard();
  if (typeof initListingPage === "function" && document.querySelector("#listingPageContainer")) initListingPage();
});

function isUserLoggedIn() { return !!currentAuthUser; }
function getCurrentUserId() { return currentAuthUser?.uid ?? null; }

// ===== 1. Тёмная тема =====
const themeBtn = document.querySelector("#theme");

function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  document.documentElement.classList.toggle("dark", isDark);
  if (themeBtn) {
    const iconSpan = themeBtn.querySelector(".material-symbols-outlined");
    if (iconSpan) {
      iconSpan.textContent = isDark ? "light_mode" : "dark_mode";
    } else {
      themeBtn.textContent = isDark ? "☀️" : "🌙";
    }
  }
  localStorage.setItem("theme", isDark ? "dark" : "light");
}

if (themeBtn) {
  applyTheme(localStorage.getItem("theme") === "dark");
  themeBtn.addEventListener("click", () => {
    applyTheme(!document.documentElement.classList.contains("dark"));
  });
} else {
  applyTheme(localStorage.getItem("theme") === "dark");
}

// ===== 1.1 Валюта и Уведомления =====
let currentCurrency = localStorage.getItem("locus_currency") || "USD";

function setCurrency(curr) {
  currentCurrency = curr;
  localStorage.setItem("locus_currency", curr);
  updateCurrencyButtons();
  if (typeof renderCatalog === "function" && document.querySelector("#listingsGrid")) renderCatalog();
  if (typeof renderFeatured === "function" && document.querySelector("#featuredGrid")) renderFeatured();
}

function updateCurrencyButtons() {
  const usdBtn = document.getElementById("currUsd");
  const uzsBtn = document.getElementById("currUzs");
  if (usdBtn && uzsBtn) {
    if (currentCurrency === "USD") {
      usdBtn.className = "px-2.5 py-1 rounded-lg bg-surface-container-lowest text-primary font-bold shadow-xs transition-all";
      uzsBtn.className = "px-2.5 py-1 rounded-lg text-on-surface-variant hover:text-on-surface transition-all";
    } else {
      uzsBtn.className = "px-2.5 py-1 rounded-lg bg-surface-container-lowest text-primary font-bold shadow-xs transition-all";
      usdBtn.className = "px-2.5 py-1 rounded-lg text-on-surface-variant hover:text-on-surface transition-all";
    }
  }
}

function formatPriceDisplay(usdPrice) {
  if (currentCurrency === "UZS") {
    const uzs = Math.round(usdPrice * 12800).toLocaleString("ru-RU");
    return `<span class="text-xl font-extrabold text-primary font-display">${uzs} сум</span>
            <span class="block text-[11px] text-on-surface-variant font-medium">${usdPrice.toLocaleString("ru-RU")} $</span>`;
  } else {
    const uzs = Math.round(usdPrice * 12800).toLocaleString("ru-RU");
    return `<span class="text-xl font-extrabold text-primary font-display">${usdPrice.toLocaleString("ru-RU")} $</span>
            <span class="block text-[11px] text-on-surface-variant font-medium">${uzs} сум</span>`;
  }
}

function toggleNotifications() {
  const popup = document.getElementById("notificationCenter");
  if (popup) {
    popup.classList.toggle("hidden");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateCurrencyButtons();
});

// ===== 2. Показать / скрыть телефон =====
const showBtn = document.querySelector("#show-phone");
const phoneEl = document.querySelector("#phone");
if (showBtn && phoneEl) {
  showBtn.addEventListener("click", () => {
    phoneEl.hidden = !phoneEl.hidden;
    showBtn.textContent = phoneEl.hidden ? "📞 Показать телефон" : "📞 Скрыть телефон";
  });
}

// ===== 3. Калькулятор цены за м² =====
const priceEl = document.querySelector("#calc-price");
const areaEl  = document.querySelector("#calc-area");
const resultEl = document.querySelector("#calc-result");

function recalc() {
  if (!priceEl || !areaEl || !resultEl) return;
  const price = Number(priceEl.value);
  const area  = Number(areaEl.value);
  if (!price || !area || area <= 0) { resultEl.textContent = "—"; return; }
  resultEl.textContent = Math.round(price / area).toLocaleString("ru-RU") + " у.е./м²";
}
if (priceEl && areaEl) {
  priceEl.addEventListener("input", recalc);
  areaEl.addEventListener("input", recalc);
  recalc();
}

// ===== 4. Валидация формы контактов =====
const contactForm = document.querySelector("#contact-form");
const nameInput   = document.querySelector("#name");
const phoneInput  = document.querySelector("#phone-input");
const emailInput  = document.querySelector("#email");
const errorBox    = document.querySelector("#form-error");

if (contactForm && nameInput && phoneInput && errorBox) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    if (name.length < 2) {
      errorBox.textContent = "Введите имя — минимум 2 буквы";
      nameInput.focus(); return;
    }

    const digits = phoneInput.value.replace(/\D/g, "");
    if (digits.length !== 12 || !digits.startsWith("998")) {
      errorBox.textContent = "Телефон должен быть в формате +998 90 123 45 67";
      phoneInput.focus(); return;
    }

    if (emailInput) {
      const email = emailInput.value.trim();
      if (email.length > 0) {
        const atPos = email.indexOf("@");
        const dotPos = email.lastIndexOf(".");
        if (!email.includes("@") || atPos <= 0 || dotPos <= atPos + 1 || dotPos === email.length - 1) {
          errorBox.textContent = "Некорректный email";
          emailInput.focus(); return;
        }
      }
    }

    errorBox.textContent = "";
    alert(`Спасибо, ${name}! Ваша заявка принята. Менеджер свяжется с вами.`);
    contactForm.reset();
  });
}

// ===== 5. Каталог объявлений =====
let allListings    = [];
let activeDistrict = "all";
let activeRooms    = "all";
let activeMaxPrice = null;
let searchQuery    = "";
let sortMode       = "";
let catalogCurrentPage = 1;
const catalogPageSize = 6;

// Извлечение прямой ссылки из поиска Яндекс / Google Картинок
function sanitizeImageUrl(url) {
  if (!url) return '';
  url = url.trim();
  try {
    if (url.includes('yandex.') && (url.includes('images/search') || url.includes('img_url='))) {
      const u = new URL(url);
      const imgParam = u.searchParams.get('img_url');
      if (imgParam) return decodeURIComponent(imgParam);
    }
    if (url.includes('google.') && url.includes('imgurl=')) {
      const u = new URL(url);
      const imgParam = u.searchParams.get('imgurl');
      if (imgParam) return decodeURIComponent(imgParam);
    }
  } catch (e) {}
  return url;
}

const filterButtons = document.querySelectorAll(".filters button");
const countEl       = document.querySelector("#listings-count");
const listingsGrid  = document.querySelector("#listingsGrid");

let firebaseLoadError = null;
let pendingEditId = null;
let catalogLoadedOnce = false;
let autoSeedingInProgress = false;

// ===== Загрузка каталога исключительно из Firebase Firestore =====
async function loadCatalog() {
  firebaseLoadError = null;
  try {
    allListings = await fsGetListings();
  } catch (err) {
    console.error("Ошибка загрузки объявлений из Firebase Firestore:", err);
    firebaseLoadError = err?.message || "Не удалось подключиться к Firebase Firestore";
    allListings = [];
  }
  catalogLoadedOnce = true;

  applyUrlFilters();
  renderCatalog();
  renderFeatured();
  renderHeroFeaturedCard();
  updateHeroStats();

  await maybeAutoSeedFirestore();

  if (pendingEditId) {
    const targetId = pendingEditId;
    pendingEditId = null;
    if (allListings.some(i => i.id == targetId)) {
      openEditModal(targetId);
    }
  }
}

async function maybeAutoSeedFirestore() {
  if (!catalogLoadedOnce || autoSeedingInProgress || firebaseLoadError) return;
  if (!isUserLoggedIn() || allListings.length > 0) return;
  try {
    if (localStorage.getItem("locus_auto_seeded_v1") === "1") return;
    localStorage.setItem("locus_auto_seeded_v1", "1");
  } catch {}

  autoSeedingInProgress = true;
  try {
    const added = await fsSeedStarterListings();
    if (added > 0) {
      allListings = await fsGetListings();
      renderCatalog();
      renderFeatured();
      renderHeroFeaturedCard();
      updateHeroStats();
    }
  } catch (err) {
    console.error("Автозагрузка стартовых объявлений в Firestore не удалась:", err);
    firebaseLoadError = "Не удалось записать объявления в Firestore (" + (err?.message || err) + "). Проверьте правила в Firebase Console → Firestore → Rules.";
    renderCatalog();
  } finally {
    autoSeedingInProgress = false;
  }
}

async function seedStarterListings() {
  if (!isUserLoggedIn()) {
    openAuthModal();
    return;
  }
  try {
    const added = await fsSeedStarterListings();
    if (added > 0) {
      alert(`✅ В Firebase Firestore добавлено стартовых объявлений: ${added}`);
    } else {
      alert("Все стартовые объявления уже есть в Firebase Firestore.");
    }
    await loadCatalog();
  } catch (err) {
    alert("Ошибка при загрузке объявлений в Firebase: " + (err?.message || err));
  }
}

// Быстрый переход по клику на карточку района
function goToDistrict(name) {
  window.location.href = `catalog.html?district=${encodeURIComponent(name)}`;
}

// Быстрый поиск из панели Hero на главной
function heroQuickSearch() {
  const district = document.getElementById("heroDistrict")?.value || "all";
  const rooms = window.selectedHeroRooms || "all";
  const maxPriceInput = document.getElementById("heroMaxPrice")?.value || "";

  const params = new URLSearchParams();
  if (district !== "all") params.set("district", district);
  if (rooms !== "all") params.set("rooms", rooms);
  if (maxPriceInput) params.set("maxPrice", maxPriceInput);

  window.location.href = `catalog.html${params.toString() ? "?" + params.toString() : ""}`;
}

function applyUrlFilters() {
  const urlParams = new URLSearchParams(window.location.search);
  const districtParam = urlParams.get("district");
  const roomsParam    = urlParams.get("rooms");
  const maxPriceParam = urlParams.get("maxPrice");
  const searchParam   = urlParams.get("search");
  const editParam     = urlParams.get("edit");

  if (editParam) {
    pendingEditId = editParam;
  }

  if (districtParam) {
    activeDistrict = districtParam;
  }
  if (roomsParam) {
    activeRooms = roomsParam;
  }
  if (maxPriceParam) {
    const val = parseFloat(maxPriceParam);
    if (!isNaN(val) && val > 0) {
      activeMaxPrice = val;
    }
  }
  if (searchParam) {
    searchQuery = searchParam.toLowerCase();
    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = searchParam;
  }

  const catPriceInput = document.getElementById("catalogMaxPrice");
  if (catPriceInput && activeMaxPrice) {
    catPriceInput.value = activeMaxPrice;
  }
}

function onSearch() {
  searchQuery = (document.getElementById("searchInput")?.value || "").toLowerCase();
  updateUrlParams();
  renderCatalog();
}

function onSortChange() {
  sortMode = document.getElementById("sortSelect")?.value || "";
  renderCatalog();
}

function onCatalogRoomClick(roomsVal) {
  activeRooms = roomsVal;
  updateUrlParams();
  renderCatalog();
}

function onMaxPriceChange() {
  const val = parseFloat(document.getElementById("catalogMaxPrice")?.value);
  activeMaxPrice = (!isNaN(val) && val > 0) ? val : null;
  updateUrlParams();
  renderCatalog();
}

function resetAllFilters() {
  activeDistrict = "all";
  activeRooms = "all";
  activeMaxPrice = null;
  searchQuery = "";
  sortMode = "";

  const searchInput = document.getElementById("searchInput");
  if (searchInput) searchInput.value = "";
  const catPriceInput = document.getElementById("catalogMaxPrice");
  if (catPriceInput) catPriceInput.value = "";
  const sortSelect = document.getElementById("sortSelect");
  if (sortSelect) sortSelect.value = "";

  updateUrlParams();
  renderCatalog();
}

function updateUrlParams() {
  const params = new URLSearchParams();
  if (activeDistrict !== "all") params.set("district", activeDistrict);
  if (activeRooms !== "all") params.set("rooms", activeRooms);
  if (activeMaxPrice) params.set("maxPrice", activeMaxPrice);
  if (searchQuery) params.set("search", searchQuery);

  const queryStr = params.toString();
  const newUrl = window.location.pathname + (queryStr ? `?${queryStr}` : "");
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, "", newUrl);
  }
}

function renderCatalog() {
  if (!listingsGrid) return;

  let filtered = allListings;

  // Район / «Мои»
  if (activeDistrict === "mine") {
    filtered = allListings.filter(i => i.ownerId === getCurrentUserId());
  } else if (activeDistrict !== "all") {
    filtered = allListings.filter(i => i.district === activeDistrict);
  }

  // Комнатность
  if (activeRooms && activeRooms !== "all") {
    if (activeRooms === "1") {
      filtered = filtered.filter(i => Number(i.rooms) === 1);
    } else if (activeRooms === "2") {
      filtered = filtered.filter(i => Number(i.rooms) === 2);
    } else if (activeRooms === "3") {
      filtered = filtered.filter(i => Number(i.rooms) === 3);
    } else if (activeRooms === "3+") {
      filtered = filtered.filter(i => Number(i.rooms) >= 3);
    } else if (activeRooms === "4" || activeRooms === "4+") {
      filtered = filtered.filter(i => Number(i.rooms) >= 4);
    }
  }

  // Бюджет
  if (activeMaxPrice && activeMaxPrice > 0) {
    filtered = filtered.filter(i => Number(i.price) <= activeMaxPrice);
  }

  // Поиск по тексту
  if (searchQuery) {
    filtered = filtered.filter(i =>
      (i.title && i.title.toLowerCase().includes(searchQuery)) ||
      (i.address && i.address.toLowerCase().includes(searchQuery)) ||
      (i.district && i.district.toLowerCase().includes(searchQuery))
    );
  }

  // Сортировка
  if (sortMode === "price") {
    filtered = [...filtered].sort((a, b) => a.price - b.price);
  } else if (sortMode === "-price") {
    filtered = [...filtered].sort((a, b) => b.price - a.price);
  }

  if (countEl) countEl.textContent = `Найдено: ${filtered.length} из ${allListings.length}`;

  // Подсветка активного фильтра районов
  filterButtons.forEach(btn => {
    const isMineBtn = btn.dataset.district === "mine";
    if (btn.dataset.district === activeDistrict) {
      btn.className = isMineBtn
        ? "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all bg-amber-500 text-white shadow-sm flex items-center gap-1"
        : "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all bg-primary text-white shadow-sm";
    } else {
      btn.className = isMineBtn
        ? "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 flex items-center gap-1"
        : "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all bg-surface-container hover:bg-surface-variant text-on-surface-variant";
    }
  });

  // Подсветка активного фильтра комнатности
  const catalogRoomBtns = document.querySelectorAll(".catalog-room-btn");
  catalogRoomBtns.forEach(btn => {
    if (btn.dataset.rooms === activeRooms) {
      btn.className = "catalog-room-btn px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all bg-primary text-white shadow-xs";
    } else {
      btn.className = "catalog-room-btn px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-all bg-surface-container hover:bg-surface-variant text-on-surface-variant";
    }
  });

  if (firebaseLoadError) {
    listingsGrid.innerHTML = `
      <div class="col-span-full text-center py-14 px-4 rounded-2xl border border-red-200 bg-red-50/60 dark:bg-red-950/20 dark:border-red-900/50 text-on-surface-variant space-y-3">
        <p class="text-3xl">⚠️</p>
        <p class="font-bold font-display text-on-surface">Не удалось загрузить объявления из Firebase Firestore</p>
        <p class="text-xs text-red-600 dark:text-red-400 max-w-md mx-auto">${escapeHtml(firebaseLoadError)}</p>
        <button onclick="loadCatalog()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:opacity-95 transition">
          Повторить загрузку
        </button>
      </div>`;
    const pEl = document.getElementById("catalogPagination");
    if (pEl) pEl.innerHTML = "";
    return;
  }

  if (!allListings.length) {
    const authActionBtn = isUserLoggedIn()
      ? `<button onclick="seedStarterListings()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:opacity-95 transition">Загрузить стартовые объявления (6 шт.) в Firebase</button>`
      : `<button onclick="openAuthModal()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:opacity-95 transition">Войти в аккаунт</button>`;
    listingsGrid.innerHTML = `
      <div class="col-span-full text-center py-14 px-4 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest text-on-surface-variant space-y-3">
        <p class="text-3xl">🏠</p>
        <p class="font-bold font-display text-on-surface">В базе Firebase Firestore пока нет объявлений</p>
        <p class="text-xs text-outline max-w-md mx-auto">Все объявления хранятся в облачной базе Firebase. Добавьте первое объявление или загрузите стартовый набор объектов.</p>
        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
          ${authActionBtn}
          <button onclick="openCreateModal()" class="px-4 py-2 rounded-xl bg-secondary text-white text-xs font-bold shadow-xs hover:opacity-95 transition">➕ Подать объявление</button>
        </div>
      </div>`;
    const pEl = document.getElementById("catalogPagination");
    if (pEl) pEl.innerHTML = "";
    return;
  }

  if (!filtered.length) {
    listingsGrid.innerHTML = `
      <div class="col-span-full text-center py-16 text-on-surface-variant">
        <p class="text-3xl mb-2">🔍</p>
        <p class="font-bold font-display">${activeDistrict === "mine" ? "У вас пока нет опубликованных объявлений в Firebase." : "Объявлений по заданным критериям не найдено."}</p>
        <p class="text-xs text-outline mt-1">Попробуйте выбрать другой район или <button onclick="resetAllFilters()" class="text-primary underline font-bold cursor-pointer">сбросить фильтры</button></p>
      </div>`;
    const pEl = document.getElementById("catalogPagination");
    if (pEl) pEl.innerHTML = "";
    return;
  }

  // Пагинация по 6 шт. на страницу
  const totalFiltered = filtered.length;
  const totalPages = Math.ceil(totalFiltered / catalogPageSize) || 1;
  if (catalogCurrentPage > totalPages) catalogCurrentPage = totalPages;
  if (catalogCurrentPage < 1) catalogCurrentPage = 1;

  const startIndex = (catalogCurrentPage - 1) * catalogPageSize;
  const pageItems = filtered.slice(startIndex, startIndex + catalogPageSize);

  listingsGrid.innerHTML = pageItems.map(item => renderCard(item)).join("");
  renderCatalogPagination(totalFiltered, totalPages, startIndex, pageItems.length);
}

function renderCatalogPagination(total, totalPages, startIdx, count) {
  let pagEl = document.getElementById("catalogPagination");
  if (!pagEl && listingsGrid) {
    pagEl = document.createElement("div");
    pagEl.id = "catalogPagination";
    pagEl.className = "col-span-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200 mt-6";
    listingsGrid.parentNode.appendChild(pagEl);
  }
  if (!pagEl) return;

  const fromNum = total > 0 ? startIdx + 1 : 0;
  const toNum = startIdx + count;

  let buttonsHtml = '';
  if (totalPages > 1) {
    buttonsHtml += `<button onclick="goToCatalogPage(${catalogCurrentPage - 1})" ${catalogCurrentPage <= 1 ? 'disabled' : ''} class="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition">← Назад</button>`;

    for (let p = 1; p <= totalPages; p++) {
      const isActive = p === catalogCurrentPage;
      buttonsHtml += `<button onclick="goToCatalogPage(${p})" class="w-8 h-8 rounded-xl text-xs font-bold transition ${isActive ? 'bg-primary text-white shadow-xs' : 'border border-slate-200 hover:bg-slate-50 text-slate-700'}">${p}</button>`;
    }

    buttonsHtml += `<button onclick="goToCatalogPage(${catalogCurrentPage + 1})" ${catalogCurrentPage >= totalPages ? 'disabled' : ''} class="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition">Вперёд →</button>`;
  }

  pagEl.innerHTML = `
    <div class="text-xs text-slate-500 font-medium text-center sm:text-left">
      Показано <strong>${fromNum}–${toNum}</strong> из <strong>${total}</strong> объектов (по 6 на странице)
    </div>
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      ${buttonsHtml}
    </div>
  `;
}

function goToCatalogPage(p) {
  catalogCurrentPage = p;
  renderCatalog();
  if (listingsGrid) {
    listingsGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderCard(item) {
  const photo  = item.imageUrl || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&auto=format&fit=crop&q=80";
  const isMine = isUserLoggedIn() && item.ownerId === getCurrentUserId();
  const approxArea = (item.rooms * 26 + 10) + " м²";

  const ownerBanner = isMine ? `
    <div class="bg-amber-500/10 border-b border-amber-500/20 px-3.5 py-2 flex items-center justify-between">
      <span class="inline-flex items-center gap-1 text-xs text-amber-800 font-bold">
        <span>⭐ Ваше объявление</span>
      </span>
      <span class="text-[11px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Активно</span>
    </div>
  ` : "";

  const actionButtons = isMine ? `
    <div class="grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant/30">
      <button onclick="event.stopPropagation(); openEditModal('${item.id}')" class="flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all active:scale-95">
        <span class="material-symbols-outlined text-sm">edit</span>
        <span>Редактировать</span>
      </button>
      <button onclick="event.stopPropagation(); deleteOwnListing('${item.id}')" class="flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition-all active:scale-95">
        <span class="material-symbols-outlined text-sm">delete</span>
        <span>Удалить</span>
      </button>
    </div>
  ` : `
    <div class="pt-2 border-t border-outline-variant/30 flex gap-2">
      <button onclick="event.stopPropagation(); openDetails('${item.id}')" class="flex-1 py-2 bg-surface-container hover:bg-surface-variant text-primary rounded-xl font-bold text-xs transition-colors text-center">
        Подробнее
      </button>
      <a href="tel:+998901234567" onclick="event.stopPropagation()" class="p-2 bg-surface-container text-primary rounded-xl hover:bg-surface-variant transition-colors flex items-center justify-center" title="Позвонить">
        <span class="material-symbols-outlined text-base">call</span>
      </a>
    </div>
  `;

  return `
    <article class="bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/40 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${isMine ? 'owner-card-glow' : ''}">
      <div>
        ${ownerBanner}
        <div class="relative aspect-[16/10] w-full overflow-hidden bg-surface-container cursor-pointer" onclick="openDetails('${item.id}')">
          <img class="w-full h-full object-cover hover:scale-105 transition-transform duration-300" src="${photo}" alt="${escapeHtml(item.title)}" onerror="this.src='https://placehold.co/600x400/1e293b/a5b4fc?text=Locus'"/>
          <div class="absolute top-2.5 left-2.5">
            <span class="bg-secondary text-white text-xs font-bold px-2 py-0.5 rounded-md shadow-xs">Продажа</span>
          </div>
          <div class="absolute bottom-2.5 right-2.5 bg-black/70 text-white text-[11px] px-2 py-0.5 rounded backdrop-blur-sm flex items-center gap-1">
            <span class="material-symbols-outlined text-xs">location_on</span>
            <span>${escapeHtml(item.district)}</span>
          </div>
        </div>
        <div class="p-4 space-y-2">
          <div class="flex items-baseline justify-between">
            <div>
              ${formatPriceDisplay(item.price)}
            </div>
            <span class="text-[11px] font-bold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
              ~${Math.round(item.price / (item.rooms * 26 + 10))} $/м²
            </span>
          </div>
          <h3 class="text-sm sm:text-base font-bold text-on-surface font-display truncate" title="${escapeHtml(item.title)}">
            ${escapeHtml(item.title)}
          </h3>
          <p class="text-xs text-on-surface-variant flex items-center gap-1">
            <span class="material-symbols-outlined text-sm text-outline shrink-0">near_me</span>
            <span class="truncate">${escapeHtml(item.address)}</span>
          </p>
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            <span class="px-2 py-0.5 bg-surface-container-low rounded text-[11px] font-medium text-on-surface-variant">${approxArea}</span>
            <span class="px-2 py-0.5 bg-surface-container-low rounded text-[11px] font-medium text-on-surface-variant">${item.rooms} комн.</span>
            <span class="px-2 py-0.5 bg-surface-container-low rounded text-[11px] font-medium text-on-surface-variant">Евроремонт</span>
          </div>
        </div>
      </div>
      <div class="p-4 pt-0">
        ${actionButtons}
      </div>
    </article>
  `;
}

filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    activeDistrict = btn.dataset.district;
    updateUrlParams();
    renderCatalog();
  });
});

// ===== 6. Главная страница: горячие предложения и счётчик =====
function renderFeatured() {
  const grid = document.querySelector("#featuredGrid");
  if (!grid) return;
  const items = allListings.slice(0, 3);
  if (!items.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">Нет доступных предложений</div>`;
    return;
  }
  grid.innerHTML = items.map(item => renderCard(item)).join("");
}

function updateHeroStats() {
  const heroCount = document.querySelector("#hero-count");
  const statCount = document.querySelector("#stat-count");
  const total = allListings.length;
  if (heroCount) heroCount.textContent = total;
  if (statCount) statCount.textContent = String(total);
}

function renderHeroFeaturedCard() {
  const container = document.getElementById("featured-card");
  if (!container) return;

  if (!allListings.length) {
    container.innerHTML = `
      <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 text-center shadow-lg space-y-3">
        <div class="w-12 h-12 rounded-2xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center mx-auto">
          <span class="material-symbols-outlined text-2xl">cloud_upload</span>
        </div>
        <h3 class="font-display font-bold text-lg text-on-surface">Спецпредложение из Firebase</h3>
        <p class="text-xs text-on-surface-variant">В коллекции <code class="px-1.5 py-0.5 rounded bg-surface-container">listings</code> пока нет объектов. Разместите первое объявление или загрузите стартовый каталог.</p>
        <div class="flex flex-wrap justify-center gap-2 pt-2">
          ${isUserLoggedIn()
            ? `<button onclick="seedStarterListings()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:opacity-95">Загрузить стартовые объекты</button>`
            : `<button onclick="openAuthModal()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:opacity-95">Войти в Firebase</button>`}
          <button onclick="openCreateModal()" class="px-4 py-2 rounded-xl bg-secondary text-white text-xs font-bold shadow-xs hover:opacity-95">Подать объявление</button>
        </div>
      </div>
    `;
    return;
  }

  const item = allListings[0];
  const photo = item.imageUrl || "images/room.jpg";
  const area = item.rooms * 26 + 10;
  const pricePerSqm = Math.round(item.price / area);
  const priceUzs = Math.round(item.price * 12800).toLocaleString("ru-RU");
  const ownerLabel = item.ownerEmail ? escapeHtml(item.ownerEmail) : "Собственник · Firebase";
  const initials = (item.ownerEmail || "LC").slice(0, 2).toUpperCase();

  container.innerHTML = `
    <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-lg hover:border-primary/40 transition-all duration-300">
      <div class="relative aspect-[16/10] overflow-hidden group cursor-pointer" onclick="location.href='listing.html?id=${encodeURIComponent(item.id)}'">
        <img class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" src="${photo}" alt="${escapeHtml(item.title)}" onerror="this.src='images/room.jpg'"/>
        <div class="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-error text-on-error text-xs font-bold shadow-md">
          <span class="material-symbols-outlined text-[14px]">local_fire_department</span>
          <span>Актуально в Firebase</span>
        </div>
        <button aria-label="Сохранить" onclick="event.stopPropagation(); toggleFavorite('${item.id}')" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center text-outline hover:text-error transition-colors shadow-xs">
          <span class="material-symbols-outlined text-[18px]">favorite</span>
        </button>
        <div class="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-inverse-surface/85 backdrop-blur-md text-inverse-on-surface text-xs font-medium flex items-center gap-1 max-w-[90%]">
          <span class="material-symbols-outlined text-[14px] text-secondary-fixed shrink-0">location_on</span>
          <span class="truncate">${escapeHtml(item.district)}${item.address ? ", " + escapeHtml(item.address) : ""}</span>
        </div>
      </div>

      <div class="p-5 space-y-3">
        <div class="flex items-baseline justify-between">
          <div>
            <span class="text-2xl font-extrabold text-primary font-display">$${Number(item.price).toLocaleString("en-US")}</span>
            <span class="block text-xs text-on-surface-variant font-medium">~ ${priceUzs} UZS</span>
          </div>
          <span class="text-xs font-bold text-on-surface-variant bg-surface-container px-2.5 py-1 rounded">~ $${pricePerSqm.toLocaleString("en-US")} / м²</span>
        </div>

        <h3 class="text-sm font-bold text-on-surface font-display truncate" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>

        <div class="flex items-center gap-2 text-xs text-on-surface-variant pb-2 border-b border-outline-variant/60">
          <span class="bg-surface-container-low px-2 py-1 rounded-md text-on-surface font-semibold">~${area} м²</span>
          <span class="bg-surface-container-low px-2 py-1 rounded-md text-on-surface font-semibold">${item.rooms} комн.</span>
          <span class="ml-auto text-secondary font-bold">Firebase Firestore</span>
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center font-bold text-primary text-xs shrink-0">
              ${escapeHtml(initials)}
            </div>
            <div class="min-w-0">
              <div class="text-xs font-bold text-on-surface flex items-center gap-1 truncate">
                <span class="truncate">${ownerLabel}</span>
                <span class="material-symbols-outlined text-[14px] text-secondary shrink-0" style="font-variation-settings: 'FILL' 1;">verified</span>
              </div>
              <div class="text-[10px] text-outline">Проверено в Firebase</div>
            </div>
          </div>
          <a href="listing.html?id=${encodeURIComponent(item.id)}" class="text-[11px] font-bold text-primary hover:underline shrink-0">
            Открыть →
          </a>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-1">
          <a class="h-10 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 transition-colors" href="tel:+998901234567">
            <span class="material-symbols-outlined text-[16px] text-primary">call</span>
            <span>Позвонить</span>
          </a>
          <button onclick="openDetails('${item.id}')" class="h-10 rounded-xl bg-primary hover:bg-primary/95 text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-95">
            <span class="material-symbols-outlined text-[16px]">visibility</span>
            <span>Подробнее</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ===== 7. Детальный просмотр =====
function openDetails(id) {
  const item = allListings.find(i => i.id == id);
  if (!item) return;

  const photo = item.imageUrl || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&auto=format&fit=crop&q=80";
  const isMine = isUserLoggedIn() && item.ownerId === getCurrentUserId();
  const approxArea = (item.rooms * 26 + 10) + " м²";
  const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString("ru-RU") : "Недавно";
  const priceUzs = Math.round(item.price * 12750).toLocaleString("ru-RU") + " сум";

  const modal = document.getElementById("detailModal");
  if (!modal) return;

  const img = document.getElementById("modalDetailImg");
  const title = document.getElementById("modalDetailTitle");
  const price = document.getElementById("modalDetailPrice");
  const priceUzsEl = document.getElementById("modalDetailPriceUzs");
  const addr = document.getElementById("modalDetailAddress");
  const idEl = document.getElementById("modalDetailId");
  const ownBadge = document.getElementById("modalDetailOwnBadge");
  const linkBtn = document.getElementById("modalDetailDirectLink");
  const specs = document.getElementById("modalDetailSpecs");

  if (img) img.src = photo;
  if (title) title.textContent = item.title;
  if (price) price.textContent = item.price.toLocaleString("ru-RU") + " у.е.";
  if (priceUzsEl) priceUzsEl.textContent = `~ ${priceUzs} (по курсу ЦБ)`;
  if (addr) addr.textContent = `📍 г. Ташкент, ${item.district}, ${item.address}`;
  if (idEl) idEl.textContent = `ID: #${item.id}`;
  if (ownBadge) ownBadge.style.display = isMine ? "inline-block" : "none";
  if (linkBtn) linkBtn.href = `listing.html?id=${item.id}`;

  if (specs) {
    specs.innerHTML = `
      <div class="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
        <span class="block text-[11px] text-on-surface-variant uppercase font-bold tracking-wider mb-0.5">Комнат</span>
        <span class="text-sm font-bold text-on-surface font-display">🚪 ${item.rooms}</span>
      </div>
      <div class="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
        <span class="block text-[11px] text-on-surface-variant uppercase font-bold tracking-wider mb-0.5">Район</span>
        <span class="text-sm font-bold text-on-surface font-display truncate">🗺️ ${escapeHtml(item.district)}</span>
      </div>
      <div class="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
        <span class="block text-[11px] text-on-surface-variant uppercase font-bold tracking-wider mb-0.5">Площадь</span>
        <span class="text-sm font-bold text-on-surface font-display">📐 ~${approxArea}</span>
      </div>
      <div class="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
        <span class="block text-[11px] text-on-surface-variant uppercase font-bold tracking-wider mb-0.5">Дата</span>
        <span class="text-sm font-bold text-on-surface font-display">📅 ${dateStr}</span>
      </div>
    `;
  }

  modal.style.display = "flex";
}

function closeDetails() {
  const m = document.getElementById("detailModal");
  if (m) m.style.display = "none";
}

// ===== 8. Добавление объявления =====
function openCreateModal() {
  if (!isUserLoggedIn()) {
    openAuthModal();
    return;
  }
  document.getElementById("clientAddForm")?.reset();
  const prev = document.getElementById("clientPhotoPreview");
  if (prev) prev.src = "";
  const wrap = document.getElementById("clientPhotoPreviewWrap");
  if (wrap) wrap.style.display = "none";
  const modal = document.getElementById("clientAddModal");
  if (modal) modal.style.display = "flex";
}

function closeCreateModal() {
  const m = document.getElementById("clientAddModal");
  if (m) m.style.display = "none";
}

function handleClientPhotoSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const prev = document.getElementById("clientPhotoPreview");
    if (prev) prev.src = ev.target.result;
    const wrap = document.getElementById("clientPhotoPreviewWrap");
    if (wrap) wrap.style.display = "block";
    const url = document.getElementById("newListingUrl");
    if (url) url.value = "";
  };
  reader.readAsDataURL(file);
}

async function handleClientCreate(e) {
  e.preventDefault();
  if (!isUserLoggedIn()) { openAuthModal(); return; }

  const submitBtn = e.target.querySelector('[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Публикуем..."; }

  let imageUrl = sanitizeImageUrl(document.getElementById("newListingUrl")?.value || "");
  const fileInput = document.getElementById("newListingFile");

  // Загружаем фото в Firebase Storage
  if (fileInput?.files.length > 0) {
    try {
      imageUrl = await fsUploadPhoto(fileInput.files[0]);
    } catch (err) {
      console.warn("Ошибка загрузки фото в Firebase Storage:", err);
      if (!imageUrl) {
        alert("⚠️ Фото не удалось загрузить в Firebase Storage (" + (err?.message || "проверьте правила Storage") + "). Будет использовано изображение по умолчанию или указанная ссылка.");
      }
    }
  }

  const payload = {
    title:    document.getElementById("newListingTitle")?.value || "Без названия",
    price:    parseFloat(document.getElementById("newListingPrice")?.value) || 0,
    district: document.getElementById("newListingDistrict")?.value || "Чиланзар",
    address:  document.getElementById("newListingAddress")?.value || "",
    rooms:    parseInt(document.getElementById("newListingRooms")?.value) || 1,
    imageUrl: imageUrl || "images/room.jpg"
  };

  try {
    await fsCreateListing(payload);
    closeCreateModal();
    alert("✅ Объявление успешно опубликовано!");
    await loadCatalog();
    renderFeatured();
  } catch (err) {
    alert("Ошибка при публикации: " + err.message);
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Опубликовать"; }
  }
}

// ===== 9. Редактирование своего объявления =====
function openEditModal(id) {
  const item = allListings.find(i => i.id == id);
  if (!item) return;
  if (!isUserLoggedIn() || item.ownerId !== getCurrentUserId()) {
    alert("Вы можете редактировать только свои объявления.");
    return;
  }
  document.getElementById("editListingId").value       = item.id;
  document.getElementById("editListingTitle").value    = item.title;
  document.getElementById("editListingPrice").value    = item.price;
  document.getElementById("editListingDistrict").value = item.district;
  document.getElementById("editListingAddress").value  = item.address;
  document.getElementById("editListingRooms").value    = item.rooms;
  document.getElementById("editListingUrl").value      = item.imageUrl || "";
  const wrap = document.getElementById("editPhotoPreviewWrap");
  if (wrap) wrap.style.display = "none";
  document.getElementById("editModal").style.display = "flex";
}

function closeEditModal() {
  const m = document.getElementById("editModal");
  if (m) m.style.display = "none";
}

function handleEditPhotoSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const prev = document.getElementById("editPhotoPreview");
    if (prev) prev.src = ev.target.result;
    const wrap = document.getElementById("editPhotoPreviewWrap");
    if (wrap) wrap.style.display = "block";
    const url = document.getElementById("editListingUrl");
    if (url) url.value = "";
  };
  reader.readAsDataURL(file);
}

async function handleEditSubmit(e) {
  e.preventDefault();
  if (!isUserLoggedIn()) { openAuthModal(); return; }

  const id = document.getElementById("editListingId")?.value;
  let imageUrl = sanitizeImageUrl(document.getElementById("editListingUrl")?.value || "");
  const fileInput = document.getElementById("editListingFile");

  const submitBtn = e.target.querySelector('[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Сохраняем..."; }

  // Загружаем новое фото если выбрано
  if (fileInput?.files.length > 0) {
    try {
      imageUrl = await fsUploadPhoto(fileInput.files[0]);
    } catch (err) {
      console.warn("Ошибка загрузки фото в Firebase Storage:", err);
      alert("⚠️ Не удалось загрузить новое фото в Firebase Storage (" + (err?.message || "проверьте правила Storage") + "). Сохраняем текущую ссылку.");
    }
  }

  const payload = {
    title:    document.getElementById("editListingTitle")?.value,
    price:    parseFloat(document.getElementById("editListingPrice")?.value),
    district: document.getElementById("editListingDistrict")?.value,
    address:  document.getElementById("editListingAddress")?.value,
    rooms:    parseInt(document.getElementById("editListingRooms")?.value),
    imageUrl: imageUrl || null
  };

  try {
    await fsUpdateListing(id, payload);
    closeEditModal();
    alert("✅ Объявление обновлено!");
    await loadCatalog();
    renderFeatured();
  } catch (err) {
    alert("Ошибка при обновлении: " + err.message);
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Сохранить"; }
  }
}

// ===== 10. Удаление своего объявления =====
async function deleteOwnListing(id) {
  if (!isUserLoggedIn()) { openAuthModal(); return; }
  if (!confirm(`Удалить объявление? Это необратимо.`)) return;
  try {
    await fsDeleteListing(id);
    alert("Объявление удалено.");
    await loadCatalog();
    renderFeatured();
  } catch (err) {
    alert("Ошибка при удалении: " + err.message);
  }
}

// ===== 11. Избранное =====
function getFavorites() {
  try { return JSON.parse(localStorage.getItem("locus_favorites")) || []; } catch { return []; }
}
function setFavorites(favs) {
  try { localStorage.setItem("locus_favorites", JSON.stringify(favs)); } catch {}
}
function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx === -1) {
    favs.push(id);
    alert("Добавлено в избранное ❤️");
  } else {
    favs.splice(idx, 1);
    alert("Удалено из избранного");
  }
  setFavorites(favs);
}
function isFavorite(id) { return getFavorites().includes(id); }

// ===== 12. Таблица (admin.html) =====
function initAdminTable() {
  const tableBody = document.getElementById("listingsTableBody");
  if (!tableBody) return;

  function fillTable() {
    tableBody.innerHTML = allListings.map(item => `
      <tr class="border-b border-outline-variant/30 hover:bg-surface-container/50 transition-colors">
        <td class="px-4 py-3 text-xs font-mono text-on-surface-variant">${escapeHtml(String(item.id).slice(0, 8))}…</td>
        <td class="px-4 py-3">
          <div class="font-bold text-sm text-on-surface">${escapeHtml(item.title)}</div>
          <div class="text-xs text-on-surface-variant">${escapeHtml(item.district)}</div>
        </td>
        <td class="px-4 py-3 text-sm font-bold text-primary">${item.price.toLocaleString("ru-RU")} $</td>
        <td class="px-4 py-3 text-xs text-on-surface-variant">${item.rooms} комн.</td>
        <td class="px-4 py-3 text-xs text-on-surface-variant">${item.createdAt ? new Date(item.createdAt).toLocaleDateString("ru-RU") : "—"}</td>
      </tr>
    `).join("");
  }

  fillTable();

  // Сортировка по клику заголовка
  document.querySelectorAll("th[data-sort]").forEach(th => {
    let asc = true;
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      const rows = [...tableBody.querySelectorAll("tr")];
      rows.sort((a, b) => {
        const aVal = a.cells[th.cellIndex]?.textContent || "";
        const bVal = b.cells[th.cellIndex]?.textContent || "";
        return asc ? aVal.localeCompare(bVal, "ru") : bVal.localeCompare(aVal, "ru");
      });
      asc = !asc;
      tableBody.append(...rows);
    });
  });
}

// ===== 13. Страница listing.html =====
async function initListingPage() {
  const container = document.getElementById("listingPageContainer");
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const idParam = urlParams.get("id");
  if (!idParam) {
    const loadEl = document.getElementById("listingLoading");
    if (loadEl) {
      loadEl.innerHTML = `
        <h3>⚠️ Номер объявления не указан</h3>
        <p><a href="catalog.html" class="btn btn-secondary">Перейти в каталог</a></p>
      `;
    }
    return;
  }

  // Ищем сначала в уже загруженных данных
  let item = allListings.find(i => i.id == idParam);
  if (!item) {
    try {
      item = await fsGetListing(idParam);
    } catch {}
  }

  if (!item) {
    const loadEl = document.getElementById("listingLoading");
    if (loadEl) {
      loadEl.innerHTML = `
        <h3>❌ Объявление не найдено или удалено</h3>
        <p><a href="catalog.html" class="btn btn-secondary">Вернуться в каталог</a></p>
      `;
    }
    return;
  }

  // Заполняем страницу
  const loadEl = document.getElementById("listingLoading");
  const viewEl = document.getElementById("listingDetailView");
  if (loadEl) loadEl.style.display = "none";
  if (viewEl) viewEl.style.display = "block";

  const isMine = isUserLoggedIn() && item.ownerId === getCurrentUserId();
  const photo = item.imageUrl || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&auto=format&fit=crop&q=80";
  const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString("ru-RU") : "Недавно";
  const approxArea = (item.rooms * 26 + 10) + " м²";
  const priceUzs = Math.round(item.price * 12750).toLocaleString("ru-RU") + " сум";

  document.title = `${item.title} — Locus Недвижимость`;

  const elId = document.getElementById("pageDetailId");
  const elDate = document.getElementById("pageDetailDate");
  const elTitle = document.getElementById("pageDetailTitle");
  const elAddress = document.getElementById("pageDetailAddress");
  const elPrice = document.getElementById("pageDetailPrice");
  const elPriceUzs = document.getElementById("pageDetailPriceUzs");
  const elImg = document.getElementById("pageDetailImg");
  const elSpecs = document.getElementById("pageDetailSpecs");

  if (elId) elId.textContent = `ID: #${item.id}`;
  if (elDate) elDate.textContent = `Опубликовано: ${dateStr}`;
  if (elTitle) elTitle.textContent = item.title;
  if (elAddress) elAddress.textContent = `📍 г. Ташкент, ${item.district}, ${item.address}`;
  if (elPrice) elPrice.textContent = item.price.toLocaleString("ru-RU") + " у.е.";
  if (elPriceUzs) elPriceUzs.textContent = `~ ${priceUzs} (по курсу ЦБ)`;
  if (elImg) elImg.src = photo;

  if (elSpecs) {
    elSpecs.innerHTML = `
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">meeting_room</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Комнатность</span>
          <span class="text-sm font-bold text-on-surface font-display">${item.rooms} раздельные</span>
        </div>
      </div>
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">straighten</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Общая площадь</span>
          <span class="text-sm font-bold text-on-surface font-display">${approxArea}</span>
        </div>
      </div>
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">location_city</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Район столицы</span>
          <span class="text-sm font-bold text-on-surface font-display">${escapeHtml(item.district)}</span>
        </div>
      </div>
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">brush</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Состояние ремонта</span>
          <span class="text-sm font-bold text-on-surface font-display">Евроремонт</span>
        </div>
      </div>
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">apartment</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Материал стен</span>
          <span class="text-sm font-bold text-on-surface font-display">Кирпич-монолит</span>
        </div>
      </div>
      <div class="bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/30 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
          <span class="material-symbols-outlined text-xl">calendar_today</span>
        </div>
        <div>
          <span class="text-xs text-on-surface-variant block font-medium">Размещение</span>
          <span class="text-sm font-bold text-on-surface font-display">${dateStr}</span>
        </div>
      </div>
    `;
  }

  // Ипотечный расчёт
  const downPayment = Math.round(item.price * 0.3);
  const loanAmount = item.price - downPayment;
  const monthlyRate = 0.18 / 12;
  const months = 120;
  const monthlyPayment = Math.round(loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1));

  const elDown = document.getElementById("detailCalcDown");
  const elMonthly = document.getElementById("detailCalcMonthly");
  if (elDown) elDown.value = `${downPayment.toLocaleString("ru-RU")} у.е.`;
  if (elMonthly) elMonthly.value = `~ ${monthlyPayment.toLocaleString("ru-RU")} у.е./мес`;

  // Своё объявление?
  const controls = document.getElementById("pageOwnControls");
  if (isMine) {
    if (controls) controls.style.display = "block";
    const editBtn = document.getElementById("pageEditBtn");
    const delBtn = document.getElementById("pageDeleteBtn");
    if (editBtn) editBtn.onclick = () => { window.location.href = `catalog.html?edit=${encodeURIComponent(item.id)}`; };
    if (delBtn) delBtn.onclick = async () => {
      await deleteOwnListing(item.id);
      window.location.href = "catalog.html";
    };
  } else if (controls) {
    controls.style.display = "none";
  }
}

// ===== Калькулятор стоимости 1 м² =====
function initStitchCalculator() {
  const districtSelect = document.getElementById("calc-district");
  const areaInput = document.getElementById("calc-area");
  const totalOutput = document.getElementById("calc-total");
  const rateOutput = document.getElementById("calc-rate");

  function updateCalc() {
    if (!districtSelect || !areaInput || !totalOutput || !rateOutput) return;
    const rate = parseInt(districtSelect.value, 10) || 870;
    const area = parseFloat(areaInput.value) || 0;
    const total = Math.round(rate * area);
    rateOutput.textContent = `${rate} $/м²`;
    totalOutput.textContent = `$${total.toLocaleString("en-US")}`;
  }

  if (districtSelect && areaInput) {
    districtSelect.addEventListener("change", updateCalc);
    areaInput.addEventListener("input", updateCalc);
    updateCalc();
  }
}

// ===== Выбор комнат в Hero на главной =====
function initHeroRoomButtons() {
  window.selectedHeroRooms = "all";
  const roomButtons = document.querySelectorAll(".room-btn");
  if (!roomButtons.length) return;

  roomButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const isAlreadyActive = btn.classList.contains("bg-surface-container-lowest") && btn.dataset.rooms !== "all";

      roomButtons.forEach(b => {
        b.classList.remove("bg-surface-container-lowest", "text-primary", "shadow-xs");
        b.classList.add("text-on-surface-variant");
      });

      if (isAlreadyActive) {
        const allBtn = document.querySelector('.room-btn[data-rooms="all"]');
        if (allBtn) {
          allBtn.classList.add("bg-surface-container-lowest", "text-primary", "shadow-xs");
          allBtn.classList.remove("text-on-surface-variant");
        }
        window.selectedHeroRooms = "all";
      } else {
        btn.classList.add("bg-surface-container-lowest", "text-primary", "shadow-xs");
        btn.classList.remove("text-on-surface-variant");
        window.selectedHeroRooms = btn.dataset.rooms || "all";
      }
    });
  });
}

// ===== Утилиты =====
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ===== Firebase Auth UI =====
function initAuthHeader() {
  const headerRight = document.getElementById("headerAuthContainer");
  if (!headerRight) return;

  const authHtml = currentAuthUser ? `
    <div class="flex items-center gap-1.5 sm:gap-2 min-w-0">
      <span class="text-xs font-bold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200 px-2.5 sm:px-3 py-1.5 rounded-xl hidden sm:inline-block max-w-[160px] lg:max-w-none truncate" title="${escapeHtml(currentAuthUser.email || '')}">
        👤 ${escapeHtml(currentAuthUser.email)}
      </span>
      <button onclick="logoutUser()" class="text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 px-2.5 sm:px-3 py-1.5 rounded-xl transition whitespace-nowrap">
        Выйти
      </button>
    </div>
  ` : `
    <button onclick="openAuthModal()" class="text-xs font-bold bg-primary text-white px-2.5 sm:px-3.5 py-2 rounded-xl shadow-xs hover:bg-blue-700 transition flex items-center gap-1.5 whitespace-nowrap">
      <span class="material-symbols-outlined text-sm">login</span>
      <span class="hidden sm:inline">Войти / Регистрация</span>
      <span class="sm:hidden">Войти</span>
    </button>
  `;

  headerRight.innerHTML = authHtml;
}

function openAuthModal() {
  let m = document.getElementById("authModal");
  if (!m) {
    m = document.createElement("div");
    m.id = "authModal";
    document.body.appendChild(m);
  }
  m.className = "modal-overlay";
  m.innerHTML = `
    <div class="w-full max-w-md mx-3 bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[92dvh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div class="flex gap-2">
          <button id="modalTabLogin" onclick="switchModalAuthTab('login')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-white">Вход</button>
          <button id="modalTabRegister" onclick="switchModalAuthTab('register')" class="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">Регистрация</button>
        </div>
        <button onclick="closeAuthModal()" class="text-slate-400 hover:text-slate-600 text-lg font-bold">✕</button>
      </div>

      <form id="modalAuthForm" onsubmit="submitModalAuth(event)" class="space-y-4">
        <div id="modalAuthError" class="hidden p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold"></div>

        <div>
          <label class="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">Email</label>
          <input type="email" id="modalAuthEmail" placeholder="user@example.uz" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 p-2.5 text-sm" required />
        </div>

        <div>
          <label class="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">Пароль (от 6 символов)</label>
          <input type="password" id="modalAuthPassword" placeholder="••••••••" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 p-2.5 text-sm" required />
        </div>

        <button type="submit" id="modalAuthSubmitBtn" class="w-full bg-primary text-white text-xs font-bold py-3 rounded-xl shadow-xs hover:bg-blue-700 transition">
          Войти
        </button>
      </form>
    </div>
  `;
  m.style.display = "flex";
}

function closeAuthModal() {
  const m = document.getElementById("authModal");
  if (m) m.style.display = "none";
}

let modalAuthMode = "login";
function switchModalAuthTab(mode) {
  modalAuthMode = mode;
  const bL = document.getElementById("modalTabLogin");
  const bR = document.getElementById("modalTabRegister");
  const btn = document.getElementById("modalAuthSubmitBtn");
  if (!bL || !bR || !btn) return;
  if (mode === "login") {
    bL.className = "px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-white";
    bR.className = "px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100";
    btn.textContent = "Войти";
  } else {
    bR.className = "px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-white";
    bL.className = "px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100";
    btn.textContent = "Зарегистрироваться";
  }
}

async function submitModalAuth(e) {
  e.preventDefault();
  const email = document.getElementById("modalAuthEmail").value.trim().toLowerCase();
  const password = document.getElementById("modalAuthPassword").value;
  const errEl = document.getElementById("modalAuthError");
  const submitBtn = document.getElementById("modalAuthSubmitBtn");
  errEl.classList.add("hidden");
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Загрузка..."; }

  try {
    if (modalAuthMode === "register") {
      await fsRegister(email, password);
      closeAuthModal();
      alert(`✅ Регистрация успешна! Добро пожаловать, ${email}`);
    } else {
      await fsLogin(email, password);
      closeAuthModal();
      alert(`✅ Вы вошли как ${email}`);
    }
    renderCatalog();
  } catch (err) {
    let msg = "Ошибка авторизации";
    if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
      msg = "Неверный email или пароль";
    } else if (err.code === "auth/email-already-in-use") {
      msg = "Этот email уже зарегистрирован";
    } else if (err.code === "auth/weak-password") {
      msg = "Пароль слишком простой (минимум 6 символов)";
    } else if (err.message) {
      msg = err.message;
    }
    errEl.textContent = msg;
    errEl.classList.remove("hidden");
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = modalAuthMode === "register" ? "Зарегистрироваться" : "Войти";
    }
  }
}

async function logoutUser() {
  try {
    await fsLogout();
    renderCatalog();
    alert("Вы вышли из системы.");
  } catch (err) {
    console.error(err);
  }
}

// ===== Загрузка при старте =====
async function init() {
  initHeroRoomButtons();
  await loadCatalog();
  renderFeatured();
  initListingPage();
  initStitchCalculator();
  initAdminTable();
  initAuthHeader();
}

init();

// ===== Экспорт функций в глобальный window (нужно для onclick= в HTML) =====
window.setCurrency          = setCurrency;
window.toggleNotifications  = toggleNotifications;
window.heroQuickSearch      = heroQuickSearch;
window.goToDistrict         = goToDistrict;
window.onSearch             = onSearch;
window.onSortChange         = onSortChange;
window.onCatalogRoomClick   = onCatalogRoomClick;
window.onMaxPriceChange     = onMaxPriceChange;
window.resetAllFilters      = resetAllFilters;
window.goToCatalogPage      = goToCatalogPage;
window.openDetails          = openDetails;
window.closeDetails         = closeDetails;
window.openCreateModal      = openCreateModal;
window.closeCreateModal     = closeCreateModal;
window.handleClientPhotoSelect = handleClientPhotoSelect;
window.handleClientCreate   = handleClientCreate;
window.openEditModal        = openEditModal;
window.closeEditModal       = closeEditModal;
window.handleEditPhotoSelect = handleEditPhotoSelect;
window.handleEditSubmit     = handleEditSubmit;
window.deleteOwnListing     = deleteOwnListing;
window.toggleFavorite       = toggleFavorite;
window.openAuthModal        = openAuthModal;
window.closeAuthModal       = closeAuthModal;
window.switchModalAuthTab   = switchModalAuthTab;
window.submitModalAuth      = submitModalAuth;
window.logoutUser           = logoutUser;
window.seedStarterListings  = seedStarterListings;
window.loadCatalog          = loadCatalog;
