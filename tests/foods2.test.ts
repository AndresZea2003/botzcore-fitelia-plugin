import { expect, test } from 'bun:test';
import { unitFor } from '../src/fit/foods.ts';
test('la medida va en plural cuando son varias', () => {
	expect(unitFor('unidad', 2)).toBe('unidades');
	expect(unitFor('porción', 3)).toBe('porciones');
	expect(unitFor('taza', 1.5)).toBe('tazas');
	expect(unitFor('taza', 0.5)).toBe('taza');
});
