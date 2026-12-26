import { expect, test } from 'bun:test';
import { noteOf } from '../src/fit/note.ts';
import { isNote, jobsOf, matched, nextAt, noted, oftenSaid, passes, plansOf, troubleOf, type Entry, type Plan, type View } from '../src/fit/plans.ts';
import { blank, type Data, type Me } from '../src/fit/types.ts';

// Lunes 5 de enero de 2026, a las diez de la mañana.
const now = new Date(2026, 0, 5, 10).getTime();
const at = (day: number, hours: number) => new Date(2026, 0, day, hours).getTime();
let n = 0;
const entry = (plan: Partial<Plan>, more: Partial<Entry> = {}): Entry => ({ id: `e${++n}`, session: 'chat', desktop: false, phase: 'active', due: plan.at ?? at(6, 8), checked: null, status: 'Programado', message: null, version: `v${n}`, collected: false, ...more, plan: { task: 'Algo', rhythm: 'once', at: at(6, 8), zone: 'America/Bogota', minutes: 0, until: null, signal: null, contains: '', notify: false, bypass: false, grace: 180, ...plan } });
const view = (entries: Entry[], desktop = false): View => ({ desktop, entries });

test('una vez, todos los días y cada tanto son un trabajo; varios días, uno por día', () => {
	expect(plansOf({ task: ' Algo ', at: at(6, 8) }, now)).toMatchObject([{ task: 'Algo', rhythm: 'once', at: at(6, 8), until: null, notify: false }]);
	expect(plansOf({ task: 'Algo', at: at(6, 8), days: [0, 1, 2, 3, 4, 5, 6], notify: true }, now)).toMatchObject([{ rhythm: 'daily', at: at(6, 8), notify: true }]);
	expect(plansOf({ task: 'Algo', at: at(6, 8), minutes: 5 }, now)).toMatchObject([{ rhythm: 'interval', minutes: 15 }]);
	const week = plansOf({ task: 'Algo', at: at(6, 8), days: [4, 0, 1, 2, 3] }, now);
	expect(week.map((one) => [one.rhythm, one.at])).toEqual([12, 6, 7, 8, 9].map((day) => ['weekly', at(day, 8)]));
});
test('lo de varios días se ve como una sola tarea, y va y vuelve igual', () => {
	const entries = plansOf({ task: 'Algo', at: at(6, 8), days: [0, 1, 2, 3, 4] }, now).map((plan) => entry(plan));
	const jobs = jobsOf('b', view(entries), 'chat');
	expect(jobs).toHaveLength(1);
	expect(jobs[0]).toMatchObject({ task: 'Algo', days: [0, 1, 2, 3, 4], at: at(6, 8) });
	expect(jobs[0].entries).toHaveLength(5);
	expect(jobs[0].away).toBeUndefined();
	// Otra hora, otro encargo u otra conversación son otra tarea.
	const more = [entry({ rhythm: 'weekly', at: at(6, 9) }), entry({ rhythm: 'weekly', at: at(6, 8), task: 'Otro' }), entry({ rhythm: 'weekly', at: at(6, 8) }, { session: 'inicio' })];
	expect(jobsOf('b', view([...entries, ...more]), 'chat')).toHaveLength(4);
});
test('si se pausa uno de los días en botzcore, se ve aparte', () => {
	const entries = plansOf({ task: 'Algo', at: at(6, 8), days: [0, 1] }, now).map((plan) => entry(plan));
	entries[0] = { ...entries[0], phase: 'paused', due: null };
	expect(jobsOf('b', view(entries), 'chat').map((one) => [one.days, !!one.paused])).toEqual([[[0], true], [[1], false]]);
});
test('lo que vigila, sigue o le escribe a otro bot, y lo cancelado, no se enseña', () => {
	expect(jobsOf('b', view([entry({ rhythm: 'watch' }), entry({ rhythm: 'follow' }), entry({}, { recipient: 'Sol' }), entry({}, { phase: 'cancelled' })]))).toEqual([]);
});
test('cómo está: haciéndose, hecha, callada, con el permiso cambiado', () => {
	const one = (more: Partial<Entry>, desktop = false) => jobsOf('b', view([entry({ rhythm: 'daily', at: at(5, 8) }, more)], desktop), 'chat')[0];
	expect(one({ phase: 'running', due: at(9, 9) })).toMatchObject({ doing: true, at: at(5, 8) });
	expect(one({ phase: 'done', due: null, checked: 7, message: 'm' })).toMatchObject({ done: true, last: 7 });
	expect(one({ phase: 'failed', due: null, checked: 7, status: 'El proveedor no respondió a tiempo' })).toMatchObject({ done: true, trouble: 'La última vez no contestó a tiempo.' });
	expect(one({ phase: 'failed', due: null, checked: 7 }).last).toBeUndefined();
	expect(one({ collected: true, saved: true, checked: 7 })).toMatchObject({ held: true, last: 7 });
	expect(one({}, true)).toMatchObject({ unfit: true });
	expect(one({ desktop: true }, true).unfit).toBeUndefined();
	expect(['Programado', 'Reanudado', 'Entregado en el chat', 'Preparando el resultado', 'El chat cambió. Se comprobará de nuevo', 'Guardado para el resumen'].map(troubleOf).filter(Boolean)).toEqual([]);
});
test('al cambiarla se aprovechan los trabajos que hay, y lo que solo sabe botzcore se conserva', () => {
	const [mon, tue] = plansOf({ task: 'Algo', at: at(6, 8), days: [0, 1] }, now).map((plan) => entry({ ...plan, grace: 60 }));
	const kept = matched(plansOf({ task: 'Algo', at: at(6, 9), days: [1, 2] }, now), [mon, tue]);
	expect(kept.map((one) => one.over?.id)).toEqual([tue.id, mon.id]);
	expect(kept[0].plan.grace).toBe(60);
	expect(matched(plansOf({ task: 'Algo', at: at(6, 9), days: [1, 2, 3] }, now), [mon, tue]).filter((one) => !one.over)).toHaveLength(1);
});
test('al reanudar, la próxima es la que viene y no la que ya pasó', () => {
	expect(nextAt({ task: '', at: at(1, 8), days: [0, 1, 2, 3, 4, 5, 6] }, now)).toBe(at(6, 8));
	expect(nextAt({ task: '', at: at(5, 9), minutes: 120 }, now)).toBe(at(5, 11));
	expect(nextAt({ task: '', at: at(4, 9) }, now)).toBe(at(4, 9));
	expect([oftenSaid({ minutes: 60 }), oftenSaid({ minutes: 120 }), oftenSaid({ minutes: 45 }), oftenSaid({ days: [0, 4] }), oftenSaid({})]).toEqual(['Cada hora', 'Cada 2 horas', 'Cada 45 minutos', 'Lunes y viernes', '']);
});

const me: Me = { name: 'Alex', aim: 'peso', level: 'a-veces', place: 'casa', days: [0], born: 1990, tall: 170, sex: 'mujer', gentle: false, cares: 'No como lácteos', since: 0 };
const full = (more: Partial<Data> = {}): Data => ({
	...blank(), me, shows: { food: true, weight: true },
	weights: [{ id: '2026-01-04', kg: 71.5 }],
	routines: [{ id: 'r', name: 'Pierna', days: [0], steps: [{ id: 's', move: 'sentadilla', sets: 3, reps: 10, kg: 40, rest: 60 }] }],
	sessions: [{ id: 'x', name: 'Pierna', at: at(2, 9), long: 30, done: [] }, { id: 'y', name: 'Viejo', at: new Date(2025, 10, 1).getTime(), long: 30, done: [] }],
	meals: [{ id: 'm', at: at(4, 13), kind: 'almuerzo', text: 'Arroz con pollo', parts: [], kcal: 520 }],
	habits: [{ id: 'agua', name: 'Agua', goal: 6, unit: 'vasos', days: [0] }],
	marks: [{ id: '2026-01-04.agua', n: 6 }],
	...more
});
test('la memoria del bot lleva solo lo de su oficio, y nunca el peso', () => {
	const [train, eat, habit] = (['entreno', 'comida', 'habitos'] as const).map((craft) => noteOf(full(), craft, ['Dame una idea'], now));
	expect(train).toContain('Pierna');
	expect(train).not.toContain('Viejo');
	expect(train).not.toMatch(/Arroz|vasos/);
	expect(eat).toContain('Arroz con pollo');
	expect(eat).toContain('No como lácteos');
	expect(eat).not.toMatch(/Pierna|vasos|520|\d+ kcal/);
	expect(habit).toContain('Agua (6 vasos al día): 1');
	for (const one of [train, eat, habit]) {
		expect(one).not.toMatch(/71[.,]5|170/);
		expect(one).toContain('No diagnosticas');
	}
});
test('las calorías van solo si la tarea habla de ellas y se quieren ver', () => {
	const task = ['¿Cuántas calorías me faltan?'];
	expect(noteOf(full(), 'comida', task, now)).toContain('520 kcal');
	expect(noteOf(full({ shows: { food: false, weight: false } }), 'comida', task, now)).not.toMatch(/\d+ kcal/);
	expect(noteOf(full({ me: { ...me, gentle: true } }), 'comida', task, now)).not.toMatch(/\d+ kcal/);
});
test('la memoria se reconoce y cabe', () => {
	const many = full({ routines: Array.from({ length: 40 }, (_, at) => ({ id: `${at}`, name: `Rutina ${at}`, days: [], steps: Array.from({ length: 12 }, () => ({ id: 's', move: 'sentadilla', sets: 3, reps: 10, rest: 60 })) })) });
	const note = noted(noteOf(many, 'entreno', [], now), '2026-01-05');
	expect(isNote(note)).toBe(true);
	expect(note.length).toBeLessThanOrEqual(4000);
});

test('si botzcore no da su agenda a esta app, las tareas las lleva Fitelia; si solo está ocupado, se espera', () => {
	for (const why of ['missing', 'elsewhere', 'denied']) expect(passes(why)).toBe(false);
	for (const why of ['away', 'busy', 'updating']) expect(passes(why)).toBe(true);
});
