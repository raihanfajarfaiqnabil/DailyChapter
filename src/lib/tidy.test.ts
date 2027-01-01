import { expect, it } from 'vitest';
import { tidy } from './tidy';

it('membersihkan Markdown tanpa merusak hitungan', () => {
  expect(tidy('## Judul\n**Penting**: *coba* dulu\n- satu\n* dua')).toBe('Judul\nPenting: coba dulu\n• satu\n• dua');
  expect(tidy('2*3*4 = 24, 5 * 6, file_name_ini')).toBe('2*3*4 = 24, 5 * 6, file_name_ini');
});
