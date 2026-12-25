import { expect, test } from 'bun:test';
import { dueNow, firstOf, grace, nextOf } from '../src/fit/jobs.ts';
import type { Job } from '../src/fit/types.ts';

// Lunes 5 de enero de 2026, a las diez de la mañana.
const now = new Date(2026, 0, 5, 10).getTime();
const job = (more: Partial<Job> = {}): Job => ({ id: 'j', bot: 'b', task: 'Algo', at: now, ...more });

test('la primera vez es el primer día elegido que aún no pasó', () => {
	expect(firstOf('18:00', { days: [0] }, now)).toBe(new Date(2026, 0, 5, 18).getTime());
	expect(firstOf('08:00', { days: [0] }, now)).toBe(new Date(2026, 0, 12, 8).getTime());
	expect(firstOf('08:00', { days: [2, 6] }, now)).toBe(new Date(2026, 0, 7, 8).getTime());
	expect(firstOf('08:00', { day: '2026-01-09' }, now)).toBe(new Date(2026, 0, 9, 8).getTime());
	expect(firstOf('08:00', { days: [] }, now)).toBeNaN();
	expect(firstOf('', { days: [0] }, now)).toBeNaN();
});
test('toca a su hora, y si pasó mucho se da por saltada', () => {
	expect(dueNow(job({ at: now + 1 }), now)).toBe('no');
	expect(dueNow(job(), now)).toBe('ya');
	expect(dueNow(job({ at: now - grace }), now)).toBe('ya');
	expect(dueNow(job({ at: now - grace - 1 }), now)).toBe('saltada');
	expect(dueNow(job({ paused: true }), now)).toBe('no');
	expect(dueNow(job({ done: true }), now)).toBe('no');
});
test('la siguiente es a la misma hora, aunque hayan pasado semanas', () => {
	expect(nextOf(job({ at: new Date(2025, 11, 1, 7, 30).getTime(), days: [0, 1, 2, 3, 4, 5, 6] }), now)).toBe(new Date(2026, 0, 6, 7, 30).getTime());
	expect(nextOf(job(), now)).toBeUndefined();
});
