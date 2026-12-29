import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { firebaseConfig } from './firebase-config';

declare const self: Window & { __WB_MANIFEST: (string | { url: string; revision: string | null })[]; skipWaiting(): void; clients: { claim(): void } };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
self.skipWaiting();
self.addEventListener('activate', () => self.clients.claim());

// Ketuk pengingat: buka atau fokuskan aplikasi.
type ClickEvent = Event & { notification: Notification; waitUntil(p: Promise<unknown>): void };
type Clients = { matchAll(o: { type: 'window' }): Promise<{ focus(): Promise<unknown> }[]>; openWindow(url: string): Promise<unknown> };
self.addEventListener('notificationclick', (event) => {
  const e = event as ClickEvent;
  if (!e.notification.tag.startsWith('dc-')) return;
  e.notification.close();
  const clients = self.clients as unknown as Clients;
  e.waitUntil(clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : clients.openWindow('./'))));
});

// Menampilkan notifikasi FCM saat aplikasi tertutup. Harus dipanggil saat evaluasi awal.
try {
  getMessaging(initializeApp(firebaseConfig));
} catch {
  // Peramban tanpa dukungan push tetap mendapat mode offline.
}
