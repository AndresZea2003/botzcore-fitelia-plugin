import { dayOf, monday, shift, spanOf, weekday } from './days.ts';
import { restOf } from './foods.ts';
import type { Data, Habit, Mark, Meal, Part, Session, Weigh } from './types.ts';

// Cómo va, contado de lo anotado y nada más. No hay rachas que se rompan: lo que no se hizo no se cuenta ni se señala.

export const markId = (day: string, habit: string) => `${day}.${habit}`;
export const marked = (marks: Mark[], day: string, habit: string): number => marks.find((one) => one.id === markId(day, habit))?.n ?? 0;
export const due = (habit: Habit, day: string) => habit.days.includes(weekday(day));

export type Week = { from: string; many: number; minutes: number };
/** Las últimas semanas, de la más vieja a esta. */
export function weeks(sessions: Session[], many = 8, today = dayOf()): Week[] {
	const now = monday(today);
	const out = Array.from({ length: many }, (_, at): Week => ({ from: shift(now, -7 * (many - 1 - at)), many: 0, minutes: 0 }));
	const [first] = spanOf(out[0].from);
	for (const one of sessions) {
		if (one.at < first) continue;
		const week = out.find((it) => it.from === monday(dayOf(one.at)));
		if (week) [week.many, week.minutes] = [week.many + 1, week.minutes + one.long];
	}
	return out;
}

export type Point = { day: string; value: number };
/** Lo mejor de cada día en un ejercicio: el peso, si lo lleva; si no, las veces o los segundos. */
export function best(sessions: Session[], move: string): { unit: 'kg' | 'veces' | 's'; points: Point[] } {
	const all = [...sessions].sort((a, b) => a.at - b.at).flatMap((one) => one.done.filter((it) => it.move === move && it.sets.length).map((it) => ({ day: dayOf(one.at), sets: it.sets })));
	const unit = all.some((one) => one.sets.some((it) => it.kg)) ? 'kg' : all.some((one) => one.sets.some((it) => it.reps)) ? 'veces' : 's';
	const points = new Map<string, number>();
	for (const { day, sets } of all) {
		const top = Math.max(...sets.map((it) => (unit === 'kg' ? it.kg : unit === 'veces' ? it.reps : it.secs) ?? 0));
		if (top > 0) points.set(day, Math.max(points.get(day) ?? 0, top));
	}
	return { unit, points: [...points].map(([day, value]) => ({ day, value })) };
}
/** Los ejercicios con algo que comparar, del más hecho al menos. */
export function practised(sessions: Session[]): string[] {
	const many = new Map<string, number>();
	for (const one of sessions) for (const it of one.done) if (it.sets.length) many.set(it.move, (many.get(it.move) ?? 0) + 1);
	return [...many].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([move]) => move);
}

/** El peso, suavizado: la media de los siete días anteriores a cada uno. De un día a otro no dice nada. */
export function smooth(weights: Weigh[]): Point[] {
	const all = [...weights].sort((a, b) => (a.id < b.id ? -1 : 1));
	return all.map((one) => {
		const from = shift(one.id, -6);
		const near = all.filter((it) => it.id >= from && it.id <= one.id);
		return { day: one.id, value: Math.round((near.reduce((sum, it) => sum + it.kg, 0) / near.length) * 10) / 10 };
	});
}

export function mealsOn(meals: Meal[], day: string): Meal[] {
	const [from, to] = spanOf(day);
	return meals.filter(({ at }) => at >= from && at < to).sort((a, b) => a.at - b.at);
}
export type Eaten = { day: string; kcal: number; protein: number; carbs: number; fat: number; /** Comidas sin calorías anotadas: la suma se queda corta. */ blind: number; many: number };
/** Lo comido un día: la suma de lo que tiene calorías, y cuántas comidas no las tienen. */
export function eatenOn(meals: Meal[], day: string): Eaten {
	const all = mealsOn(meals, day);
	const sum = (of: 'kcal' | 'protein') => Math.round(all.reduce((much, one) => much + (one[of] ?? 0), 0));
	const rest = all.map(restOf);
	return { day, kcal: sum('kcal'), protein: sum('protein'), carbs: Math.round(rest.reduce((much, one) => much + one.carbs, 0)), fat: Math.round(rest.reduce((much, one) => much + one.fat, 0)), blind: all.filter((one) => one.kcal === undefined).length, many: all.length };
}
/** Lo comido los últimos días, del más viejo a hoy. */
export const eatenDays = (meals: Meal[], many = 14, today = dayOf()): Eaten[] => Array.from({ length: many }, (_, at) => eatenOn(meals, shift(today, at - many + 1)));

/** Cuántas veces salió cada parte del plato. */
export const platesOf = (meals: Meal[]): Record<Part, number> => {
	const out: Record<Part, number> = { verdura: 0, proteina: 0, harina: 0, fruta: 0 };
	for (const one of meals) for (const part of one.parts) out[part]++;
	return out;
};
/** Lo que se come a menudo, para repetirlo con un toque: lo último que se anotó de cada cosa. */
export function usual(meals: Meal[], kind?: Meal['kind'], many = 6): Meal[] {
	const seen = new Map<string, { meal: Meal; n: number }>();
	for (const one of [...meals].sort((a, b) => a.at - b.at)) {
		if (kind && one.kind !== kind) continue;
		const key = one.text.trim().toLowerCase();
		seen.set(key, { meal: one, n: (seen.get(key)?.n ?? 0) + 1 });
	}
	return [...seen.values()].sort((a, b) => b.n - a.n || b.meal.at - a.meal.at).slice(0, many).map((one) => one.meal);
}

/**
 * Lo de los últimos dos meses, que es lo que enseña casi todo. Se aparta una vez, y así con años anotados no hay que recorrerlo entero
 * por cada cifra de cada día.
 */
export function lately(data: Data, today = dayOf()): { from: string } & Pick<Data, 'routines' | 'habits' | 'sessions' | 'meals' | 'marks'> {
	const from = shift(monday(today), -63);
	const [first] = spanOf(from);
	const { routines, habits } = data;
	return { from, routines, habits, sessions: data.sessions.filter(({ at }) => at >= first), meals: data.meals.filter(({ at }) => at >= first), marks: data.marks.filter(({ id }) => id >= from) };
}

export type Tick = { id: string; done: boolean };
/** Lo que tiene un día, y cuánto está hecho: entrenar si toca, las tres comidas y los hábitos. */
export function dayTicks(data: Pick<Data, 'routines' | 'sessions' | 'meals' | 'habits' | 'marks'>, day: string): Tick[] {
	const [from, to] = spanOf(day);
	const trained = data.sessions.some(({ at }) => at >= from && at < to);
	const out: Tick[] = [];
	if (trained || data.routines.some((one) => one.days.includes(weekday(day)))) out.push({ id: 'entreno', done: trained });
	const eaten = new Set(mealsOn(data.meals, day).map((one) => one.kind));
	for (const kind of ['desayuno', 'almuerzo', 'cena'] as const) out.push({ id: kind, done: eaten.has(kind) });
	for (const habit of data.habits) if (due(habit, day)) out.push({ id: habit.id, done: marked(data.marks, day, habit.id) >= habit.goal });
	return out;
}
/** Los días con algo hecho en los últimos treinta. */
export function active(data: Pick<Data, 'sessions' | 'meals' | 'marks'>, today = dayOf()): number {
	const from = shift(today, -29);
	const days = new Set<string>();
	const [first] = spanOf(from);
	for (const { at } of [...data.sessions, ...data.meals]) if (at >= first) days.add(dayOf(at));
	for (const one of data.marks) if (one.n > 0) days.add(one.id.slice(0, 10));
	return [...days].filter((one) => one >= from && one <= today).length;
}
