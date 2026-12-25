import { expect, test } from 'bun:test';
import { merge } from '../src/shell/merge.ts';
import { mark, pack, roomy, split, unpack } from '../src/shell/parts.ts';

test('se comprime, se parte y vuelve igual', async () => {
	const text = JSON.stringify(Array.from({ length: 4000 }, (_, at) => ({ id: crypto.randomUUID(), text: `Arepa con huevo ñ 🥚 ${at}` })));
	const packed = await pack(text);
	const parts = split(packed);
	expect(parts.length).toBeGreaterThan(1);
	expect(parts.every((one) => one.length <= roomy)).toBe(true);
	expect(mark(parts.join(''))).toBe(mark(packed));
	expect(mark(parts.slice(1).join(''))).not.toBe(mark(packed));
	expect(await unpack(parts.join(''))).toBe(text);
});
test('dos años de uso seguido caben de sobra', async () => {
	const pick = <T,>(all: T[]) => all[Math.floor(Math.random() * all.length)];
	const id = () => crypto.randomUUID().slice(0, 13);
	const day = (at: number) => new Date(Date.UTC(2025, 0, 1 + at)).toISOString().slice(0, 10);
	const meals = Array.from({ length: 730 * 4 }, (_, at) => ({ id: id(), at: 1.7e12 + at * 2e7, kind: 'almuerzo', text: `${pick(['Arroz', 'Papa', 'Pasta'])} con ${pick(['pollo', 'carne', 'huevo'])} y ${pick(['ensalada', 'aguacate', 'jugo'])}`, parts: ['harina', 'proteina'], kcal: 400 + (at % 40) * 10 }));
	const sessions = Array.from({ length: 420 }, (_, at) => ({ id: id(), name: 'A', at: 1.7e12 + at * 1.5e8, long: 40, feel: 2, done: Array.from({ length: 6 }, () => ({ id: id(), move: pick(['remo', 'pecho', 'sentadilla']), sets: Array.from({ length: 3 }, () => ({ reps: 10, kg: 20 })) })) }));
	const marks = Array.from({ length: 730 * 5 }, (_, at) => ({ id: `${day(Math.floor(at / 5))}.${pick(['agua', 'sueno'])}`, n: at % 8 }));
	expect(split(await pack(JSON.stringify({ meals, sessions, marks }))).length).toBeLessThanOrEqual(24);
});
test('lo de dos equipos se junta sin pisarse', () => {
	const base = { me: { name: 'A', days: [0] }, meals: [{ id: '1', text: 'x' }, { id: '2', text: 'y' }], marks: [{ id: 'd.agua', n: 1 }] };
	const mine = { ...base, meals: [...base.meals, { id: '3', text: 'mía' }], marks: [{ id: 'd.agua', n: 3 }] };
	const theirs = { ...base, me: { name: 'B', days: [0] }, meals: [{ id: '1', text: 'cambiada' }, { id: '4', text: 'suya' }] };
	const both = merge(base, mine, theirs);
	expect(both.me.name).toBe('B');
	expect(both.marks[0].n).toBe(3);
	expect(both.meals.map((one) => one.id).sort()).toEqual(['1', '3', '4']);
	expect(both.meals.find((one) => one.id === '1')?.text).toBe('cambiada');
});
