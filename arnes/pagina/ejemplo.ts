import { dayOf, noon, shift, weekday } from '../../src/fit/days.ts';
import { countOf, foodOf, foodsIn } from '../../src/fit/foods.ts';
import { starter } from '../../src/fit/plan.ts';
import { blank, fresh, type Data, type Me, type MealKind } from '../../src/fit/types.ts';
import { mark, pack, split } from '../../src/shell/parts.ts';

// Datos inventados para mirar las pantallas llenas. Solo en el arnés.
export async function ejemplo(entorno: string, /** Cuántos días lleva. */ long = 56) {
	const often = long > 56 ? long : 0;
	const today = dayOf();
	const now = weekday(today);
	const me: Me = { name: 'Alex', aim: 'fuerza', level: 'a-veces', place: 'gimnasio', days: [now, (now + 2) % 7, (now + 4) % 7].sort((a, b) => a - b), born: 1995, tall: 168, sex: 'mujer', gentle: false, cares: '', since: noon(shift(today, -60)) };
	const data: Data = { ...blank(), me, shows: { food: true, weight: true }, routines: starter(me) };
	data.habits = [
		{ id: 'agua', name: 'Agua', goal: 8, unit: 'vasos', days: [0, 1, 2, 3, 4, 5, 6] },
		{ id: 'sueno', name: 'Sueño', goal: 8, unit: 'horas', days: [0, 1, 2, 3, 4, 5, 6] },
		{ id: 'estirar', name: 'Estirar', goal: 1, unit: 'vez', days: [0, 1, 2, 3, 4, 5, 6] },
		{ id: 'caminar', name: 'Caminar después de comer', goal: 2, unit: 'veces', days: [0, 1, 2, 3, 4, 5, 6] }
	];
	const eats: [MealKind, string[]][] = [
		['desayuno', ['2 huevos con arepa y café con leche', 'Avena con banano', 'Pan con queso y jugo de naranja']],
		['almuerzo', ['Arroz, pollo, frijoles y ensalada', 'Sopa de lentejas con arroz', 'Pasta con carne molida']],
		['cena', ['Ensalada con atún y aguacate', 'Arepa con queso', 'Pollo con papa y brócoli']]
	];
	for (let ago = long; ago >= 0; ago--) {
		const day = shift(today, -ago);
		const routine = data.routines.find((one) => one.days.includes(weekday(day)));
		if (routine && ago && ago % 11 !== 3) data.sessions.push({ id: fresh(), routine: routine.id, name: routine.name, at: noon(day) + 6 * 3_600_000, long: 26 + (ago % 5) * 3, feel: ((ago % 3) + 1) as 1 | 2 | 3, done: routine.steps.map((one) => ({ id: one.id, move: one.move, sets: Array.from({ length: one.sets }, () => ({ ...(one.secs ? { secs: one.secs } : { reps: one.reps }), ...(one.kg !== undefined || !one.secs ? { kg: 10 + Math.floor((56 - ago) / 9) * 2.5 } : {}) })) })) });
		if (ago < (often || 20)) for (const [kind, all] of eats) {
			if ((!ago && kind === 'cena') || (ago % 6 === 4 && kind === 'cena')) continue;
			const text = all[ago % 3];
			const items = foodsIn(text);
			data.meals.push({ id: fresh(), at: noon(day) + { desayuno: -4, almuerzo: 0.5, cena: 7, algo: 4 }[kind] * 3_600_000, kind, text, items, ...countOf(items), parts: [...new Set(items.flatMap((one) => foodOf(one.food)?.parts ?? []))] });
		}
		if (ago < (often || 40)) data.marks.push({ id: `${day}.agua`, n: ago ? 5 + (ago % 4) : 3 }, { id: `${day}.estirar`, n: ago && ago % 3 ? 1 : 0 }, { id: `${day}.caminar`, n: ago ? ago % 3 : 1 });
		if (ago && ago < (often || 40)) data.marks.push({ id: `${day}.sueno`, n: 6.5 + (ago % 4) * 0.5 });
		if (ago % 4 === 0) data.weights.push({ id: day, kg: Math.round((66 - (56 - Math.min(ago, 56)) * 0.03 + ((ago * 7) % 5) * 0.12) * 10) / 10 });
	}
	data.goals = [{ id: fresh(), text: 'Hacer 10 flexiones seguidas', until: shift(today, 30) }, { id: fresh(), text: 'Caminar 5 km', done: noon(shift(today, -9)) }];
	data.team = [{ id: 'bot-rayo', name: 'Rayo', craft: 'entreno' }, { id: 'bot-canela', name: 'Canela', craft: 'comida' }];
	data.groups = [{ id: 'grupo-uno', name: 'Mi semana', bots: ['bot-rayo', 'bot-canela'], since: Date.now() - 86_400_000, sessions: {} }];
	const packed = await pack(JSON.stringify(data));
	for (const key of Object.keys(localStorage)) if (/^kept:|^arnes:|^fitelia:entrenando|^fitelia:sin-guardar/.test(key)) localStorage.removeItem(key);
	const parts = split(packed);
	parts.forEach((part, at) => localStorage.setItem(`kept:${entorno}:datos-a-${at}`, part));
	localStorage.setItem(`kept:${entorno}:datos`, JSON.stringify({ v: 1, slot: 'a', parts: parts.length, mark: mark(packed), at: Date.now(), by: 'arnes' }));
	localStorage.setItem(`arnes:${entorno}:bots`, JSON.stringify([
		{ id: 'bot-rayo', name: 'Rayo', created: 1, rules: '', look: null },
		{ id: 'bot-canela', name: 'Canela', created: 2, rules: '', look: null },
		{ id: 'bot-otro', name: 'Archivero', created: 3, rules: '', look: null }
	]));
}
