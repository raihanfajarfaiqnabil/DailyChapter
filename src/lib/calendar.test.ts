import { describe, expect, it, vi } from 'vitest';
import type { Habit } from './types';

vi.mock('./store', () => ({ getData: () => ({ habits: [] }), subscribe: () => () => {} }));
vi.stubGlobal('localStorage', { getItem: () => null });
const { entries, googleLink } = await import('./calendar');

const habit = { id: 'a', name: 'Olahraga', status: 'active', startDate: '2026-12-01', reminder: '06:30', schedule: { type: 'days', days: [1, 3] } } as Habit;

describe('acara kalender', () => {
  it('mulai di hari yang dijadwalkan', () => {
    const [e] = entries([habit], '2026-12-31'); // Kamis
    expect(e.start.getDay()).toBe(1);
    expect(new URL(googleLink(e)).searchParams.get('recur')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO,WE');
  });
  it('tanpa jam tidak masuk kalender', () => expect(entries([{ ...habit, reminder: undefined }], '2026-12-31')).toEqual([]));
});
