import type { Choices } from '../shell/asked.ts';
import type { Look } from '@botzcore/ui';
import type { Attached, Pointed } from '../shell/heart.svelte.ts';
import type { Care } from './care.ts';

// Lo que Fitelia sabe de la persona. Todo lo escribe ella o lo aprueba; aquí no hay nada de ejemplo.

export type Place = 'casa' | 'parque' | 'gimnasio';
export type Aim = 'moverme' | 'fuerza' | 'musculo' | 'peso' | 'energia';
export type Level = 'empiezo' | 'a-veces' | 'seguido';
export type Sex = 'mujer' | 'hombre' | '';

export type Me = {
	name: string;
	aim: Aim;
	level: Level;
	place: Place;
	/** Qué días quiere entrenar: 0 es lunes. */
	days: number[];
	/** Año en que nació, estatura en centímetros y con qué fórmula se estima: solo si quiere ver estimaciones. */
	born?: number;
	tall?: number;
	sex: Sex;
	/** Las calorías al día que le dio un profesional o eligió, en vez de las estimadas. */
	kcal?: number;
	/** Embarazo, lesión, una condición médica o una relación difícil con la comida: todo suave, y sin calorías ni metas de peso. */
	gentle: boolean;
	/** Lo que hay que tener en cuenta, en sus palabras. */
	cares: string;
	since: number;
};
/** Lo que quiere ver. Apagado, no se enseña ni se le cuenta a ningún bot. */
export type Shows = { food: boolean; weight: boolean };

/** Un ejercicio dentro de una rutina. `move` es uno de moves.ts, o un nombre escrito a mano. */
export type Step = { id: string; move: string; sets: number; reps?: number; secs?: number; kg?: number; rest: number };
export type Routine = { id: string; name: string; days: number[]; steps: Step[] };
export type Set = { reps?: number; secs?: number; kg?: number };
export type Done = { id: string; move: string; sets: Set[] };
/** Cómo se sintió: 1 fácil, 2 bien, 3 duro. */
export type Feel = 1 | 2 | 3;
export type Session = { id: string; routine?: string; name: string; at: number; /** En minutos. */ long: number; done: Done[]; feel?: Feel };

export type MealKind = 'desayuno' | 'almuerzo' | 'cena' | 'algo';
export type Part = 'verdura' | 'fruta' | 'proteina' | 'harina';
/** Lo de un plato que se estima, y siempre se dice que es aproximado. */
export type Meal = { id: string; at: number; kind: MealKind; text: string; parts: Part[]; kcal?: number; protein?: number; /** Sin escribir, salen de los alimentos (foods.ts). */ carbs?: number; fat?: number; /** De qué alimentos sale la cuenta (foods.ts), y cuántas porciones de cada uno. */ items?: Item[] };
export type Item = { food: string; n: number };

/** `goal` es cuánto al día: 1 es de sí o no. `agua` y `sueno` son dos de ellos, con ese id. */
export type Habit = { id: string; name: string; goal: number; unit: string; days: number[] };
/** Lo que se hizo de un hábito un día: el id es «AAAA-MM-DD.hábito». */
export type Mark = { id: string; n: number };
/** El id es el día. */
export type Weigh = { id: string; kg: number };
export type Goal = { id: string; text: string; until?: string; done?: number };

export type Craft = 'entreno' | 'comida' | 'habitos';
/** Una llamada que hubo, y cuánto duró. */
export type Called = { id: string; at: number; seconds: number };
export type Member = { id: string; name: string; craft: Craft; session?: string; /** Hasta dónde se atendió y se vio lo que dijo. */ heard?: number; seen?: number; /** Con qué voz de este equipo habla. */ voice?: string; calls?: Called[] };
export type Bot = { id: string; name: string; craft: Craft; /** Su oficio, dicho. */ does: string; look: Look; /** Las que sigue en botzcore. */ rules: string[]; voice?: string; here: boolean };
/** Varios bots en un mismo chat. Cada uno tiene ahí su conversación de botzcore. */
export type Group = { id: string; name: string; bots: string[]; since: number; sessions: Record<string, string>; seen?: number; calls?: Called[] };
/** Un chat: el de un bot, con el id de él, o el de un grupo, que tiene nombre. */
export type Room = { id: string; name?: string; bots: string[]; said: Line[]; unread: number };
/** Lo que se dijo en un chat. `by` es «yo» o el id de un bot. */
export type Line = { id: string; at: number; by: string; text: string; /** Entre qué da a elegir, si pregunta algo. */ choices?: Choices; care?: Care; offers: Proposal[]; session?: string; files?: Attached[]; pointed?: Pointed[]; /** Dicho en una llamada. */ spoken?: boolean; /** Dicho en una nota de voz: `text` es lo que dice, cuando un bot la oye. */ voice?: boolean; /** Lo pidió una tarea programada. */ job?: boolean; /** Lo último que dijo ese bot fue pedir que se le active su navegador. */ screen?: boolean; /** Una llamada: los segundos que duró. */ call?: number };
/**
 * Algo que un bot hace solo a su hora. Sin `days` ni `minutes`, una vez. Con `entries` está en la agenda de botzcore, y es de ahí de donde se
 * lee cada vez (plans.ts); sin él, la lleva Fitelia y se guarda aquí.
 */
export type Job = {
	id: string;
	bot: string;
	task: string;
	/** Cuándo le toca. */
	at: number;
	days?: number[];
	/** Cada cuántos minutos. */
	minutes?: number;
	until?: number;
	/** Que botzcore avise cuando esté, también con Fitelia cerrada. */
	notify?: boolean;
	paused?: boolean;
	done?: boolean;
	/** La última que se hizo, y la que se saltó. */
	last?: number;
	missed?: number;
	/** Se está pasando a botzcore: qué pestaña y desde cuándo, para que no lo hagan dos. */
	moving?: string;
	/** Sus trabajos en botzcore, y desde cuándo: de ahí sale la hora. */
	entries?: string[];
	start?: number;
	doing?: boolean;
	/** Qué fue mal la última vez. */
	trouble?: string;
	/** Hecha, pero callada hasta que acabe el silencio de avisos. */
	held?: boolean;
	desktop?: boolean;
	/** Ya no puede hacerla como está: se le dio o se le quitó el navegador después. */
	unfit?: boolean;
	/** Se programó en otra conversación de botzcore, y ahí contesta. */
	away?: boolean;
};

export type Proposal = { id: string; bot: string; at: number; said: string; /** Lo que decidió la persona. */ state?: 'si' | 'no' } & (
	| { does: 'rutina'; routine: Routine; /** La que cambia; si no, es nueva. */ over?: string }
	| { does: 'comida'; meal: Pick<Meal, 'kind' | 'text' | 'parts' | 'kcal' | 'protein' | 'carbs' | 'fat' | 'items'>; /** La que completa; si no, es nueva. */ over?: string }
	| { does: 'habito'; habit: Omit<Habit, 'id'> }
	| { does: 'meta'; goal: Pick<Goal, 'text' | 'until'> }
);

export type Data = {
	v: 1;
	id: string;
	me?: Me;
	shows: Shows;
	routines: Routine[];
	sessions: Session[];
	meals: Meal[];
	habits: Habit[];
	marks: Mark[];
	weights: Weigh[];
	goals: Goal[];
	team: Member[];
	proposals: Proposal[];
	groups: Group[];
	/** Las que lleva Fitelia. Las de botzcore no se guardan aquí: cada persona tiene las suyas, y se leen de allí. */
	jobs: Job[];
	/** A qué bots se les programó algo o se les dejó una memoria, quién y en qué conversación: para quitarlo cuando ya no haga falta. */
	planned?: Record<string, Record<string, string>>;
};

export const blank = (): Data => ({ v: 1, id: crypto.randomUUID(), shows: { food: false, weight: false }, routines: [], sessions: [], meals: [], habits: [], marks: [], weights: [], goals: [], team: [], proposals: [], groups: [], jobs: [] });
export const fresh = () => crypto.randomUUID().slice(0, 13);

export const aims: { value: Aim; label: string }[] = [
	{ value: 'moverme', label: 'Moverme más' },
	{ value: 'energia', label: 'Tener energía' },
	{ value: 'fuerza', label: 'Ganar fuerza' },
	{ value: 'musculo', label: 'Ganar músculo' },
	{ value: 'peso', label: 'Cuidar mi peso' }
];
export const places: { value: Place; label: string }[] = [
	{ value: 'casa', label: 'En casa' },
	{ value: 'parque', label: 'En el parque' },
	{ value: 'gimnasio', label: 'En el gimnasio' }
];
export const levels: { value: Level; label: string }[] = [
	{ value: 'empiezo', label: 'Estoy empezando' },
	{ value: 'a-veces', label: 'Entreno a veces' },
	{ value: 'seguido', label: 'Entreno seguido' }
];
export const mealKinds: { value: MealKind; label: string }[] = [
	{ value: 'desayuno', label: 'Desayuno' },
	{ value: 'almuerzo', label: 'Almuerzo' },
	{ value: 'cena', label: 'Cena' },
	{ value: 'algo', label: 'Algo más' }
];
export const parts: { value: Part; label: string }[] = [
	{ value: 'verdura', label: 'Verdura' },
	{ value: 'proteina', label: 'Proteína' },
	{ value: 'harina', label: 'Harina' },
	{ value: 'fruta', label: 'Fruta' }
];
export const labelOf = <T extends string>(all: readonly { value: T; label: string }[], value: T) => all.find((one) => one.value === value)?.label ?? value;
