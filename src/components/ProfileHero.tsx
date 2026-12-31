import { useState, type ChangeEvent } from 'react';
import { Camera, ImageIcon } from 'lucide-react';
import { upload } from '../lib/media';
import { loadCloud, useSession } from '../lib/session';
import { getData, saveProfile, setName } from '../lib/store';
import type { Data } from '../lib/types';
import { toast } from './Toaster';

/** Salin profil ke Sosmed agar terlihat orang lain. */
const publish = async () => {
  const { name, profile } = getData();
  await (await import('../lib/social')).publishProfile({ name: name.slice(0, 30), bio: profile?.bio ?? '', photo: profile?.photo ?? '', cover: profile?.cover ?? '' });
};

export function ProfileHero({ data, subtitle }: { data: Data; subtitle: string }) {
  const { user } = useSession();
  const [busy, setBusy] = useState('');
  const sync = () => user && void publish().catch(() => toast('Profil belum tersalin ke Sosmed.'));

  const pick = (field: 'photo' | 'cover') => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file?.type.startsWith('image/')) return;
    setBusy(field);
    try {
      saveProfile({ [field]: await upload(file) });
      await loadCloud();
      sync();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Foto belum terunggah.');
    }
    setBusy('');
  };

  return (
    <section className="card person editable">
      <div className="cover">
        {data.profile?.cover && <img src={data.profile.cover} alt="" />}
        <label className="edit" aria-label="Ubah latar belakang"><ImageIcon size={18} />{busy === 'cover' && ' …'}<input type="file" accept="image/*" hidden onChange={pick('cover')} /></label>
      </div>
      <label className="photo" aria-label="Ubah foto profil">
        {data.profile?.photo ? <img className="pfp" src={data.profile.photo} alt="" /> : <span className="pfp">{(data.name.trim()[0] ?? '?').toUpperCase()}</span>}
        <i>{busy === 'photo' ? '…' : <Camera size={16} />}</i>
        <input type="file" accept="image/*" hidden onChange={pick('photo')} />
      </label>
      <input value={data.name} maxLength={30} onChange={(e) => setName(e.target.value)} onBlur={sync} placeholder="Tulis namamu" aria-label="Nama panggilan" />
      <small>{subtitle}</small>
      <textarea rows={2} maxLength={200} value={data.profile?.bio ?? ''} onChange={(e) => saveProfile({ bio: e.target.value })} onBlur={sync} placeholder="Tulis bio singkatmu" aria-label="Bio" />
      {user && <a className="link" href={`#/orang/${user.uid}`}>Lihat profil dan unggahanku</a>}
    </section>
  );
}
