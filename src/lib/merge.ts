import type { Data, Habit, Log, Stop } from './types';

type Stamped = { updatedAt?: number };

/** JSON dengan urutan kunci tetap, untuk membandingkan isi. */
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`).join(',')}}`
      : JSON.stringify(v);

const newer = <T extends Stamped>(a: T | undefined, b: T): T => {
  if (!a) return b;
  const diff = (a.updatedAt ?? 0) - (b.updatedAt ?? 0);
  return diff ? (diff > 0 ? a : b) : stable(a) >= stable(b) ? a : b;
};

/** Isi data tanpa urutan daftar dan tanpa preferensi lokal (tema). */
export const fingerprint = (d: Data) =>
  stable({
    ...d,
    theme: undefined,
    habits: [...d.habits].sort((a, b) => (a.id < b.id ? -1 : 1)),
    deleted: d.deleted ?? {},
    resetAt: d.resetAt ?? 0,
    nameAt: d.nameAt ?? 0,
    notes: d.notes ?? {},
    claims: d.claims ?? {},
    buys: d.buys ?? {},
    rewards: d.rewards ?? {},
    tasks: d.tasks ?? {},
    water: d.water ?? {},
    money: d.money ?? {},
    school: d.school ?? {},
    ibadah: d.ibadah ?? {},
    stops: d.stops ?? {},
    sleep: d.sleep ?? {},
  });

/**
 * Menggabungkan dua salinan data: per kebiasaan dan per catatan, yang terbaru menang.
 * Penghapusan dan pengosongan diingat, sehingga data lama tidak hidup kembali.
 */
export const mergeData = (local: Data, remote: Data): Data => {
  const resetAt = Math.max(local.resetAt ?? 0, remote.resetAt ?? 0);
  const alive = (x: Stamped) => (x.updatedAt ?? 0) >= resetAt;

  const deleted = { ...remote.deleted };
  for (const [id, at] of Object.entries(local.deleted ?? {})) deleted[id] = Math.max(at, deleted[id] ?? 0);

  const habits = new Map<string, Habit>();
  for (const h of [...local.habits, ...remote.habits])
    if (alive(h) && !deleted[h.id]) habits.set(h.id, newer(habits.get(h.id), h));

  const logs: Record<string, Log> = {};
  for (const [key, log] of [...Object.entries(local.logs), ...Object.entries(remote.logs)])
    if (alive(log) && !deleted[key.split('|')[0]]) logs[key] = newer(logs[key], log);

  const notes: NonNullable<Data['notes']> = {};
  for (const [date, note] of [...Object.entries(local.notes ?? {}), ...Object.entries(remote.notes ?? {})])
    if (alive(note)) notes[date] = newer(notes[date], note);

  // Gabungan per kunci; yang lebih baru menang, yang lebih tua dari pengosongan dibuang.
  const union = <T extends { at: number }>(a: Record<string, T> = {}, b: Record<string, T> = {}) => {
    const out: Record<string, T> = {};
    for (const [key, x] of [...Object.entries(a), ...Object.entries(b)]) {
      const old = out[key];
      if (x.at >= resetAt && (!old || x.at > old.at || (x.at === old.at && stable(x) > stable(old)))) out[key] = x;
    }
    return out;
  };
  const title = [local.title, remote.title].filter((t) => t && t.at >= resetAt).sort((a, b) => b!.at - a!.at || (a!.id < b!.id ? -1 : 1))[0];

  const budget = [local.budget, remote.budget].filter((b) => b && b.at >= resetAt).sort((a, b) => b!.at - a!.at || b!.amount - a!.amount)[0];

  const profile = [local.profile, remote.profile].filter((x) => x && x.at >= resetAt).sort((a, b) => b!.at - a!.at || (stable(a) < stable(b) ? 1 : -1))[0];

  const rate = [local.rate, remote.rate].filter((r) => r && r.at >= resetAt).sort((a, b) => b!.at - a!.at || b!.amount - a!.amount)[0];

  const localReset = local.resetAt ?? 0;
  const remoteReset = remote.resetAt ?? 0;
  const createdAt =
    localReset !== remoteReset ? (localReset > remoteReset ? local : remote).createdAt
      : local.createdAt < remote.createdAt ? local.createdAt : remote.createdAt;

  const nameDiff = (local.nameAt ?? 0) - (remote.nameAt ?? 0);
  const nameFrom = nameDiff ? (nameDiff > 0 ? local : remote) : local.name >= remote.name ? local : remote;

  return {
    version: 1,
    theme: local.theme,
    name: nameFrom.name,
    nameAt: nameFrom.nameAt,
    createdAt,
    resetAt,
    deleted,
    habits: [...habits.values()],
    logs,
    notes,
    claims: union(local.claims, remote.claims),
    buys: union(local.buys, remote.buys),
    rewards: union(local.rewards, remote.rewards),
    title,
    tasks: union(local.tasks, remote.tasks),
    water: union(local.water, remote.water),
    money: union(local.money, remote.money),
    school: union(local.school, remote.school),
    budget,
    profile,
    ai: [local.ai, remote.ai].filter((x) => x && x.at >= resetAt).sort((a, b) => b!.at - a!.at || (stable(a) < stable(b) ? 1 : -1))[0],
    social: [local.social, remote.social].filter((x) => x && x.at >= resetAt).sort((a, b) => b!.at - a!.at || (stable(a) < stable(b) ? 1 : -1))[0],
    ibadah: union(local.ibadah, remote.ibadah),
    stops: union(local.stops as Record<string, Stop>, remote.stops as Record<string, Stop>),
    sleep: union(local.sleep, remote.sleep),
    rate,
  };
};
