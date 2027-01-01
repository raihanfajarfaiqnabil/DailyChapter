import { registerPlugin } from '@capacitor/core';

export interface BlockConfig {
  on: boolean;
  adult: boolean;
  gambling: boolean;
  apps: string[];
  sites: string[];
  from: string;
  to: string;
  lockUntil: number;
  limitMinutes: number;
  limitVideos: number;
}
export interface App { id: string; name: string }

export const EMPTY: BlockConfig = { on: false, adult: false, gambling: false, apps: [], sites: [], from: '', to: '', lockUntil: 0, limitMinutes: 0, limitVideos: 0 };
export interface UsageToday { granted: boolean; total: number; videos: number; apps: { id: string; name: string; ms: number }[] }

export const Blocker = registerPlugin<{
  status(): Promise<{ granted: boolean; config: string; dns?: string }>;
  openDnsSettings(): Promise<void>;
  save(o: { config: string }): Promise<void>;
  saveStudy(o: { study: string }): Promise<void>;
  openSettings(): Promise<void>;
  openAppInfo(): Promise<void>;
  usage(): Promise<UsageToday>;
  openUsageSettings(): Promise<void>;
  listApps(): Promise<{ apps: App[] }>;
}>('Blocker');

/** Filter keluarga gratis CleanBrowsing: memblokir situs dewasa dan memaksa pencarian aman. */
export const SAFE_DNS = 'family-filter-dns.cleanbrowsing.org';
export const SOCIAL_APPS = ['com.instagram.android', 'com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.google.android.youtube', 'com.facebook.katana', 'com.twitter.android', 'com.snapchat.android', 'com.instagram.barcelona'];

export const readConfig = (raw: string): BlockConfig => {
  try {
    return { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    return EMPTY;
  }
};

/** "https://www.Instagram.com/abc" menjadi "instagram.com"; null bila bukan alamat situs. */
export const toDomain = (text: string): string | null => {
  const host = text.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').split(/[/?#:]/)[0].replace(/^www\./, '');
  return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host) ? host : null;
};
