import { expect, test } from 'bun:test';
import { apart, dayOf, daysSaid, isDay, monday, shift, weekday } from '../src/fit/days.ts';
import { minutes, moveNamed, moveOf, moves, shapeOf } from '../src/fit/moves.ts';
import { lastOf, onward, routineOn, starter } from '../src/fit/plan.ts';
import { kindAt, partsIn } from '../src/fit/plate.ts';
import { active, best, dayTicks, smooth, usual, weeks } from '../src/fit/progress.ts';
import { blank, type Aim, type Level, type Place, type Session, type Step } from '../src/fit/types.ts';

test('los días', () => {
	expect(weekday('2026-12-21')).toBe(0);
	expect(monday('2026-12-27')).toBe('2026-12-21');
	expect(shift('2026-12-31', 1)).toBe('2027-01-01');
	expect(apart('2026-12-30', '2027-01-02')).toBe(3);
	expect(isDay('2026-02-30')).toBe(false);
	expect(daysSaid([4, 0, 2])).toBe('Lunes, miércoles y viernes');
});
test('todo plan de arranque es posible donde se entrena, y deja un día libre', () => {
	for (const place of ['casa', 'parque', 'gimnasio'] as Place[])
		for (const level of ['empiezo', 'a-veces', 'seguido'] as Level[])
			for (const aim of ['moverme', 'fuerza', 'musculo', 'peso', 'energia'] as Aim[])
				for (const days of [[], [3], [0, 2, 4], [0, 1, 2, 3, 4, 5]])
					for (const gentle of [false, true]) {
						const all = starter({ place, level, aim, days, gentle });
						expect(all.length).toBeGreaterThan(0);
						expect(all.flatMap((one) => one.days).sort()).toEqual([...days].sort());
						for (const one of all) for (const step of one.steps) {
							expect(moveOf(step.move)?.places).toContain(place);
							expect(!!step.secs).toBe(!!moveOf(step.move)?.timed);
							if (gentle) expect(['corazon', 'movilidad']).toContain(moveOf(step.move)!.group);
						}
						for (const one of all) expect(minutes(one.steps)).toBeLessThan(60);
					}
});
test('todo ejercicio tiene muñeco, cómo se hace y un solo nombre', () => {
	const seen = new Set<string>();
	for (const one of moves) {
		expect(shapeOf(one.shape)).toBeDefined();
		expect(one.how).toHaveLength(3);
		for (const name of [one.name, ...(one.also ?? [])]) {
			expect(moveNamed(name)?.id).toBe(one.id);
			expect(seen.has(name.toLowerCase())).toBe(false);
			seen.add(name.toLowerCase());
		}
	}
	expect(moveNamed('Peso Muerto Rumano')?.id).toBe('muerto');
	expect(moveNamed('algo raro')).toBeUndefined();
});
const step = (more: Partial<Step> = {}): Step => ({ id: 's', move: 'sentadilla', sets: 2, reps: 10, rest: 60, ...more });
test('la próxima vez, un poco más solo si salió y no fue duro', () => {
	const ok = [{ reps: 10 }, { reps: 10 }];
	expect(onward(step(), ok, 2)).toEqual({ reps: 11 });
	expect(onward(step(), ok, 1)).toEqual({ reps: 12 });
	expect(onward(step(), ok, 3)).toBeUndefined();
	expect(onward(step(), ok)).toBeUndefined();
	expect(onward(step(), [{ reps: 10 }], 1)).toBeUndefined();
	expect(onward(step(), [{ reps: 10 }, { reps: 7 }], 1)).toBeUndefined();
	expect(onward(step({ move: 'remo', reps: 12, kg: 20 }), [{ reps: 12 }, { reps: 12 }], 2)).toEqual({ kg: 22.5, reps: 8 });
	expect(onward(step({ move: 'plancha', reps: undefined, secs: 88 }), [{ secs: 88 }, { secs: 88 }], 1)).toEqual({ secs: 90 });
});
const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, '0')}:00`).getTime();
const session = (day: string, more: Partial<Session> = {}): Session => ({ id: day, name: 'A', at: at(day), long: 30, done: [{ id: 's', move: 'remo', sets: [{ reps: 10, kg: 10 }] }], ...more });
test('las semanas, lo mejor de cada día y lo último', () => {
	const all = [session('2026-12-14'), session('2026-12-21'), session('2026-12-23', { done: [{ id: 's', move: 'remo', sets: [{ reps: 8, kg: 12 }, { reps: 8, kg: 14 }] }] })];
	expect(weeks(all, 3, '2026-12-25').map((one) => one.many)).toEqual([0, 1, 2]);
	expect(best(all, 'remo')).toEqual({ unit: 'kg', points: [{ day: '2026-12-14', value: 10 }, { day: '2026-12-21', value: 10 }, { day: '2026-12-23', value: 14 }] });
	expect(lastOf(all, 'remo')?.sets).toHaveLength(2);
	expect(lastOf(all, 'plancha')).toBeUndefined();
});
test('el día: entrenar solo cuenta si toca, y cada hábito en sus días', () => {
	const data = blank();
	data.habits = [{ id: 'agua', name: 'Agua', goal: 6, unit: 'vasos', days: [0] }];
	expect(dayTicks(data, '2026-12-22').map((one) => one.id)).toEqual(['desayuno', 'almuerzo', 'cena']);
	data.routines = [{ id: 'r', name: 'A', days: [0], steps: [] }];
	data.marks = [{ id: '2026-12-21.agua', n: 5 }];
	expect(dayTicks(data, '2026-12-21').map((one) => one.id)).toEqual(['entreno', 'desayuno', 'almuerzo', 'cena', 'agua']);
	expect(dayTicks(data, '2026-12-21').every((one) => !one.done)).toBe(true);
	data.marks[0].n = 6;
	data.sessions = [session('2026-12-21')];
	expect(dayTicks(data, '2026-12-21').filter((one) => one.done).map((one) => one.id)).toEqual(['entreno', 'agua']);
	expect(active(data, '2026-12-25')).toBe(1);
	expect(routineOn(data.routines, '2026-12-22')).toBeUndefined();
});
test('el peso se suaviza, y lo que se come a menudo va primero', () => {
	expect(smooth([{ id: '2026-12-01', kg: 70 }, { id: '2026-12-02', kg: 72 }, { id: '2026-12-20', kg: 69 }]).map((one) => one.value)).toEqual([70, 71, 69]);
	const meal = (id: string, text: string, day: string) => ({ id, text, at: at(day), kind: 'desayuno' as const, parts: [] });
	expect(usual([meal('1', 'Arepa', '2026-12-01'), meal('2', 'Avena', '2026-12-03'), meal('3', 'arepa', '2026-12-02')]).map((one) => one.id)).toEqual(['3', '2']);
});
test('lo que lleva un plato, por cómo se nombra', () => {
	expect(partsIn('Arroz con pollo y ensalada')).toEqual(['verdura', 'proteina', 'harina']);
	expect(partsIn('Arepa con huevo, café y papaya')).toEqual(['proteina', 'harina', 'fruta']);
	expect(partsIn('Café')).toEqual([]);
	expect(partsIn('empapar')).toEqual([]);
	expect(kindAt(at('2026-12-21', 7))).toBe('desayuno');
	expect(kindAt(at('2026-12-21', 16))).toBe('algo');
	expect(dayOf(at('2026-12-21', 23))).toBe('2026-12-21');
});
