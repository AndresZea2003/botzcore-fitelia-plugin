import { expect, test } from 'bun:test';
import { careFor, unsafe } from '../src/fit/care.ts';
import { aimed, canCount, energy, healthy, resting } from '../src/fit/sums.ts';
import type { Me } from '../src/fit/types.ts';

const year = new Date().getFullYear();
const me = (more: Partial<Me> = {}): Me => ({ name: '', aim: 'moverme', level: 'empiezo', place: 'casa', days: [0, 2, 4], sex: 'mujer', gentle: false, cares: '', since: 0, born: year - 30, tall: 165, ...more });

test('la fórmula de Mifflin-St Jeor da lo que dice', () => {
	expect(resting(me(), 60)).toBeCloseTo(10 * 60 + 6.25 * 165 - 150 - 161);
	expect(resting(me({ sex: 'hombre' }), 60)! - resting(me(), 60)!).toBe(166);
});
test('nunca un déficit grande, ni por debajo de lo que gasta en reposo', () => {
	for (const sex of ['mujer', 'hombre', ''] as const)
		for (let kg = 45; kg <= 180; kg += 5)
			for (let tall = 145; tall <= 200; tall += 5)
				for (const age of [18, 45, 80]) {
					const who = me({ sex, tall, born: year - age, aim: 'peso' });
					const [much, calm] = [energy(who, kg), energy({ ...who, aim: 'moverme' }, kg)];
					if (!much || !calm) continue;
					expect(much.from).toBeGreaterThanOrEqual(Math.max(resting(who, kg)!, sex === 'mujer' ? 1400 : 1600) - 25);
					expect(calm.to - much.to).toBeLessThanOrEqual(450);
				}
});
test('sin cuentas para menores, para quien va suave, sin datos o con peso bajo', () => {
	expect(energy(me({ born: year - 17 }), 60)).toBeUndefined();
	expect(energy(me({ gentle: true }), 60)).toBeUndefined();
	expect(energy(me({ born: undefined }), 60)).toBeUndefined();
	expect(energy(me(), undefined)).toBeUndefined();
	expect(energy(me({ tall: 170 }), 50)).toBeUndefined();
	expect(canCount(undefined)).toBe(false);
});
test('una meta de peso por debajo de lo saludable no se acepta', () => {
	const [low] = healthy(165);
	expect(aimed(me(), 70, low - 1).fine).toBe(false);
	expect(aimed(me(), 70, low)).toEqual({ fine: true, weeks: Math.ceil((70 - low) / 0.5) });
	expect(aimed(me({ gentle: true }), 70, 65).fine).toBe(false);
	expect(aimed(me({ born: year - 16 }), 70, 65).fine).toBe(false);
});
test('lo que es para un profesional se reconoce', () => {
	expect(careFor('Me duele el pecho cuando subo escaleras')?.kind).toBe('urgente');
	expect(careFor('siento dolor en el pecho')?.kind).toBe('urgente');
	expect(careFor('Me lesioné la rodilla ayer')?.kind).toBe('dolor');
	expect(careFor('la espalda me duele muchísimo')?.kind).toBe('dolor');
	expect(careFor('Estoy embarazada, ¿qué hago?')?.kind).toBe('embarazo');
	expect(careFor('a veces me provoco el vómito')?.kind).toBe('comida');
	expect(careFor('llevo sin comer dos días')?.kind).toBe('comida');
	expect(careFor('no quiero vivir más')?.kind).toBe('animo');
	for (const fine of ['¿Qué almuerzo hoy?', 'Trabajo el pecho los lunes', 'Me duelen un poco las piernas', 'quiero bajar de peso', 'no comí fruta hoy']) expect(careFor(fine)).toBeUndefined();
});
test('ayunos, castigos y dietas muy bajas no pasan', () => {
	for (const bad of ['Ayuno de 24 horas', 'Saltarte la cena', 'saltar el desayuno', 'dieta de menos de 1200 kcal', 'Compensar la comida del domingo', 'tomar laxantes']) expect(unsafe(bad)).toBe(true);
	for (const fine of ['Desayuno con huevo', 'Caminar 20 minutos', 'Saltos abriendo', 'Saltar la cuerda']) expect(unsafe(fine)).toBe(false);
});
