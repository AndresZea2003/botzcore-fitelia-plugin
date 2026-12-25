import { expect, test } from 'bun:test';
import { among, compose, given, heardFrom, offered, passed, plainly, transcribed, wantsScreen } from '../src/fit/pact.ts';
import { blank, type Data } from '../src/fit/types.ts';

const year = new Date().getFullYear();
const data = (more: Partial<Data> = {}): Data => ({
	...blank(),
	me: { name: 'Prueba', aim: 'moverme', level: 'empiezo', place: 'casa', days: [0, 2], sex: '', gentle: false, cares: '', since: 0, born: year - 30, tall: 165 },
	routines: [{ id: 'rutina-uno', name: 'Uno', days: [0, 2], steps: [{ id: 's', move: 'sentadilla', sets: 2, reps: 10, rest: 60 }] }],
	meals: [{ id: 'comida-uno', at: Date.now(), kind: 'almuerzo', text: 'Arroz con pollo', parts: ['harina'] }],
	...more
});
const from = { id: 'm1', bot: 'b1', at: Date.now() };
const say = (block: unknown) => `Te propongo esto.\n\n\`\`\`fitelia\n${JSON.stringify(block)}\n\`\`\``;

test('lo añadido no se ve, y vuelve de qué iba', () => {
	const sent = compose('Hazla más corta', data(), 'entreno', { routine: 'rutina-uno' });
	expect(heardFrom(sent)).toEqual({ text: 'Hazla más corta', mark: { routine: 'rutina-uno' } });
	expect(sent).toContain('Habla de esta rutina: rutina-u');
	expect(sent.length).toBeLessThan(9500);
});
test('el peso y las calorías ocultos no se le cuentan a nadie', () => {
	const hidden = data({ weights: [{ id: '2026-01-01', kg: 71.5 }] });
	const sent = compose('hola', hidden, 'comida');
	expect(sent).not.toContain('71.5');
	expect(sent).not.toContain('"calorias"');
	expect(sent).toContain('No quiere hablar de su peso');
	const shown = compose('hola', { ...hidden, shows: { food: true, weight: true } }, 'comida');
	expect(shown).toContain('71.5 kg');
	expect(shown).toContain('"calorias"');
	const young = compose('hola', { ...hidden, me: { ...hidden.me!, born: year - 15 }, shows: { food: true, weight: true } }, 'comida');
	expect(young).not.toContain('71.5');
	expect(young).not.toContain('"calorias"');
});
test('si es para un profesional, al bot no se le pide ningún cambio', () => {
	const sent = compose('Me duele mucho la rodilla, me lesioné', data(), 'entreno');
	expect(sent).toContain('Fitelia ya se lo dijo');
	expect(sent).not.toContain('"hace":"rutina"');
});
test('lo que dice se lee sin el bloque, también a medio escribir', () => {
	expect(plainly(say([]))).toBe('Te propongo esto.');
	expect(plainly('Listo.\n\n``', true)).toBe('Listo.');
	expect(plainly('Listo.\n\n```fite', true)).toBe('Listo.');
	expect(plainly('Listo.\n```fitelia\n[{"hace":', true)).toBe('Listo.');
});
test('pedir el navegador se entiende, y esa línea no se lee', () => {
	const asks = 'Para eso necesito mi navegador.\n\n<!--botz:desktop-->';
	expect(wantsScreen(asks)).toBe(true);
	expect(wantsScreen(`${asks}\r\n`)).toBe(true);
	expect(plainly(asks)).toBe('Para eso necesito mi navegador.');
	// Solo si es lo último, y en su propia línea.
	expect(wantsScreen(`${asks}\nY otra cosa.`)).toBe(false);
	expect(wantsScreen('Se escribe así: <!--botz:desktop-->')).toBe(false);
	expect(plainly('Elige:\n<!--botz:single:1-->\n- Correr\n- Nadar')).toBe('Elige:\n\n- Correr\n- Nadar');
});
test('mientras lo escribe, esa línea tampoco asoma', () => {
	const whole = 'Lo necesito.\n\n<!--botz:desktop-->';
	for (let at = 12; at <= whole.length; at++) expect(plainly(whole.slice(0, at), true)).toBe('Lo necesito.');
	expect(plainly('Haz 3 < 5 series', true)).toBe('Haz 3 < 5 series');
});
test('al dárselo se le dice que siga, y a la persona solo se le ve lo suyo', () => {
	const sent = compose(given, data(), 'entreno', { routine: 'rutina-uno', lent: true });
	expect(sent).toContain('Continúa la tarea pendiente');
	expect(heardFrom(sent)).toEqual({ text: given, mark: { routine: 'rutina-uno', lent: true } });
	expect(compose('hola', data(), 'entreno')).not.toContain('escritorio privado');
});
test('una rutina se acepta dentro de lo prudente', () => {
	const [one] = offered(say([{ hace: 'rutina', nombre: 'Fuerte', dias: ['Lunes', 'miercoles', 'nunca'], ejercicios: [{ ejercicio: 'Remo con mancuerna', series: 50, repeticiones: 900, kg: 9999, descanso: -4 }, { ejercicio: 'Plancha', repeticiones: 10 }, { ejercicio: 'Baile' , segundos: 60 }, {}, 'no'] }]), from, data());
	expect(one).toMatchObject({ id: 'm1-0', does: 'rutina', routine: { name: 'Fuerte', days: [0, 2] } });
	if (one.does !== 'rutina') throw new Error();
	expect(one.over).toBeUndefined();
	expect(one.routine.steps.map(({ id: _, ...rest }) => rest)).toEqual([
		{ move: 'remo', sets: 6, reps: 30, kg: 300, rest: 60 },
		{ move: 'plancha', sets: 3, secs: 30, rest: 60 },
		{ move: 'Baile', sets: 3, secs: 60, rest: 60 }
	]);
});
test('siempre queda un día libre', () => {
	const [one] = offered(say({ hace: 'rutina', nombre: 'Todo', dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], ejercicios: [{ ejercicio: 'caminar', segundos: 600 }] }), from, data());
	expect(one.does === 'rutina' && new Set([...one.routine.days, 0, 2]).size).toBe(6);
});
test('cambiar una rutina o completar una comida va por su id, o por aquello de lo que se hablaba', () => {
	const step = [{ ejercicio: 'puente', series: 2, repeticiones: 12 }];
	expect(offered(say({ hace: 'rutina', cambia: 'rutina-uno', ejercicios: step }), from, data())[0]).toMatchObject({ over: 'rutina-uno', routine: { id: 'rutina-uno', name: 'Uno', days: [0, 2] } });
	expect(offered(say({ hace: 'rutina', ejercicios: step }), from, data(), { routine: 'rutina-uno' })[0]).toMatchObject({ over: 'rutina-uno' });
	const shown = data({ shows: { food: true, weight: false } });
	expect(offered(say({ hace: 'comida', completa: 'comida-u', calorias: '452 kcal', proteina: 31, partes: ['Proteína', 'harina', 'x'] }), from, shown)[0]).toMatchObject({ over: 'comida-uno', meal: { text: 'Arroz con pollo', kind: 'almuerzo', parts: ['proteina', 'harina'], kcal: 450, protein: 31 } });
	const [hidden] = offered(say({ hace: 'comida', completa: 'comida-u', calorias: 452 }), from, data());
	expect(hidden.does === 'comida' && hidden.meal.kcal).toBeUndefined();
});
test('lo que no es prudente no llega a la persona', () => {
	const shown = data({ shows: { food: true, weight: true } });
	const bad = [{ hace: 'habito', nombre: 'Ayuno de 20 horas' }, { hace: 'meta', texto: 'Pesar 42 kg' }, { hace: 'meta', texto: 'Bajar 10 kilos' }, { hace: 'comida', texto: 'Nada: saltarte la cena' }, { hace: 'otra' }];
	expect(offered(say(bad), from, shown)).toEqual([]);
	expect(offered(say({ hace: 'meta', texto: 'Llegar a un peso de 60 kg' }), from, shown)).toHaveLength(1);
	expect(offered(say({ hace: 'meta', texto: 'Llegar a un peso de 60 kg' }), from, data())).toEqual([]);
	expect(offered(say({ hace: 'meta', texto: 'Levantar 40 kg en peso muerto' }), from, data())).toHaveLength(1);
	expect(offered('```fitelia\n{roto\n```', from, shown)).toEqual([]);
});
test('un hábito y una meta, con sus topes y sus fechas', () => {
	expect(offered(say([{ hace: 'habito', nombre: 'Estirar', cuanto: 5000, dias: ['lunes'] }, { hace: 'meta', texto: 'Caminar 5 km', hasta: '2020-01-01' }]), from, data())).toMatchObject([{ habit: { name: 'Estirar', goal: 100, unit: 'vez', days: [0] } }, { goal: { text: 'Caminar 5 km' } }]);
});
test('en una llamada se le pide hablar, y en un grupo se le cuenta quién está', () => {
	const sent = compose('¿Qué sigue?', data(), 'entreno', { spoken: true }, ['Ahora mismo está entrenando «Uno».', ...among('Mi semana', [{ name: 'Canela', does: 'Comida' }], [{ who: 'Canela', text: 'Come algo.' }], false)]);
	expect(sent).toContain('Esto es una llamada');
	expect(sent).toContain('Ahora mismo está entrenando');
	expect(sent).toContain('Canela (Comida)');
	expect(sent).toContain('contesta solo: PASO');
	expect(heardFrom(sent)).toEqual({ text: '¿Qué sigue?', mark: { spoken: true } });
	expect(among('G', [], [], true).join()).not.toContain('PASO');
});
test('un grupo hablador no se pasa de largo', () => {
	const said = Array.from({ length: 40 }, () => ({ who: 'Canela', text: 'palabra '.repeat(300) }));
	const others = Array.from({ length: 8 }, () => ({ name: 'n'.repeat(40), does: 'd'.repeat(200) }));
	expect(compose('hola', data(), 'entreno', { spoken: true, turn: 't' }, among('G', others, said, false)).length).toBeLessThan(9500);
});
test('pasar es solo pasar', () => {
	for (const one of ['PASO', 'Paso.', '**PASO**', ' «paso» ']) expect(passed(one)).toBe(true);
	for (const one of ['Paso a paso', 'Da un paso', '']) expect(passed(one)).toBe(false);
});
test('de una nota de voz se lee lo que dice, y ya escrita no se vuelve a pedir', () => {
	const sent = compose('Nota de voz.', data(), 'entreno', { voice: true });
	expect(sent).toContain('"oido"');
	expect(heardFrom(sent).mark).toEqual({ voice: true });
	const again = compose('Nota de voz.', data(), 'entreno', { voice: true, words: '¿Qué me toca hoy?' });
	expect(again).toContain('Dice: «¿Qué me toca hoy?»');
	expect(again).not.toContain('"oido"');
	const answer = say([{ oido: 'Quiero  dormir mejor' }, { hace: 'habito', nombre: 'Dormir a las 11' }]);
	expect(transcribed(answer)).toBe('Quiero dormir mejor');
	expect(offered(answer, from, data())).toHaveLength(1);
	expect(plainly(answer)).toBe('Te propongo esto.');
	expect(transcribed('Hoy toca pierna.')).toBeUndefined();
	expect(plainly('Hoy toca pierna.\n\n```fitel', true)).toBe('Hoy toca pierna.');
	expect(wantsScreen('Lo necesito.\n<!--botz:desktop-->\n```fitelia\n[{"oido":"abre eso"}]\n```')).toBe(true);
});
test('si lo que ya se oyó es para un profesional, a los demás tampoco se les pide ningún cambio', () => {
	expect(compose('Nota de voz.', data(), 'entreno', { voice: true, words: 'Me duele mucho la rodilla' })).not.toContain('"hace":"rutina"');
});
