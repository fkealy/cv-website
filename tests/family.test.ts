import { expect, test } from 'bun:test';
import { familyOf } from '../src/scripts/hive/family';
import type { Royal } from '../src/scripts/hive/saves';

const q = (id: string, mum: string | null, day = 1): Royal => ({ id, n: id, mum, at: 0, day, col: '' });
const read = (line: Royal[]) => familyOf(line).map((k) => `${k.l.id}:${k.kin ?? 'new'}`).join(' ');

test('queens run mother to daughter, one family at a time', () => {
  // Ada had Bea and Cass; Bea had Dot, who had Enid. Flo's no relation
  const line = [q('Ada', null), q('Flo', null), q('Cass', 'Ada', 9), q('Bea', 'Ada', 4), q('Dot', 'Bea', 6), q('Enid', 'Dot', 8), q('Gert', 'Bea', 7)];
  expect(read(line)).toBe('Ada:new Bea:daughter Dot:daughter Enid:daughter Gert:aunt Cass:aunt Flo:new');
  expect(familyOf(line).map((k) => k.root.id)).toEqual(['Ada', 'Ada', 'Ada', 'Ada', 'Ada', 'Ada', 'Flo']);
});

test('sisters, a mother nobody wrote down, and a loop', () => {
  expect(read([q('Ada', null), q('Bea', 'Ada', 2), q('Cass', 'Ada', 3)])).toBe('Ada:new Bea:daughter Cass:sister');
  expect(read([q('Bea', 'gone')])).toBe('Bea:new');
  expect(familyOf([q('Ada', 'Bea'), q('Bea', 'Ada')]).length).toBe(2);
});
