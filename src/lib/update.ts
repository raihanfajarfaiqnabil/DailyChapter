import { isNative } from './native';

const BUILD = Number(import.meta.env.VITE_BUILD ?? 0);
const RELEASE = 'https://api.github.com/repos/raihanfajarfaiqnabil/DailyChapter/releases/tags/apk-terbaru';
export const DOWNLOAD_PAGE = 'https://dailychapter.vercel.app/unduh/';

export interface Update {
  id: string;
  apply: () => void;
}

/** Memberi tahu bila ada versi baru. Mengembalikan fungsi untuk berhenti memantau. */
export const watchUpdates = (found: (u: Update) => void) => {
  let timer: ReturnType<typeof setInterval> | undefined;
  let stopped = false;
  let check: () => void = () => {};
  const onVisible = () => document.visibilityState === 'visible' && check();
  const start = () => {
    if (stopped) return;
    check();
    timer = setInterval(check, 30 * 60_000);
    document.addEventListener('visibilitychange', onVisible);
  };

  if (isNative) {
    check = () => {
      if (!BUILD) return;
      void fetch(RELEASE)
        .then((r) => (r.ok ? r.json() : null))
        .then((release) => {
          const latest = Number(/build=(\d+)/.exec(release?.body ?? '')?.[1] ?? 0);
          if (latest > BUILD && !stopped) found({ id: `apk-${latest}`, apply: () => void window.open(DOWNLOAD_PAGE, '_blank') });
        })
        .catch(() => {});
    };
    start();
  } else if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.ready.then((reg) => {
      const offer = (worker: ServiceWorker | null) => {
        // Tanpa controller berarti pemasangan pertama, bukan pembaruan.
        if (!worker || !navigator.serviceWorker.controller || stopped) return;
        found({
          id: 'web',
          apply: () => {
            navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
            worker.postMessage({ type: 'SKIP_WAITING' });
          },
        });
      };
      offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => worker.state === 'installed' && offer(worker));
      });
      check = () => void reg.update().catch(() => {});
      start();
    });
  }

  return () => {
    stopped = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
};

/** Cek pembaruan atas permintaan pengguna. Mengembalikan pesan untuk ditampilkan. */
export const checkNow = async (): Promise<string> => {
  try {
    if (isNative) {
      const res = await fetch(RELEASE);
      if (!res.ok) throw new Error();
      const latest = Number(/build=(\d+)/.exec((await res.json()).body ?? '')?.[1] ?? 0);
      if (!latest || !BUILD) return 'Versi aplikasi belum bisa dibandingkan.';
      if (latest <= BUILD) return 'Sudah versi terbaru.';
      window.open(DOWNLOAD_PAGE, '_blank');
      return 'Ada versi baru. Halaman unduh dibuka.';
    }
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return 'Muat ulang halaman untuk versi terbaru.';
    await reg.update();
    return reg.installing || reg.waiting ? 'Ada versi baru, sedang disiapkan.' : 'Sudah versi terbaru.';
  } catch {
    return 'Belum bisa dicek. Periksa koneksi.';
  }
};
