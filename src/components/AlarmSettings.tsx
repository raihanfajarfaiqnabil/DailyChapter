import { useCallback, useEffect, useState } from 'react';
import { BellRing, Check } from 'lucide-react';
import { FullScreen, fullScreenOn, setFullScreenOn } from '../lib/fullscreen';
import { isNative } from '../lib/native';
import { askPermission, rescheduleSoon } from '../lib/reminders';
import { TEST_EVENT } from './AlarmScreen';
import { toast } from './Toaster';

export function AlarmSettings() {
  const [on, setOn] = useState(fullScreenOn);
  const [status, setStatus] = useState<{ overlay: boolean; fullScreen: boolean } | null>(null);
  const load = useCallback(() => void (isNative && FullScreen.status().then(setStatus).catch(() => {})), []);
  useEffect(() => {
    load();
    document.addEventListener('visibilitychange', load);
    return () => document.removeEventListener('visibilitychange', load);
  }, [load]);

  const test = async () => {
    if (!isNative) return void dispatchEvent(new Event(TEST_EVENT));
    if (!(await askPermission())) return toast('Izinkan notifikasi dulu.');
    await FullScreen.test();
    toast('Muncul dalam 5 detik. Coba pindah ke aplikasi lain.');
  };

  return (
    <section className="card">
      <h2><BellRing size={20} /> Pengingat layar penuh</h2>
      <label className="switch"><input type="checkbox" checked={on} onChange={async (e) => {
        const next = e.target.checked;
        setFullScreenOn(next);
        setOn(next);
        if (isNative) {
          if (next) await askPermission();
          rescheduleSoon();
        }
      }} /> Tutup layar saat waktunya tiba</label>
      <p className="muted">{isNative ? 'Berlaku untuk jam pengingat kebiasaan dan jadwal kuliah. Aktifkan kedua izin agar muncul walau HP sedang dipakai.' : 'Di web hanya muncul selama DailyChapter terbuka. Di aplikasi Android muncul walau aplikasinya ditutup.'}</p>
      {on && status && (
        <div className="buttons">
          <button className="secondary" onClick={() => void FullScreen.openOverlay()}>{status.overlay && <Check size={18} />} Tampil di atas aplikasi lain</button>
          <button className="secondary" onClick={() => void FullScreen.openFullScreen()}>{status.fullScreen && <Check size={18} />} Layar penuh saat terkunci</button>
        </div>
      )}
      {on && <button className="primary" onClick={() => void test()}>Coba sekarang</button>}
    </section>
  );
}
