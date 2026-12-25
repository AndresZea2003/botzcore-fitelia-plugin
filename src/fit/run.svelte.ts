import { moveOf } from './moves.ts';
import { fit } from './fit.svelte.ts';
import { lastOf, onward } from './plan.ts';
import { places } from '../shell/places.svelte.ts';
import { fresh, type Feel, type Routine, type Session, type Set, type Step } from './types.ts';

// El entreno de ahora mismo. Se cuenta por la hora y no por los segundos que pasan, así que da igual que el teléfono se bloquee; y queda en
// el navegador, para seguir por donde iba si la página se cierra o se pasa a otro diario: cada uno tiene el suyo. Solo al terminar pasa a
// lo guardado.

export type Count = { kind: 'descanso' | 'tiempo'; from: number; until: number };
type Run = { id: string; routine?: string; name: string; at: number; steps: Step[]; done: Record<string, Set[]>; index: number; count?: Count };
/** Donde quedaba antes de haber varios diarios. */
const old = 'fitelia:entrenando';
const keyOf = () => `${old}:${places.key}`;
const read = (key: string): Run | undefined => {
	const had = JSON.parse(localStorage.getItem(key) ?? 'null') as Run | null;
	// Uno de hace más de doce horas ya no es el de ahora.
	if (had?.steps?.length && Date.now() - had.at < 12 * 3_600_000) return had;
	localStorage.removeItem(key);
};
/** Sin peso dicho en la rutina, se empieza con el que se movió la última vez. */
function carried(step: Step): Step {
	if (step.kg !== undefined || !moveOf(step.move)?.load) return step;
	const kg = Math.max(0, ...(lastOf(fit.data.sessions, step.move)?.sets.map((one) => one.kg ?? 0) ?? []));
	return kg ? { ...step, kg } : step;
}

/** Un pitido corto, hecho aquí mismo. */
let sound: AudioContext | undefined;
function wake() {
	try {
		sound ??= new AudioContext();
		void sound.resume();
	} catch {
		// Sin sonido se entrena igual.
	}
}
function beep(high = false) {
	navigator.vibrate?.(high ? [120, 60, 120] : 60);
	if (!sound || sound.state !== 'running') return;
	const [tone, loud] = [sound.createOscillator(), sound.createGain()];
	const now = sound.currentTime;
	tone.frequency.value = high ? 880 : 620;
	loud.gain.setValueAtTime(0.0001, now);
	loud.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
	loud.gain.exponentialRampToValueAtTime(0.0001, now + (high ? 0.45 : 0.18));
	tone.connect(loud).connect(sound.destination);
	tone.start(now);
	tone.stop(now + 0.5);
}

class Running {
	now = $state<Run>();
	/** Los segundos que quedan de lo que se cuenta. */
	left = $state(0);
	/** Lo que queda, de uno a cero. */
	part = $derived(this.now?.count ? Math.min(1, Math.max(0, this.left / ((this.now.count.until - this.now.count.from) / 1000))) : 0);
	#timer?: ReturnType<typeof setInterval>;

	/** Sigue el que estuviera en marcha en este diario. */
	resume() {
		clearInterval(this.#timer);
		this.now = undefined;
		try {
			this.now = read(keyOf());
			// El de antes no dice de qué diario es: es del que tenga su rutina.
			for (const key of [old, `${old}:sin-cuenta`]) {
				const loose = this.now || key === keyOf() ? undefined : read(key);
				if (!loose || !fit.routineOf(loose.routine)) continue;
				this.now = loose;
				localStorage.removeItem(key);
				this.#keep();
			}
		} catch {
			// No se entiende: se empieza otro.
		}
		if (this.now?.count) this.#watch();
	}
	#keep() {
		try {
			if (this.now) localStorage.setItem(keyOf(), JSON.stringify(this.now));
			else localStorage.removeItem(keyOf());
		} catch {
			// Sin sitio, dura lo que dure la página.
		}
	}
	readonly step = $derived(this.now?.steps[this.now.index]);
	setsOf = (id: string): Set[] => this.now?.done[id] ?? [];
	/** Si a un ejercicio ya se le hicieron todas. */
	full = (one: Step) => this.setsOf(one.id).length >= one.sets;
	readonly complete = $derived(!!this.now && this.now.steps.every((one) => this.full(one)));
	readonly some = $derived(!!this.now && Object.values(this.now.done).some((one) => one.length));

	start(routine: Routine) {
		wake();
		this.stop();
		this.now = { id: fresh(), routine: routine.id, name: routine.name, at: Date.now(), steps: ($state.snapshot(routine.steps) as Step[]).map(carried), done: {}, index: 0 };
		this.#keep();
	}
	go(index: number) {
		if (!this.now || index < 0 || index >= this.now.steps.length) return;
		if (this.now.count?.kind === 'tiempo') this.stop();
		this.now.index = index;
		this.#keep();
	}
	/** Cambia lo que se va a hacer en este ejercicio. */
	set(change: Partial<Step>) {
		if (this.step) Object.assign(this.step, change);
		this.#keep();
	}
	/** Una serie hecha: se descansa y, si era la última, se pasa al siguiente. */
	hit(secs?: number) {
		const [run, step] = [this.now, this.step];
		if (!run || !step) return;
		wake();
		const set: Set = { ...(step.secs ? { secs: secs ?? step.secs } : { reps: step.reps ?? 10 }), ...(step.kg && moveOf(step.move)?.load !== false && { kg: step.kg }) };
		run.done[step.id] = [...(run.done[step.id] ?? []), set];
		const over = this.full(step);
		const next = over ? run.steps.findIndex((one, at) => at > run.index && !this.full(one)) : run.index;
		const at = next >= 0 ? next : run.steps.findIndex((one) => !this.full(one));
		if (at >= 0) {
			run.index = at;
			if (step.rest) this.#count('descanso', step.rest);
			else this.stop();
		} else this.stop();
		this.#keep();
	}
	/** Quita la última serie de este ejercicio. */
	miss() {
		const [run, step] = [this.now, this.step];
		if (!run || !step || !run.done[step.id]?.length) return;
		run.done[step.id] = run.done[step.id].slice(0, -1);
		this.stop();
	}
	/** Empieza a contar un ejercicio de los que van por tiempo. */
	time() {
		wake();
		if (this.step?.secs) this.#count('tiempo', this.step.secs);
	}
	#count(kind: Count['kind'], secs: number) {
		if (!this.now) return;
		this.now.count = { kind, from: Date.now(), until: Date.now() + secs * 1000 };
		this.#watch();
		this.#keep();
	}
	more(secs: number) {
		const count = this.now?.count;
		if (!count) return;
		count.until = Math.max(Date.now(), count.until + secs * 1000);
		if (count.until - count.from < 1000) count.from = count.until - 1000;
		this.#look();
		this.#keep();
	}
	stop() {
		clearInterval(this.#timer);
		this.left = 0;
		if (this.now) this.now.count = undefined;
		this.#keep();
	}
	#watch() {
		clearInterval(this.#timer);
		this.#look();
		this.#timer = setInterval(() => this.#look(), 200);
	}
	#said = 0;
	#look() {
		if (fit.still) return clearInterval(this.#timer);
		const count = this.now?.count;
		if (!count) return clearInterval(this.#timer);
		this.left = Math.max(0, (count.until - Date.now()) / 1000);
		const whole = Math.ceil(this.left);
		if (whole <= 3 && whole > 0 && whole !== this.#said) beep();
		this.#said = whole;
		if (this.left > 0) return;
		beep(true);
		if (count.kind === 'tiempo') this.hit(Math.round((count.until - count.from) / 1000));
		else this.stop();
	}

	/** Lo que se propone para la próxima vez, según cómo se sintió. */
	onward(feel?: Feel): { step: Step; change: Partial<Step> }[] {
		if (!this.now || !fit.routineOf(this.now.routine)) return [];
		return this.now.steps.flatMap((step) => {
			const change = onward(step, this.setsOf(step.id), feel);
			return change ? [{ step, change }] : [];
		});
	}
	finish(feel?: Feel, more = false) {
		const run = this.now;
		if (!run) return;
		const session: Session = { id: run.id, routine: run.routine, name: run.name, at: run.at, long: Math.min(300, Math.max(1, Math.round((Date.now() - run.at) / 60_000))), done: run.steps.map((one) => ({ id: one.id, move: one.move, sets: $state.snapshot(this.setsOf(one.id)) as Set[] })).filter((one) => one.sets.length), ...(feel && { feel }) };
		// Lo que se cambió sobre la marcha en un ejercicio hecho entero queda en la rutina.
		const changes: Record<string, Partial<Step>> = {};
		for (const one of run.steps) if (this.full(one)) changes[one.id] = { ...(one.reps && { reps: one.reps }), ...(one.secs && { secs: one.secs }), ...(one.kg && { kg: one.kg }) };
		if (more) for (const { step, change } of this.onward(feel)) changes[step.id] = { ...changes[step.id], ...change };
		if (session.done.length) fit.finish(session, changes);
		this.drop();
	}
	drop() {
		this.stop();
		this.now = undefined;
		this.#keep();
	}
}

export const run = new Running();
fit.opened = () => run.resume();
// Quien le habla a un bot mientras entrena no tiene que contarle por dónde va.
fit.around = () => {
	const { now, step } = run;
	if (!now || !step || Date.now() - now.at > 4 * 3_600_000) return [];
	const did = run.setsOf(step.id).length;
	return [`Ahora mismo está entrenando «${now.name}», ejercicio ${now.index + 1} de ${now.steps.length}: ${moveOf(step.move)?.name ?? step.move}, ${did} de ${step.sets} series hechas (${step.secs ? `${step.secs} segundos` : `${step.reps ?? 10} veces`}${step.kg ? ` con ${step.kg} kg` : ''}).${now.count ? (now.count.kind === 'descanso' ? ' Está descansando.' : ' Está haciendo la serie.') : ''}`];
};
