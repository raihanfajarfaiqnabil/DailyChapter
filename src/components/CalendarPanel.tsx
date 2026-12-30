import { CalendarPlus } from 'lucide-react';
import { disableCalendar, enableCalendar, entries, googleLink, useCalendar } from '../lib/calendar';
import { isNative } from '../lib/native';
import type { Data } from '../lib/types';

export function CalendarPanel({ data, today }: { data: Data; today: string }) {
  const { on, message } = useCalendar();
  const list = entries(data.habits, today);
  return (
    <section className="panel calendar-panel">
      <h2>Google Calendar</h2>
      {isNative ? (
        <>
          <p className="muted">Jadwal berjam ditulis ke kalender HP dan ikut tersinkron ke akun Google. Perubahan jadwal mengikuti otomatis.</p>
          <button className={on ? 'secondary' : 'primary'} onClick={on ? disableCalendar : enableCalendar}>
            <CalendarPlus size={18} /> {on ? 'Matikan sinkron kalender' : 'Sinkronkan otomatis'}
          </button>
        </>
      ) : list.length ? (
        <>
          <p className="muted">Ketuk jadwalnya, lalu tekan Simpan di Google Calendar. Sinkron otomatis ada di APK Android.</p>
          <ul className="list">
            {list.map((e) => (
              <li key={e.key}><a className="secondary" href={googleLink(e)} target="_blank" rel="noreferrer"><CalendarPlus size={18} /> {e.title}, {e.key.split('|')[1]}</a></li>
            ))}
          </ul>
        </>
      ) : <p className="muted">Beri jam pada kebiasaan dulu, lalu jadwalnya bisa ditambahkan ke kalender.</p>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
