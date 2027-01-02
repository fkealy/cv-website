import { expect, test } from 'bun:test';
import { JAR, jarNow } from '../src/scripts/hive/honey';
import { type Going, nearest } from '../src/scripts/hive/soon';

const going = (more: Partial<Going> = {}): Going => ({ nights: 5, jar: jarNow(0, 10, 16), bees: 10, honey: 'Clover honey', cell: false, order: [], flowers: [], ...more });
const clover = (left: number, of = 28) => ({ key: 'clover', name: 'White clover', left, of, page: 'Pollen and honey' });

test('every night ends on 1 thing: tomorrow\'s first, then whatever\'s furthest along', () => {
  expect(nearest(going({ nights: 1, cell: true, order: ['Straw skep'] })).key).toBe('harvest');
  expect(nearest(going({ cell: true, order: ['Straw skep'] })).key).toBe('queen');
  expect(nearest(going({ order: ['Straw skep'], flowers: [clover(1)] }))).toMatchObject({ key: 'order', say: 'Your Straw skep comes tomorrow.' });
  const jar = jarNow(160 + 167, 10, 16);
  expect(nearest(going({ jar }))).toEqual({ key: 'jar', big: '60g to go', say: 'That fills a jar of clover honey.' });
  expect(nearest(going({ jar, flowers: [clover(2), clover(20)] }))).toMatchObject({ key: 'flower', of: 'clover', big: '2 more' });
  expect(nearest(going({ fulls: 2 })).big).toBe('1 more full load');
});

test('nothing near yet is only how long to the harvest, and it never counts honey the winter needs', () => {
  expect(nearest(going({ fulls: 1 }))).toMatchObject({ key: 'harvest', big: 'Harvest in 5 nights', say: 'Winter in 5 days: <b>0 of 10</b> bees fed.' });
  const some = jarNow(160 + 40, 10, 16);
  expect(nearest(going({ jar: some, flowers: [clover(27)] }))).toMatchObject({ key: 'harvest', say: 'All fed, and <b>40g</b> towards a 227g jar.' });
  expect(nearest(going({ flowers: [clover(27)] }))).toMatchObject({ key: 'flower', big: '27 more' }); // better than an empty jar
  expect(nearest(going({ jar: jarNow(159, 10, 16) })).key).toBe('harvest');
  expect(nearest(going({ jar: jarNow(160 + JAR * 2 + 200, 10, 16) })).say).toBe('That fills another jar of clover honey.');
});
