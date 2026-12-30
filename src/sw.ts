import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { firebaseConfig } from './firebase-config';

declare const self: Window & { __WB_MANIFEST: (string | { url: string; revision: string | null })[]; skipWaiting(): void; clients: { claim(): void } };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
// Versi baru menunggu sampai pengguna memilih "Update sekarang".
self.addEventListener('message', (e) => (e as Event & { data?: { type?: string } }).data?.type === 'SKIP_WAITING' && self.skipWaiting());
self.addEventListener('activate', () => self.clients.claim());

// Pembaca teks untuk scan produk: simpan sesudah unduhan pertama agar bisa dipakai tanpa internet.
type FetchEvent = Event & { request: Request; respondWith(r: Promise<Response>): void };
self.addEventListener('fetch', (event) => {
  const { request, respondWith } = event as FetchEvent;
  if (request.method !== 'GET' || !new URL(request.url).pathname.includes('/ocr/')) return;
  respondWith.call(event, caches.open('dc-ocr-7').then(async (cache) => {
    const hit = await cache.match(request);
    if (hit) return hit;
    const res = await fetch(request);
    if (res.ok) void cache.put(request, res.clone());
    return res;
  }));
});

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
