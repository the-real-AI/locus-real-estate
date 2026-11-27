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
  const docRef = await addDoc(collection(db, "listings"), {
    ...payload,
    ownerId: user ? user.uid : "anonymous",
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

/** Обновить объявление */
export async function fsUpdateListing(id, payload) {
  await updateDoc(doc(db, "listings", String(id)), { ...payload, updatedAt: serverTimestamp() });
}

/** Удалить объявление */
export async function fsDeleteListing(id) {
  await deleteDoc(doc(db, "listings", String(id)));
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
