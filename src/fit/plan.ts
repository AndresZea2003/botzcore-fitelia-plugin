import { weekday } from './days.ts';
import { moveOf } from './moves.ts';
import { fresh, type Feel, type Me, type Routine, type Session, type Step } from './types.ts';

// Un plan para empezar el primer día, hecho con reglas sencillas y sin ningún bot: todo el cuerpo, repartido en dos rutinas que se turnan.
// Es un punto de partida, y así se dice; lo cambia la persona o se lo propone su entrenador.

/** Lo que admite un ejercicio, lo escriba quien lo escriba. */
export const limits = { sets: [1, 6], reps: [1, 30], secs: [5, 3600], kg: [0, 300], rest: [0, 300], steps: 12 } as const;
export const clamp = (n: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, n));

const step = (move: string, sets: number, much: number, rest: number): Step => {
	const one = moveOf(move)!;
	return { id: fresh(), move, sets, ...(one.timed ? { secs: much } : { reps: much }), rest };
};

export function starter(me: Pick<Me, 'aim' | 'level' | 'place' | 'days' | 'gentle'>): Routine[] {
	const days = [...me.days].sort((a, b) => a - b);
	if (me.gentle) return [{ id: fresh(), name: 'Suave', days, steps: [step('caminar', 1, 600, 0), step('gato', 1, 60, 30), step('doblarse', 1, 60, 30), step('respirar', 1, 120, 0)] }];
	const sets = me.level === 'empiezo' ? 2 : 3;
	const reps = me.level === 'empiezo' ? 10 : me.aim === 'fuerza' && me.place === 'gimnasio' && me.level === 'seguido' ? 6 : me.aim === 'musculo' ? 12 : 10;
	const rest = me.aim === 'fuerza' ? 90 : 60;
	const hold = me.level === 'empiezo' ? 20 : 40;
	const [new_, gym] = [me.level === 'empiezo', me.place === 'gimnasio'];
	const a = [step(gym ? 'goblet' : new_ ? 'sentarse' : 'sentadilla', sets, reps, rest), step(gym ? 'pecho' : new_ ? 'inclinada' : 'flexion', sets, reps, rest), step(gym ? 'remo' : me.place === 'casa' ? 'puente' : 'talones', sets, reps, rest), step('plancha', sets, hold, 45)];
	const b = [step(gym ? 'muerto' : 'zancada', sets, gym ? reps : 8, rest), step(gym ? 'hombros' : 'fondos', sets, new_ ? 8 : reps, rest), step(gym ? 'jalon' : me.place === 'parque' && !new_ ? 'dominada' : 'escalon', sets, gym ? reps : me.place === 'parque' && !new_ ? 5 : 8, rest), step(me.place === 'parque' ? 'pared' : 'perro', sets, me.place === 'parque' ? hold : 8, 45)];
	if (['moverme', 'energia', 'peso'].includes(me.aim)) {
		a.push(step('caminar', 1, 600, 0));
		b.push(step('caminar', 1, 600, 0));
	}
	return [
		{ id: fresh(), name: 'Todo el cuerpo A', days: days.filter((_, at) => at % 2 === 0), steps: a },
		{ id: fresh(), name: 'Todo el cuerpo B', days: days.filter((_, at) => at % 2 === 1), steps: b }
	].filter((one) => one.days.length || !days.length);
}

/** La rutina de un día. */
export const routineOn = (routines: Routine[], day: string): Routine | undefined => routines.find((one) => one.days.includes(weekday(day)));

/** Lo último que se hizo de un ejercicio. */
export function lastOf(sessions: Session[], move: string, before = Infinity): { session: Session; sets: Session['done'][number]['sets'] } | undefined {
	for (const session of [...sessions].sort((a, b) => b.at - a.at)) {
		if (session.at >= before) continue;
		const done = session.done.find((one) => one.move === move && one.sets.length);
		if (done) return { session, sets: done.sets };
	}
}

/**
 * Lo que tocaría la próxima vez: si salieron todas y no fue duro, un poco más. Primero más veces y, cuando ya son muchas, más peso y menos
 * veces. Si fue duro o no salió, igual: nunca se baja ni se dice nada.
 */
export function onward(one: Step, sets: { reps?: number; secs?: number; kg?: number }[], feel?: Feel): Partial<Step> | undefined {
	if (!feel || feel === 3 || sets.length < one.sets) return;
	const move = moveOf(one.move);
	if (one.secs) {
		if (!sets.every((it) => (it.secs ?? 0) >= one.secs!)) return;
		const top = one.move === 'caminar' ? 2400 : 90;
		const more = one.secs >= 300 ? 120 : 5;
		return one.secs < top ? { secs: Math.min(top, one.secs + more) } : undefined;
	}
	const reps = one.reps ?? 10;
	if (!sets.every((it) => (it.reps ?? 0) >= reps)) return;
	if (move?.load && one.kg && reps >= 12) return { kg: one.kg + (one.kg >= 20 ? 2.5 : 1), reps: 8 };
	if (reps < (move?.load ? 12 : 20)) return { reps: Math.min(move?.load ? 12 : 20, reps + (feel === 1 ? 2 : 1)) };
}
