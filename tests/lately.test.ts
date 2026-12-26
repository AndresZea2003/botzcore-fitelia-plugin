import { expect, test } from 'bun:test';
import { dayOf, noon, shift } from '../src/fit/days.ts';
import { active, dayTicks, eatenDays, lately, mealsOn, weeks } from '../src/fit/progress.ts';
import { blank, type Data } from '../src/fit/types.ts';

const today = '2026-12-26';
/** Dos años anotados, con algo a cada extremo del día. */
const years = (): Data => {
	const data = blank();
	data.habits = [{ id: 'agua', name: 'Agua', goal: 8, unit: 'vasos', days: [0, 1, 2, 3, 4, 5, 6] }];
	for (let ago = 730; ago >= 0; ago--) {
		const day = shift(today, -ago);
		const [y, m, d] = day.split('-').map(Number);
		if (ago % 3) data.meals.push({ id: `a${ago}`, at: new Date(y, m - 1, d).getTime(), kind: 'desayuno', text: 'Arepa', parts: ['harina'], kcal: 200 + ago });
		if (ago % 4) data.meals.push({ id: `b${ago}`, at: new Date(y, m - 1, d, 23, 59, 59, 999).getTime(), kind: 'cena', text: 'Sopa', parts: ['verdura'] });
		if (!(ago % 2)) data.sessions.push({ id: `s${ago}`, name: 'A', at: noon(day), long: 20, done: [] });
		if (ago % 5) data.marks.push({ id: `${day}.agua`, n: ago % 10 });
	}
	return data;
};

test('con lo de los últimos dos meses sale lo mismo que con todo', () => {
	const all = years();
	const near = lately(all, today);
	expect(near.meals.length).toBeLessThan(all.meals.length / 8);
	expect(weeks(near.sessions, 8, today)).toEqual(weeks(all.sessions, 8, today));
	expect(eatenDays(near.meals, 14, today)).toEqual(eatenDays(all.meals, 14, today));
	expect(active(near, today)).toBe(active(all, today));
	for (let ago = 0; ago < 35; ago++) expect(dayTicks(near, shift(today, -ago))).toEqual(dayTicks(all, shift(today, -ago)));
});
test('un día va de medianoche a medianoche', () => {
	const { meals } = years();
	for (const ago of [0, 1, 40, 400]) {
		const day = shift(today, -ago);
		expect(mealsOn(meals, day)).toEqual(meals.filter((one) => dayOf(one.at) === day));
	}
});
