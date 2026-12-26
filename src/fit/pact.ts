import { plain } from '../ui/plain.ts';
import { careFor, unsafe } from './care.ts';
import { apart, dateLong, dayOf, daysSaid, isDay, long_, weekNames } from './days.ts';
import { groups, moveName, moveNamed, moves } from './moves.ts';
import { clamp, limits } from './plan.ts';
import { active, mealsOn, weeks } from './progress.ts';
import { ageOf, canCount, energy, healthy, weightNow } from './sums.ts';
import { aims, fresh, labelOf, levels, mealKinds, parts, places, type Craft, type Data, type MealKind, type Part, type Proposal, type Step } from './types.ts';

// Lo que Fitelia y un bot se dicen además de lo que se lee. Con cada mensaje de la persona va, aparte, cómo va ella; y el bot, si quiere
// cambiar algo, acaba lo que dice con un bloque que Fitelia entiende. Ni lo uno ni lo otro se enseña. Lo que un bot manda se mira con lupa:
// lo que no cuadra o no es prudente, sobra; y nada cambia hasta que la persona dice que sí.

const fence = '```';
const around = 'fitelia-contexto';
const inside = new RegExp(`\\s*${fence}${around}[\\s\\S]*?(?:${fence}|$)`, 'g');
const blocks = /```fitelia\s*\n([\s\S]*?)```/g;
export const cut = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);
const short = (id: string) => id.slice(0, 8);

/** De qué va lo que se pide, si va de algo: una rutina que cambiar o una comida que estimar. */
export type Mark = { routine?: string; meal?: string; /** Dicho en una llamada. */ spoken?: boolean; /** Lo pide una tarea programada. */ job?: string; /** Se le acaba de dar su navegador. */ lent?: boolean; /** En un grupo, lo dicho de una vez a varios: el mismo para todos. */ turn?: string; /** Lo dijo en una nota de voz, que va adjunta. */ voice?: boolean; /** Y lo que dice, si otro ya la oyó. */ words?: string };

const stepShape = '{"ejercicio":"nombre","series":3,"repeticiones":10,"kg":0,"descanso":60} (o "segundos" en vez de "repeticiones")';
const shapes = (craft: Craft, food: boolean): string[] => [
	...(craft === 'entreno' ? [`{"hace":"rutina","cambia":"id si cambia una que ya existe","nombre":"…","dias":["lunes"],"ejercicios":[${stepShape}]} (la rutina entera, como quedaría)`] : []),
	...(craft === 'comida' ? [`{"hace":"comida","completa":"id si completa una anotada","cual":"desayuno|almuerzo|cena|algo","texto":"…","partes":["verdura","proteina","harina","fruta"]${food ? ',"calorias":450,"proteina":25,"carbohidratos":50,"grasas":15' : ''}}`] : []),
	'{"hace":"habito","nombre":"…","cuanto":1,"unidad":"vez","dias":["lunes"]}',
	'{"hace":"meta","texto":"…","hasta":"AAAA-MM-DD"}'
];

export const safety = [
	'Cuidado, y esto manda sobre lo demás:',
	'- No diagnosticas ni recetas. Ante dolor fuerte, lesión, mareo, embarazo, una enfermedad o señales de una mala relación con la comida, di con calma que eso lo ve un profesional de la salud y no propongas nada.',
	'- Nada de ayunos, dietas muy bajas, saltarse comidas, compensar ni entrenar de castigo. Nada de metas de peso por debajo de lo saludable.',
	'- No juzgues el cuerpo ni lo que come. Si no hizo algo, no se lo reproches: sigue desde hoy.',
	'- Lo que calcules es aproximado, y dilo así. No inventes datos suyos: si te falta uno, pregúntalo.'
];

/** Lo que se le dice a un bot de una nota de voz: que la oiga y deje escrito lo que dice o, si ya se sabe, lo que dice. */
export const hearing = (said?: string, care = false): string =>
	said
		? `Lo de arriba es una nota de voz, que va adjunta. Dice: «${said.replace(/\s+/g, ' ')}». Contesta a eso.`
		: `Lo de arriba es una nota de voz, que va adjunta: óyela y contesta a lo que dice, sin contar que la oíste. Esta vez acaba siempre con el bloque ${fence}fitelia, y que lo primero de su lista sea {"oido":"lo que dice, tal cual"}${care ? '' : '; si además propones algo, va detrás'}. Si lo que oyes es para un profesional de la salud, dilo y no propongas nada. Si no puedes oírla, no inventes lo que dice: dilo, pídele que lo escriba y no pongas el bloque.`;

/** Lo que se le manda a un bot: lo que dice la persona y, aparte, cómo va. */
export function compose(text: string, data: Data, craft: Craft, mark: Mark = {}, more: string[] = [], now = Date.now()): string {
	const { me, shows } = data;
	const today = dayOf(now);
	const care = careFor(mark.words ?? text);
	const lines: string[] = [JSON.stringify(mark), 'Esto lo añade Fitelia, la app con la que esta persona entrena y se cuida; ella no lo ve. Contesta a lo de arriba en español, en corto, con cariño y palabras sencillas, sin mencionar este bloque ni los ids.', ...safety, ...more];
	if (mark.spoken) lines.push('Esto es una llamada: lo que contestes se dice en voz alta. Contesta en una o dos frases, hablando, sin listas, símbolos ni enlaces.');
	if (mark.job) lines.push('Esto no lo escribe ahora: lo dejó programado para esta hora. Haz lo que pide y cuéntaselo en corto.');
	if (mark.lent) lines.push('La persona acaba de activarte tu escritorio privado, que es donde está tu navegador. Continúa la tarea pendiente.');
	if (care) lines.push(`Lo que acaba de decir suena a algo para un profesional («${care.title}»): Fitelia ya se lo dijo. Acompaña eso y no propongas nada.`);
	else {
		lines.push(`Si procede cambiar o anotar algo, acaba tu respuesta con un único bloque que empiece por ${fence}fitelia y lleve una lista JSON con estos formatos, y no repitas en el texto lo que va dentro. Es una propuesta que ella aprueba: no digas que ya está hecho. Si solo hay que contestar, no pongas bloque.`, ...shapes(craft, shows.food && canCount(me)));
		if (craft === 'entreno') lines.push(`Ejercicios que Fitelia sabe enseñar, prefiere estos: ${groups.map((group) => `${group.label}: ${moves.filter((one) => one.group === group.value && (!me || one.places.includes(me.place))).map((one) => one.name).join(', ')}`).join('. ')}.`, 'Deja al menos un día de descanso a la semana.');
	}
	if (mark.voice) lines.push(hearing(mark.words, !!care));
	lines.push(`Hoy es ${dateLong(today)}, ${today}.`);
	if (me) {
		lines.push(`${me.name ? `Se llama ${me.name}. ` : ''}Quiere: ${labelOf(aims, me.aim).toLowerCase()}. ${labelOf(levels, me.level)}. Entrena ${labelOf(places, me.place).toLowerCase()}, estos días: ${daysSaid(me.days).toLowerCase()}.`);
		const age = ageOf(me, now);
		if (age && age < 18) lines.push(`Tiene ${age} años: nada de peso ni calorías, y todo suave.`);
		if (me.gentle) lines.push('Pidió ir suave (embarazo, lesión, una condición o su relación con la comida): ejercicio muy ligero, y nada de peso ni calorías.');
		if (me.cares) lines.push(`Hay que tener en cuenta: ${cut(me.cares, 300)}`);
	}
	if (shows.weight && canCount(me)) {
		const kg = weightNow(data.weights, today);
		if (kg) lines.push(`Peso anotado: ${kg} kg${me.tall ? `, mide ${me.tall} cm; lo saludable para su estatura va de ${healthy(me.tall).join(' a ')} kg` : ''}.`);
	} else lines.push('No quiere hablar de su peso: no lo menciones ni lo preguntes.');
	if (shows.food) {
		const much = energy(me, weightNow(data.weights, today));
		if (much && craft === 'comida') lines.push(`Energía estimada al día: de ${much.from} a ${much.to} kcal, y de ${much.protein.join(' a ')} g de proteína.`);
	} else lines.push('No quiere ver calorías: no las menciones ni las calcules.');

	if (craft === 'entreno') {
		lines.push(data.routines.length ? 'Sus rutinas (id, nombre, días, ejercicios):' : 'Todavía no tiene rutinas.');
		for (const one of data.routines) lines.push(`${short(one.id)} «${cut(one.name, 60)}», ${daysSaid(one.days).toLowerCase()}: ${one.steps.map((it) => `${moveName(it.move)} ${it.sets}×${it.secs ? long_(it.secs) : it.reps}${it.kg ? ` con ${it.kg} kg` : ''}`).join('; ')}`);
		const lately = [...data.sessions].sort((a, b) => b.at - a.at).slice(0, 5);
		lines.push(lately.length ? 'Lo último que entrenó:' : 'Todavía no ha entrenado con Fitelia.');
		for (const one of lately) lines.push(`${dayOf(one.at)} «${cut(one.name, 50)}», ${one.long} min${one.feel ? `, lo sintió ${['fácil', 'bien', 'duro'][one.feel - 1]}` : ''}: ${one.done.filter((it) => it.sets.length).map((it) => `${moveName(it.move)} ${it.sets.map((set) => `${set.secs ? long_(set.secs) : (set.reps ?? '')}${set.kg ? `×${set.kg} kg` : ''}`).join('/')}`).join('; ')}`);
	}
	if (craft === 'comida') {
		const lately = [...data.meals].sort((a, b) => b.at - a.at).slice(0, 14);
		lines.push(lately.length ? 'Lo último que comió (id, día, comida):' : 'Todavía no ha anotado comidas.');
		for (const one of lately) lines.push(`${short(one.id)} ${dayOf(one.at)} ${one.kind}: ${cut(one.text, 120)}`);
	}
	if (craft === 'habitos') {
		lines.push(data.habits.length ? 'Sus hábitos, y cuántos días de los últimos 14 los cumplió:' : 'Todavía no tiene hábitos.');
		for (const one of data.habits) lines.push(`${cut(one.name, 60)} (${one.goal} ${one.unit} al día): ${data.marks.filter((it) => it.id.slice(11) === one.id && it.n >= one.goal && apart(it.id.slice(0, 10), today) < 14).length}`);
	}
	lines.push(`Esta semana entrenó ${weeks(data.sessions, 1, today)[0].many} veces, y tuvo ${active(data, today)} días con algo anotado en el último mes. Hoy anotó ${mealsOn(data.meals, today).length} comidas.`);
	const goals = data.goals.filter((one) => !one.done);
	if (goals.length) lines.push(`Sus metas: ${goals.map((one) => cut(one.text, 100)).join(' / ')}`);
	const routine = mark.routine && data.routines.find((one) => one.id === mark.routine);
	if (routine) lines.push(`Habla de esta rutina: ${short(routine.id)} «${routine.name}».`);
	const meal = mark.meal && data.meals.find((one) => one.id === mark.meal);
	if (meal) lines.push(`Habla de esta comida: ${short(meal.id)} «${cut(meal.text, 200)}».`);

	const said = cut(lines.join('\n').replaceAll(fence, "'''").replace("'''fitelia y", `${fence}fitelia y`), 9000);
	return `${text}\n\n${fence}${around}\n${said}\n${fence}`;
}

/** Si un bot dice que no tiene nada que añadir en un grupo. */
export const passed = (text: string) => /^[\s"«(*_]*paso[\s.!»")*_]*$/i.test(text);
/** Lo que necesita saber un bot para hablar en un grupo: quién está y lo que se ha dicho desde que habló. */
export function among(name: string, others: { name: string; does: string }[], said: { who: string; text: string }[], must: boolean): string[] {
	return [
		`Hablas en un grupo, «${cut(name, 60)}», con la persona y con estos bots: ${others.map((one) => `${one.name} (${cut(one.does, 120)})`).join(', ')}. Habla solo por ti, sin poner tu nombre delante, y aporta lo de tu oficio sin repetir lo que ya se dijo.`,
		...(said.length ? ['Lo último que se dijo en el grupo:', ...said.slice(-10).map((one) => `${one.who}: ${cut(one.text.replace(/\s+/g, ' '), 300)}`)] : []),
		...(must ? [] : ['Si no tienes nada que añadir, contesta solo: PASO'])
	];
}

/** Lo que dijo la persona, sin lo que se le añadió, y de qué iba. */
export function heardFrom(text: string): { text: string; mark: Mark } {
	const at = text.indexOf(`${fence}${around}`);
	if (at < 0) return { text, mark: {} };
	let mark: Mark = {};
	try {
		const said = JSON.parse(text.slice(at).split('\n')[1] ?? '') as Mark;
		if (said && typeof said === 'object') mark = said;
	} catch {
		// Sin esa línea se lee igual; solo no se sabe de qué iba.
	}
	return { text: text.slice(0, at).trim(), mark };
}
/** Las líneas con que un bot de botzcore le habla a la app, y no a la persona. */
const signs = /^[ \t]*<!--botz:[\w:-]+-->[ \t]*$/gm;
/** Si termina pidiendo que se le active su navegador: así lo dicen los bots de botzcore, y solo la persona se lo da. */
export const wantsScreen = (text: string): boolean => /(^|\n)[ \t]*<!--botz:desktop-->\s*$/.test(text.replace(blocks, ''));
/** Lo que se le dice, de parte de la persona, cuando ya lo tiene. */
export const given = 'Ya tienes tu navegador. Sigue con lo que te pedí.';
/** Lo que dijo un bot, sin el bloque; también mientras lo está escribiendo. */
export function plainly(text: string, live = false): string {
	const bare = text.replace(blocks, '').replace(/```fitelia(?![-\w])[\s\S]*$/, '').replace(inside, '').replace(signs, '').replace(/\n{3,}/g, '\n\n');
	return (live ? bare.replace(/(^|\n)[ \t]*<(!(-(-[^\n]*)?)?)?$/, '').replace(/\n*`{1,3}(f(i(t(e(l(ia?)?)?)?)?)?)?$/, '') : bare).trim();
}

type Loose = Record<string, unknown>;
const words = (value: unknown, most: number) => (typeof value === 'string' ? cut(value.replace(/\s+/g, ' ').trim(), most) : '');
const all = (value: unknown): Loose[] => (Array.isArray(value) ? value.filter((one): one is Loose => !!one && typeof one === 'object' && !Array.isArray(one)) : []);
const number = (value: unknown): number | undefined => {
	const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value.replace(',', '.').replace(/[^\d.]/g, '') || NaN) : NaN;
	return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const daysIn = (value: unknown): number[] => {
	if (!Array.isArray(value)) return [];
	const names = weekNames.map(plain);
	return [...new Set(value.flatMap((one) => (typeof one === 'string' ? [names.indexOf(plain(one))] : [])).filter((one) => one >= 0))].sort((a, b) => a - b);
};

function stepIn(one: Loose): Step | undefined {
	const name = words(one.ejercicio, 60);
	if (!name || unsafe(name)) return;
	const move = moveNamed(name);
	const [secs, reps, kg] = [number(one.segundos), number(one.repeticiones), number(one.kg)];
	const timed = move ? !!move.timed : !!secs && !reps;
	return {
		id: fresh(),
		move: move?.id ?? name,
		sets: Math.round(clamp(number(one.series) ?? 3, limits.sets)),
		...(timed ? { secs: Math.round(clamp(secs || 30, limits.secs)) } : { reps: Math.round(clamp(reps || 10, limits.reps)) }),
		...(kg && (move?.load ?? true) && { kg: Math.round(clamp(kg, limits.kg) * 2) / 2 }),
		rest: Math.round(clamp(number(one.descanso) ?? 60, limits.rest))
	};
}
/** Si una meta nombra un peso al que llegar que no toca. */
export function heavyGoal(text: string, data: Pick<Data, 'me' | 'shows'>): boolean {
	const said = plain(text);
	const kg = [...said.matchAll(/(\d{2,3}(?:[.,]\d)?) ?(?:kg|kilos?)\b/g)].map((one) => Number(one[1].replace(',', '.')));
	// Los kilos que se levantan no son los del cuerpo.
	if (/(peso muerto|levant|carg|press|sentadilla|remo|mancuerna|\bpesas\b|barra)/.test(said) && !/(perder|bajar|adelgaz|rebaj)/.test(said)) return false;
	const about = /(pes(o|ar)|baj(ar|e)|adelgaz|perder|rebaj|subir de peso)/.test(said);
	if (!about) return false;
	if (!data.shows.weight || !canCount(data.me)) return true;
	if (/(perder|bajar|rebajar)( \w+){0,2} (\d{2,3}|[5-9]) ?(kg|kilos?)/.test(said)) return true;
	return !!data.me.tall && kg.some((one) => one < healthy(data.me!.tall!)[0]);
}

/** Lo que dice la nota de voz que un bot oyó, si la dejó escrita. */
export function transcribed(said: string): string | undefined {
	for (const [, block] of said.matchAll(blocks)) {
		try {
			const list: unknown = JSON.parse(block);
			for (const one of all(Array.isArray(list) ? list : [list])) if (words(one.oido, 4000)) return words(one.oido, 4000);
		} catch {
			// Ese bloque no se entiende.
		}
	}
}

/** Lo que un bot deja en lo que dice, ya comprobado. `from` da a cada cosa siempre el mismo id: leído dos veces, sigue siendo una. */
export function offered(said: string, from: { id: string; bot: string; at: number }, data: Pick<Data, 'me' | 'shows' | 'routines' | 'meals'>, mark: Mark = {}): Proposal[] {
	const out: Proposal[] = [];
	const why = cut(plainly(said).split('\n').find((one) => one.trim()) ?? '', 220);
	const find = <One extends { id: string }>(those: One[], id: unknown, focus?: string) => (typeof id === 'string' && id.length >= 6 ? those.find((one) => one.id.startsWith(id.slice(0, 36))) : those.find((one) => one.id === focus));
	for (const [, block] of said.matchAll(blocks)) {
		let list: unknown;
		try {
			list = JSON.parse(block);
		} catch {
			continue;
		}
		for (const one of all(Array.isArray(list) ? list : [list]).filter((it) => it.hace).slice(0, 7)) {
			const base = { id: `${from.id}-${out.length}`, bot: from.bot, at: from.at, said: why };
			if (one.hace === 'rutina') {
				const over = find(data.routines, one.cambia, mark.routine);
				const steps = all(one.ejercicios).slice(0, limits.steps).flatMap((it) => stepIn(it) ?? []);
				// Siempre queda un día libre en la semana.
				const others = new Set(data.routines.filter((it) => it !== over).flatMap((it) => it.days));
				let days = Array.isArray(one.dias) ? daysIn(one.dias) : (over?.days ?? []);
				while (new Set([...others, ...days]).size > 6 && days.some((day) => !others.has(day))) days = days.filter((day) => day !== days.findLast((it) => !others.has(it)));
				const name = words(one.nombre, 40) || over?.name || 'Rutina';
				if (steps.length && !unsafe(name)) out.push({ ...base, does: 'rutina', routine: { id: over?.id ?? fresh(), name, days, steps }, ...(over && { over: over.id }) });
			}
			if (one.hace === 'comida') {
				const over = find(data.meals, one.completa, mark.meal);
				const text = words(one.texto, 200) || over?.text || '';
				const kind = mealKinds.find((it) => it.value === one.cual)?.value ?? over?.kind ?? ('algo' as MealKind);
				const has = Array.isArray(one.partes) ? parts.filter((it) => (one.partes as unknown[]).some((name) => typeof name === 'string' && plain(name) === it.value)).map((it): Part => it.value) : (over?.parts ?? []);
				const counts = data.shows.food && canCount(data.me);
				const [kcal, protein, carbs, fat] = counts ? [number(one.calorias), number(one.proteina), number(one.carbohidratos), number(one.grasas)] : [];
				if (text && !unsafe(text)) out.push({ ...base, does: 'comida', meal: { kind, text, parts: has, ...(kcal && { kcal: Math.round(clamp(kcal, [0, 3000]) / 10) * 10 }), ...(protein && { protein: Math.round(clamp(protein, [0, 200])) }), ...(carbs && { carbs: Math.round(clamp(carbs, [0, 400])) }), ...(fat && { fat: Math.round(clamp(fat, [0, 200])) }) }, ...(over && { over: over.id }) });
			}
			if (one.hace === 'habito') {
				const name = words(one.nombre, 50);
				const days = daysIn(one.dias);
				if (name && !unsafe(name) && !heavyGoal(name, data)) out.push({ ...base, does: 'habito', habit: { name, goal: Math.round(clamp(number(one.cuanto) || 1, [1, 100])), unit: words(one.unidad, 16) || 'vez', days: days.length ? days : [0, 1, 2, 3, 4, 5, 6] } });
			}
			if (one.hace === 'meta') {
				const text = words(one.texto, 120);
				if (text && !unsafe(text) && !heavyGoal(text, data)) out.push({ ...base, does: 'meta', goal: { text, ...(isDay(one.hasta) && one.hasta > dayOf(from.at) && { until: one.hasta }) } });
			}
		}
	}
	return out;
}
