import { describe, expect, it } from 'vitest';
import { completeLog, stepLog } from './steps';
import { TEMPLATES } from './templates';
import type { Habit } from './types';

const morning = TEMPLATES[0] as Habit;
const night = TEMPLATES[1] as Habit;

describe('rutinitas berlangkah', () => {
  it('templat memuat 6 langkah pagi dan 5 malam', () => {
    expect([morning.steps!.length, night.steps!.length]).toEqual([6, 5]);
  });
  it('tuntas tanpa langkah opsional', () => {
    expect(stepLog(night, ['l1', 'l2', 'l3'])).toMatchObject({ count: 3, done: false });
    expect(stepLog(night, ['l1', 'l2', 'l3', 'l4'])?.done).toBe(true);
    expect(completeLog(night).steps).toEqual(['l1', 'l2', 'l3', 'l4']);
  });
  it('tanpa centang berarti tanpa catatan', () => expect(stepLog(night, [])).toBeNull());
  it('sunscreen diulang tiga kali sehari', () => expect([TEMPLATES[2].reminder, ...TEMPLATES[2].extraTimes!]).toEqual(['09:00', '11:30', '14:00']));
});
