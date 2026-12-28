import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { firebaseConfig } from './firebase-config';

declare const self: Window & { __WB_MANIFEST: (string | { url: string; revision: string | null })[]; skipWaiting(): void; clients: { claim(): void } };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
self.skipWaiting();
self.addEventListener('activate', () => self.clients.claim());

// Menampilkan notifikasi FCM saat aplikasi tertutup. Harus dipanggil saat evaluasi awal.
try {
  getMessaging(initializeApp(firebaseConfig));
} catch {
  // Peramban tanpa dukungan push tetap mendapat mode offline.
}
