// ============================================================
// Locus Real Estate — Firebase Initialization
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDrQbQfcsrG_d24jNhuEDx05h2pDeT3pSs",
  authDomain: "locus-c003c.firebaseapp.com",
  projectId: "locus-c003c",
  storageBucket: "locus-c003c.firebasestorage.app",
  messagingSenderId: "337081072266",
  appId: "1:337081072266:web:ae0a3d9d9edacea14dcb73",
  measurementId: "G-ER4WNFP4VY"
};

const app = initializeApp(firebaseConfig);
export const db      = getFirestore(app);
export const auth    = getAuth(app);
export const storage = getStorage(app);

// ---- Listings CRUD ----

/** Загрузить все объявления из Firestore */
export async function fsGetListings() {
  const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString() }));
}

/** Получить одно объявление по ID */
export async function fsGetListing(id) {
  const snap = await getDoc(doc(db, "listings", String(id)));
  if (!snap.exists()) return null;
  const data = snap.data();
  return { id: snap.id, ...data, createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString() };
}

/** Создать объявление */
export async function fsCreateListing(payload) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Необходимо войти в аккаунт Firebase для публикации объявления.");
  }
  const docRef = await addDoc(collection(db, "listings"), {
    ...payload,
    ownerId: user.uid,
    ownerEmail: user.email || "",
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

/** Обновить объявление */
export async function fsUpdateListing(id, payload) {
  if (!auth.currentUser) {
    throw new Error("Необходимо войти в аккаунт Firebase для редактирования объявления.");
  }
  await updateDoc(doc(db, "listings", String(id)), { ...payload, updatedAt: serverTimestamp() });
}

/** Быстро обновить цену объявления */
export async function fsUpdatePrice(id, price) {
  return fsUpdateListing(id, { price: Number(price) });
}

/** Удалить объявление */
export async function fsDeleteListing(id) {
  if (!auth.currentUser) {
    throw new Error("Необходимо войти в аккаунт Firebase для удаления объявления.");
  }
  await deleteDoc(doc(db, "listings", String(id)));
}

/** Стартовый набор объявлений для первичного наполнения Firestore */
export const STARTER_LISTINGS = [
  {
    title: "2-комн. рядом с метро Чиланзар",
    price: 48000,
    district: "Чиланзар",
    address: "ул. Катартал, д. 12",
    rooms: 2,
    imageUrl: "images/room.jpg"
  },
  {
    title: "3-комн. с дизайнерским ремонтом",
    price: 71000,
    district: "Юнусабад",
    address: "14-й квартал, д. 5",
    rooms: 3,
    imageUrl: "images/kitchen.jpg"
  },
  {
    title: "1-комн. видовая студия",
    price: 32000,
    district: "Мирзо-Улугбек",
    address: "пр-т Мустакиллик, д. 88",
    rooms: 1,
    imageUrl: "images/view.jpg"
  },
  {
    title: "3-комн. в ЖК «Mirabad Avenue»",
    price: 88000,
    district: "Мирабад",
    address: "ул. Нукусская, 21",
    rooms: 3,
    imageUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop&q=80"
  },
  {
    title: "4-комн. семейная квартира",
    price: 95000,
    district: "Яккасарай",
    address: "ул. Шота Руставели, д. 112",
    rooms: 4,
    imageUrl: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&auto=format&fit=crop&q=80"
  },
  {
    title: "2-комн. новостройка с террасой",
    price: 62000,
    district: "Шайхантахур",
    address: "ул. Навои, д. 24",
    rooms: 2,
    imageUrl: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop&q=80"
  }
];

/** Загрузить стартовые объявления в Firestore от имени текущего пользователя */
export async function fsSeedStarterListings() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Войдите в аккаунт Firebase, чтобы загрузить объявления.");
  }
  const existing = await fsGetListings();
  const existingTitles = new Set(existing.map(item => (item.title || "").trim().toLowerCase()));
  let created = 0;
  for (const item of STARTER_LISTINGS) {
    if (existingTitles.has(item.title.trim().toLowerCase())) continue;
    await addDoc(collection(db, "listings"), {
      ...item,
      ownerId: user.uid,
      ownerEmail: user.email || "",
      createdAt: serverTimestamp()
    });
    created += 1;
  }
  return created;
}

/** Загрузить фото в Firebase Storage, вернуть публичный URL */
export async function fsUploadPhoto(file) {
  const uid = auth.currentUser ? auth.currentUser.uid : "anon";
  const path = `listings/${uid}/${Date.now()}_${file.name}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, file);
  return await getDownloadURL(ref);
}

// ---- Auth ----

export async function fsRegister(email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function fsLogin(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function fsLogout() {
  await signOut(auth);
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}
