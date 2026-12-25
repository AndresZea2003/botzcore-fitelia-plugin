import { expect, test } from 'bun:test';
import { countOf, foodOf, foods, foodsIn, foodsNamed } from '../src/fit/foods.ts';
import { eatenDays, eatenOn } from '../src/fit/progress.ts';
import { dayEnergy, energy } from '../src/fit/sums.ts';
import type { Me, Meal } from '../src/fit/types.ts';

const ids = (text: string) => foodsIn(text).map((one) => `${one.n} ${one.food}`);
test('los alimentos de lo que se escribe, con cuánto', () => {
	expect(ids('2 arepas con huevo y café con leche')).toEqual(['2 arepa', '1 huevo', '1 cafe-leche']);
	expect(ids('Arroz con pollo')).toEqual(['1 arroz-pollo']);
	expect(ids('Media taza de arroz, pechuga y ensalada')).toEqual(['0.5 arroz', '1 pechuga', '1 ensalada']);
	expect(ids('dos huevos revueltos, tinto sin azúcar')).toEqual(['2 huevo', '1 tinto']);
	expect(ids('gaseosa sin azúcar')).toEqual(['1 gaseosa-cero']);
	expect(ids('1,5 tazas de pasta')).toEqual(['1.5 pasta']);
	expect(ids('Algo que no conozco')).toEqual([]);
	expect(ids('500 huevos')).toEqual(['12 huevo']);
});
test('un nombre es de un solo alimento, y los números tienen sentido', () => {
	const seen = new Map<string, string>();
	for (const one of foods) {
		for (const name of new Set(one.also)) {
			expect(seen.get(name) ?? one.id).toBe(one.id);
			seen.set(name, one.id);
			expect(foodsIn(name)[0]?.food).toBe(one.id);
		}
		// La proteína da cuatro calorías por gramo: no puede haber más de la que cabe.
		expect(one.protein * 4).toBeLessThanOrEqual(one.kcal * 1.1 + 5);
		// Y los tres juntos dan sus calorías, salvo en lo que lleva alcohol.
		if (one.kcal > 20 && !['cerveza', 'vino'].includes(one.id)) expect(Math.abs(one.protein * 4 + one.carbs * 4 + one.fat * 9 - one.kcal)).toBeLessThanOrEqual(12);
	}
});
test('la suma, y el buscador', () => {
	expect(countOf([{ food: 'arepa', n: 2 }, { food: 'huevo', n: 1 }])).toEqual({ kcal: 480, protein: 14, carbs: 81, fat: 12 });
	expect(countOf([{ food: 'no-esta', n: 2 }])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
	expect(foodsNamed('aré')[0].id).toBe('arepa');
	expect(foodsNamed('zzz')).toEqual([]);
	expect(foodOf('pan')?.name).toBe('Pan');
});
test('lo comido en un día dice también lo que no tiene calorías', () => {
	const at = new Date(2026, 11, 21, 12).getTime();
	const meals: Meal[] = [{ id: '1', at, kind: 'almuerzo', text: 'a', parts: [], kcal: 480, protein: 28 }, { id: '2', at, kind: 'algo', text: 'b', parts: [] }];
	expect(eatenOn(meals, '2026-12-21')).toEqual({ day: '2026-12-21', kcal: 480, protein: 28, carbs: 0, fat: 0, blind: 1, many: 2 });
	expect(eatenDays(meals, 3, '2026-12-22').map((one) => one.kcal)).toEqual([0, 480, 0]);
});
test('las calorías del día: las suyas si las puso, y nunca por debajo de lo prudente', () => {
	const me: Me = { name: '', aim: 'moverme', level: 'empiezo', place: 'casa', days: [0], sex: 'mujer', gentle: false, cares: '', since: 0, born: new Date().getFullYear() - 30, tall: 165 };
	const much = energy(me, 60)!;
	expect(dayEnergy(me, 60)).toMatchObject({ kcal: (much.from + much.to) / 2, own: false });
	expect(dayEnergy({ ...me, kcal: 2100 }, undefined)).toMatchObject({ kcal: 2100, own: true });
	expect(dayEnergy({ ...me, kcal: 800 }, 60)?.kcal).toBe(1400);
	expect(dayEnergy({ ...me, gentle: true, kcal: 2000 }, 60)).toBeUndefined();
	expect(dayEnergy(me, undefined)).toBeUndefined();
});
