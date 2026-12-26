import { lookOf, mentionPartsOf, type Look, type Mood } from '@botzcore/ui';
import { choicesIn, pendingIn, saidIn, type Pending } from '../shell/asked.ts';
import { groupName, heart, type Attached, type Talk } from '../shell/heart.svelte.ts';
import { kept } from '../shell/kept.svelte.ts';
import { merge } from '../shell/merge.ts';
import { after, pause } from '../shell/pause.ts';
import { places } from '../shell/places.svelte.ts';
import { careFor } from './care.ts';
import { craftOf } from './crafts.ts';
import { dayOf } from './days.ts';
import { forget, leave, take } from './drafts.ts';
import { dueNow, nextOf } from './jobs.ts';
import { among, compose, cut, given, heardFrom, offered, passed, plainly, transcribed, wantsScreen, type Mark as About } from './pact.ts';
import { routineOn, starter } from './plan.ts';
import { profiles } from './profiles.svelte.ts';
import { dayTicks, lately, markId, marked } from './progress.ts';
import { dayEnergy, energy, weightNow } from './sums.ts';
import { blank, fresh, type Bot, type Craft, type Data, type Goal, type Group, type Habit, type Job, type Line, type Me, type Meal, type Member, type Proposal, type Room, type Routine, type Session, type Shows, type Step } from './types.ts';

// Lo que Fitelia tiene de la persona y todo lo que se puede hacer con ello. Se guarda solo, en botzcore; y lo que cambió en otro equipo se
// junta con lo de aquí.

/** Esta pestaña, para lo que deje sin guardar. */
const tab = crypto.randomUUID().slice(0, 8);
export type Doing = { mood: Mood; words: string };

/** Algo que se calcula cuando se pide, y no se repite mientras no cambie de lo que sale. */
function lazy<T>(make: () => T): () => T {
	const it = $derived.by(make);
	return () => it;
}

class Fit {
	data = $state<Data>(blank());
	phase = $state<'wait' | 'away' | 'broken' | 'ready'>('wait');
	/** Por qué lo último aún no está guardado. */
	unsaved = $state<'away' | 'full'>();
	/** Lo último que se hizo, para poder deshacerlo. */
	last = $state.raw<{ said: string; before?: Data; /** Cómo se deshace lo que está en botzcore. */ back?: () => Promise<void> }>();
	/** Qué día es: cambia solo a medianoche. */
	today = $state(dayOf());

	/** Cada parte del diario, escrita. Se escribe otra vez solo la que cambia: entero, con años anotados, se notaba en cada toque. */
	#parts = new Map(['me', 'planned', ...Object.keys(blank())].map((key) => [key, lazy(() => JSON.stringify(this.data[key as keyof Data]))]));
	/** El diario escrito: lo mismo que `JSON.stringify(this.data)`. */
	get #text(): string {
		const all = Object.keys(this.data).map((key) => [key, this.#parts.get(key)?.() ?? JSON.stringify(this.data[key as keyof Data])]);
		return `{${all.filter(([, said]) => said !== undefined).map(([key, said]) => `${JSON.stringify(key)}:${said}`).join(',')}}`;
	}
	#saved = '';
	#stamp?: string;
	#unwait?: () => void;
	#busy?: Promise<void>;
	#loading?: Promise<void>;
	/** Trae lo guardado. Se puede volver a pedir mientras no se haya podido. */
	load(): Promise<void> {
		return (this.#loading ??= this.#load().catch(() => void (this.phase = 'away')).finally(() => (this.#loading = undefined)));
	}
	async #load() {
		const got = await kept.read();
		if (got.state === 'away' || got.state === 'broken') return void (this.phase = got.state);
		if (got.state === 'none') this.#take(blank());
		else this.#take({ ...blank(), ...(JSON.parse(got.text) as Data) }, got.stamp);
		this.#resume(got.state === 'read');
		this.opened();
		this.phase = 'ready';
	}
	/** Lo que hay que poner en su sitio al abrirse un diario, antes de enseñarlo (run.svelte.ts). */
	opened: () => void = () => undefined;
	#take(data: Data, stamp?: string) {
		this.last = undefined;
		this.data = data;
		this.#saved = JSON.stringify(data);
		this.#stamp = stamp;
	}
	/** Lo que quedó sin guardar en este diario al cerrar la página. `kept`: si ya había algo guardado en él. */
	#resume(kept: boolean) {
		for (const left of take(localStorage, places.key, kept ? this.data.id : undefined)) {
			try {
				const ours = { ...blank(), ...(JSON.parse(left.ours) as Data) };
				this.data = kept || ours.id === this.data.id ? merge(JSON.parse(left.base) as Data, ours, $state.snapshot(this.data) as Data) : ours;
			} catch {
				// No se entiende: vale lo guardado.
			}
		}
	}
	/** Empieza de cero, cuando lo guardado no se puede leer. */
	renew() {
		this.#take(blank());
		this.#saved = '';
		this.opened();
		this.phase = 'ready';
	}
	/** Se está pasando a otro diario: desde aquí ya no se guarda, ni se trae, ni se atiende nada. */
	still = false;
	/** Guarda en cuanto haya un respiro. */
	save() {
		const text = this.#text;
		if (this.still || this.phase !== 'ready' || text === this.#saved) return;
		this.#unwait?.();
		this.#unwait = after(1200, () => void this.flush());
	}
	flush(): Promise<void> {
		this.#unwait?.();
		return (this.#busy ??= this.#flush().catch(() => this.#later('away')).finally(() => (this.#busy = undefined)));
	}
	#later(why: 'away' | 'full') {
		if (this.still) return;
		this.unsaved = why;
		this.#unwait?.();
		this.#unwait = after(8000, () => void this.flush());
	}
	async #flush() {
		if (this.still || this.phase !== 'ready') return;
		if (this.#text === this.#saved) return void (this.unsaved = undefined);
		if (!(await this.sync())) return this.#later('away');
		const text = this.#text;
		const did = await kept.write(text);
		if ('refused' in did) return this.#later(did.refused);
		this.#saved = text;
		this.#stamp = did.stamp;
		this.unsaved = undefined;
		this.save();
	}
	/** Si se guardó algo desde otro sitio, lo junta con lo de aquí. Si se puede seguir guardando. */
	async sync(): Promise<boolean> {
		if (this.still || this.phase !== 'ready' || !kept.near) return false;
		const stamp = await kept.stamp();
		if (stamp && stamp === this.#stamp) return true;
		// No está lo que se dejó: lo cambió otro aparato, o esto ya es otro diario. Se comprueba antes de leer o escribir.
		await places.check();
		const got = await kept.read();
		// Había algo y ya no: o no contesta bien, o es otro entorno. Nunca se escribe encima sin saberlo.
		if (got.state !== 'read') return !this.#stamp && got.state === 'none';
		const there = { ...blank(), ...(JSON.parse(got.text) as Data) };
		if (there.id === this.data.id) {
			this.data = merge(JSON.parse(this.#saved || 'null') as Data, $state.snapshot(this.data) as Data, there);
			this.last = undefined;
			this.#saved = got.text;
			this.#stamp = got.stamp;
		} else this.#take(there, got.stamp);
		return true;
	}
	/** Deja a mano en este equipo lo que falte por guardar. Si no falta nada, o se pudo. */
	#leave(): boolean {
		const ours = this.#text;
		if (this.phase !== 'ready' || ours === this.#saved || !this.#saved) return true;
		return leave(localStorage, places.key, tab, { base: this.#saved, ours });
	}
	/** Al irse de la página: lo que falte por guardar se deja a mano para la próxima vez. */
	leaving = () => {
		if (this.phase !== 'ready' || this.#text === this.#saved) return;
		this.#leave();
		if (!this.still) void this.flush().then(() => this.#text === this.#saved && forget(localStorage, places.key, tab));
	};
	/**
	 * Antes de pasar a otro diario: lo guarda todo en este y ya no toca nada más. Si botzcore no contesta, queda a mano en este equipo para
	 * cuando se vuelva. Si ni eso se pudo, no se para, y dice que no.
	 */
	async settle(): Promise<boolean> {
		const until = Date.now() + 6000;
		while (this.phase === 'ready' && this.#text !== this.#saved && Date.now() < until) {
			await Promise.race([this.flush(), new Promise((done) => setTimeout(done, until - Date.now()))]);
			if (this.unsaved) break;
		}
		return this.hold();
	}
	/** Se para ya, sin esperar a guardar. */
	hold(): boolean {
		if (!this.#leave()) return false;
		this.still = true;
		this.#unwait?.();
		return true;
	}

	/** Hace algo que se puede deshacer, y dice qué fue. */
	#act(said: string, change: () => void) {
		const before = $state.snapshot(this.data) as Data;
		change();
		this.last = { said, before };
	}
	async undo(): Promise<void> {
		const { before, back } = this.last ?? {};
		this.last = undefined;
		if (before) {
			// Por dónde va cada conversación, y lo que se dejó en botzcore, no se deshace.
			const groups = before.groups.map((one) => ({ ...one, ...(({ sessions, seen, calls }) => ({ sessions, seen, calls }))(this.group(one.id) ?? one) }));
			this.data = { ...before, planned: this.data.planned, groups, team: before.team.map((one) => ({ ...one, ...pickHeard(this.member(one.id)) })) };
		}
		await back?.();
	}

	// La persona.
	get me() {
		return this.data.me;
	}
	readonly kg = $derived(weightNow(this.data.weights, this.today));
	readonly energy = $derived(this.data.shows.food ? energy(this.data.me, this.kg) : undefined);
	/** Las calorías del día con las que se compara lo comido, si se quieren ver y se pueden dar. */
	readonly goal = $derived(this.data.shows.food ? dayEnergy(this.data.me, this.kg) : undefined);
	/** Entra por primera vez: un plan sencillo para empezar y tres hábitos, que se cambian cuando quiera. */
	begin(me: Me, shows: Shows) {
		this.data.me = me;
		this.data.shows = shows;
		this.data.routines = starter(me);
		const days = [0, 1, 2, 3, 4, 5, 6];
		this.data.habits = [
			{ id: 'agua', name: 'Agua', goal: 6, unit: 'vasos', days },
			{ id: 'sueno', name: 'Sueño', goal: 7, unit: 'horas', days }
		];
	}
	/** Lo borra todo y vuelve a la bienvenida. Los bots siguen en botzcore. */
	wipe() {
		this.last = undefined;
		// A quién se le programó algo se queda, para poder quitarlo de botzcore (agenda.svelte.ts).
		this.data = { ...blank(), id: this.data.id, planned: this.data.planned };
	}

	// El día.
	readonly routine = $derived(routineOn(this.data.routines, this.today));
	/** Lo de los últimos dos meses. */
	readonly near = $derived(lately(this.data, this.today));
	readonly trained = $derived(this.near.sessions.filter((one) => dayOf(one.at) === this.today).at(-1));
	readonly ticks = $derived(dayTicks(this.near, this.today));
	readonly part = $derived(this.ticks.length ? this.ticks.filter((one) => one.done).length / this.ticks.length : 0);
	markOf = (habit: string, day = this.today) => marked(day >= this.near.from ? this.near.marks : this.data.marks, day, habit);
	mark(habit: string, n: number, day = this.today) {
		const id = markId(day, habit);
		const had = this.data.marks.find((one) => one.id === id);
		const much = Math.max(0, Math.min(200, Math.round(n * 2) / 2));
		if (had) had.n = much;
		else this.data.marks.push({ id, n: much });
	}
	keepHabit(habit: Omit<Habit, 'id'>, id?: string) {
		const had = this.data.habits.find((one) => one.id === id);
		if (had) Object.assign(had, habit);
		else this.data.habits.push({ ...habit, id: fresh() });
	}
	dropHabit(id: string) {
		const one = this.data.habits.find((it) => it.id === id);
		if (one) this.#act(`Quitaste «${one.name}»`, () => (this.data.habits = this.data.habits.filter((it) => it.id !== id)));
	}

	// Entrenar.
	routineOf = (id?: string | null) => (id ? this.data.routines.find((one) => one.id === id) : undefined);
	/** La guarda. Un día es de una sola rutina: si era de otra, pasa a esta. */
	#settle(routine: Routine) {
		for (const one of this.data.routines) if (one.id !== routine.id) one.days = one.days.filter((day) => !routine.days.includes(day));
		const at = this.data.routines.findIndex((one) => one.id === routine.id);
		if (at < 0) this.data.routines.push(routine);
		else this.data.routines[at] = routine;
	}
	keepRoutine(routine: Routine) {
		this.#act(this.routineOf(routine.id) ? `Cambiaste «${routine.name}»` : `Creaste «${routine.name}»`, () => this.#settle(routine));
	}
	dropRoutine(id: string) {
		const one = this.routineOf(id);
		if (one) this.#act(`Quitaste «${one.name}»`, () => (this.data.routines = this.data.routines.filter((it) => it.id !== id)));
	}
	/** Se acabó de entrenar: queda anotado y, si lo quiso, la próxima vez un poco más. */
	finish(session: Session, onward: Record<string, Partial<Step>> = {}) {
		this.data.sessions.push(session);
		const routine = this.routineOf(session.routine);
		for (const step of routine?.steps ?? []) if (onward[step.id]) Object.assign(step, onward[step.id]);
	}
	dropSession(id: string) {
		this.#act('Quitaste ese entreno', () => (this.data.sessions = this.data.sessions.filter((one) => one.id !== id)));
	}

	// Comer.
	keepMeal(meal: Omit<Meal, 'id'>, id?: string) {
		const had = this.data.meals.findIndex((one) => one.id === id);
		if (had >= 0) this.data.meals[had] = { ...meal, id: this.data.meals[had].id };
		else this.data.meals.push({ ...meal, id: fresh() });
	}
	dropMeal(id: string) {
		const one = this.data.meals.find((it) => it.id === id);
		if (one) this.#act(`Quitaste «${one.text}»`, () => (this.data.meals = this.data.meals.filter((it) => it.id !== id)));
	}

	// El peso y las metas.
	weigh(kg: number, day = this.today) {
		const had = this.data.weights.find((one) => one.id === day);
		if (had) had.kg = kg;
		else this.data.weights.push({ id: day, kg });
	}
	dropWeight(day: string) {
		this.#act('Quitaste ese peso', () => (this.data.weights = this.data.weights.filter((one) => one.id !== day)));
	}
	addGoal(goal: Pick<Goal, 'text' | 'until'>) {
		this.data.goals.push({ ...goal, id: fresh() });
	}
	tickGoal(id: string) {
		const one = this.data.goals.find((it) => it.id === id);
		if (one) one.done = one.done ? undefined : Date.now();
	}
	dropGoal(id: string) {
		this.#act('Quitaste esa meta', () => (this.data.goals = this.data.goals.filter((one) => one.id !== id)));
	}

	// El equipo: bots de botzcore.
	readonly bots = $derived(this.data.team.map((one): Bot => {
		const core = heart.bot(one.id);
		return { id: one.id, craft: one.craft, does: craftOf(one.craft).label, name: core?.name ?? one.name, look: lookOf({ id: one.id, look: core?.look ?? null }), rules: linesIn(core?.rules ?? ''), ...(one.voice && { voice: one.voice }), here: heart.link !== 'open' || !!core };
	}));
	member = (id?: string | null): Member | undefined => (id ? this.data.team.find((one) => one.id === id) : undefined);
	bot = (id?: string | null): Bot | undefined => (id ? this.bots.find((one) => one.id === id) : undefined);
	nameOf = (id: string) => (id === 'yo' ? 'Tú' : (this.bot(id)?.name ?? 'Un bot'));
	/** Quién se ocupa de algo: el de ese oficio. */
	coach = (craft: Craft): Bot | undefined => this.bots.find((one) => one.craft === craft && one.here);
	/** Los bots de la persona que aún no están aquí. */
	readonly others = $derived(heart.bots.filter((one) => !this.data.team.some((it) => it.id === one.id)));
	async hire(name: string, craft: Craft, look: Look): Promise<string> {
		const id = await heart.create(name, JSON.stringify(look), craftOf(craft).rules.join('\n'));
		this.join(id, name, craft);
		// Sin su descripción contesta igual: se puede poner en sus ajustes.
		void profiles.keep(id, craftOf(craft).about).catch(() => undefined);
		return id;
	}
	/** Mete en el equipo uno que ya existe. Sus reglas y su cara no se tocan. */
	join(id: string, name: string, craft: Craft) {
		if (!this.member(id)) this.data.team.push({ id, name, craft });
	}
	/** Le cambia el oficio. Si su descripción era la del de antes, pasa a la de este; la que escribió la persona no se toca. */
	retrain(id: string, craft: Craft) {
		const one = this.member(id);
		if (!one || one.craft === craft) return;
		const was = craftOf(one.craft).about;
		one.craft = craft;
		if (profiles.of(id) === was) void profiles.keep(id, craftOf(craft).about).catch(() => undefined);
	}
	fire(id: string) {
		const bot = this.bot(id);
		if (!bot) return;
		this.#act(`${bot.name} salió del equipo`, () => {
			this.data.team = this.data.team.filter((one) => one.id !== id);
			this.data.proposals = this.data.proposals.filter((one) => one.bot !== id || one.state);
			this.data.jobs = this.data.jobs.filter((one) => one.bot !== id);
			this.data.groups = this.data.groups.map((one) => ({ ...one, bots: one.bots.filter((it) => it !== id) })).filter((one) => one.bots.length);
		});
	}
	/** Lo borra de botzcore, y con ello de aquí. Esto no se deshace. */
	async erase(id: string) {
		await heart.remove(id);
		this.fire(id);
		this.last = undefined;
	}
	/** Le da una regla a un bot, en botzcore. */
	async teach(id: string, rule: string) {
		const core = heart.bot(id);
		const line = rule.replace(/\s+/g, ' ').trim();
		if (core && line && !linesIn(core.rules).includes(line)) await heart.rule(id, [core.rules.trimEnd(), line].filter(Boolean).join('\n'));
	}

	// Lo que se habla con ellos: una conversación con cada uno, que es una sesión suya en botzcore. En un grupo, cada uno de los suyos tiene
	// ahí la suya, y aquí se ven juntas. Todo va por chat (`room`): el de un bot lleva el id de él.
	troubles = $state<Record<string, string | undefined>>({});
	/** Lo que se le ha dicho a cada uno, en cada chat, y aún no ha contestado: cuántas veces había acabado de contestar al decírselo. */
	#sent = $state<Record<string, number>>({});
	/** Lo que se les ve en una llamada. */
	voicing = $state.raw<{ bots: string[] } & Doing>();
	/** El bot cuya pantalla tiene la persona: espera a que se la devuelva. */
	taken = $state<string>();
	group = (id?: string | null): Group | undefined => (id ? this.data.groups.find((one) => one.id === id) : undefined);
	talkOf = (id: string, room = id): Talk | undefined => {
		const group = this.group(room);
		return group ? heart.talkIn(id, group.sessions[id]) : heart.talk(id, this.member(id)?.session);
	};
	#waits(id: string, room = id): boolean {
		const talk = this.talkOf(id, room);
		const sent = this.#sent[`${room}/${id}`];
		return talk?.replying !== undefined || (sent !== undefined && (talk?.ended ?? 0) <= sent);
	}
	/** Lo que hace un bot en un chat. */
	doingOf = (id: string, room = id): Doing | undefined => {
		if (!this.#waits(id, room)) return;
		const talk = this.talkOf(id, room);
		if (pendingIn(talk)) return { mood: 'waiting', words: 'Espera tu respuesta' };
		return talk?.replying ? { mood: 'talking', words: 'Escribiendo' } : talk?.replying !== undefined ? { mood: 'thinking', words: 'Pensando' } : { mood: 'recalling', words: 'Leyendo tu mensaje' };
	};
	/** Lo que pasa ahora en un chat, y quién lo hace. */
	doingIn = (room?: string): ({ bot: string } & Doing) | undefined => {
		for (const bot of room ? (this.group(room)?.bots ?? [room]) : []) {
			const now = this.doingOf(bot, room);
			if (now) return { bot, ...now };
		}
	};
	/** Lo que alguien pregunta en un chat a mitad de lo que hace: no sigue hasta que se le conteste. */
	askedIn = (room: string): (Pending & { bot: string; session: string }) | undefined => {
		for (const bot of this.group(room)?.bots ?? [room]) {
			const talk = this.talkOf(bot, room);
			const open = pendingIn(talk);
			if (open) return { ...open, bot, session: talk!.session };
		}
	};
	/** Lo que se le ve hacer a un bot, sea donde sea. */
	showing = (id: string): Doing | undefined => {
		const called = this.voicing?.bots.includes(id) ? this.voicing : undefined;
		if (called?.mood === 'conferring') return called;
		return this.doingOf(id) ?? this.data.groups.filter((one) => one.bots.includes(id)).map((one) => this.doingOf(id, one.id)).find(Boolean) ?? called;
	};
	troubleOf = (room: string) => this.troubles[room] ?? (this.group(room) ? undefined : (this.talkOf(room)?.why ?? (this.talkOf(room)?.owed ? 'Tu último mensaje se quedó sin respuesta.' : undefined)));
	/** Quiénes de un chat se quedaron sin contestar lo último y pueden volver a intentarlo. */
	owing = (room: string): string[] => (this.group(room)?.bots ?? [room]).filter((id) => !this.#waits(id, room) && this.bot(id)?.here && this.talkOf(id, room)?.owed);
	/** Que vuelvan a intentar la respuesta que no llegó, uno tras otro. */
	async again(room: string) {
		const nth = (this.#rounds[room] = (this.#rounds[room] ?? 0) + 1);
		const bots = this.owing(room);
		this.troubles[room] = undefined;
		for (const id of bots) {
			const [talk, at] = [this.talkOf(id, room), `${room}/${id}`];
			if (!talk || this.#rounds[room] !== nth) return;
			this.#sent[at] = talk.ended;
			try {
				await heart.again(id, talk.session);
			} catch (error) {
				delete this.#sent[at];
				this.troubles[room] = error instanceof Error ? error.message : String(error);
				continue;
			}
			// Si ya había contestado en otro sitio, no hay nada que esperar.
			if (this.talkOf(id, room)?.spoken.at(-1)?.by === 'bot') delete this.#sent[at];
			await this.#ends(id, room);
			const why = this.talkOf(id, room)?.why;
			if (why && this.group(room)) this.troubles[room] = `${this.nameOf(id)}: ${why}`;
		}
	}
	/** Espera a que un bot acabe de contestar en un chat. */
	async #ends(id: string, room: string) {
		for (let tries = 0; tries < 4800 && this.#waits(id, room); tries++) await pause(250);
	}
	/** Lo que se lleva escrito de lo que se está contestando. */
	writingOf = (room: string) => {
		const now = this.doingIn(room);
		const text = now ? plainly(this.talkOf(now.bot, room)?.replying ?? '', true) : '';
		return this.group(room) && 'paso'.startsWith(text.toLowerCase()) ? '' : text;
	};
	#linesOf(id: string, talk?: Talk): Line[] {
		let mark: About = {};
		let care: Line['care'];
		let asked: Line | undefined;
		return (talk?.spoken ?? []).flatMap((it, nth, all): Line[] => {
			const base = { at: it.at, session: talk!.session, ...(it.files?.length && { files: it.files }) };
			if (it.by === 'person') {
				const heard = heardFrom(it.text);
				mark = heard.mark;
				const text = mark.voice ? (mark.words ?? '') : heard.text;
				care = mark.job ? undefined : careFor(text);
				asked = { ...base, id: mark.turn ?? it.id, by: 'yo', text, care, offers: [], ...(mark.spoken && { spoken: true }), ...(mark.voice && { voice: true }), ...(mark.job && { job: true }) };
				return [asked, ...saidIn(talk!.trail?.[it.id], it.at).map((one): Line => ({ id: one.id, at: one.at, session: talk!.session, by: one.by === 'bot' ? id : 'yo', text: plainly(one.text), offers: [], ...(one.choices && { choices: one.choices }), ...(mark.spoken && { spoken: true }) }))];
			}
			// Si nadie le había dicho nada, habla por su cuenta: es algo programado en botzcore.
			const alone = !nth || all[nth - 1].by === 'bot';
			if (alone) mark = {};
			// Lo que decía la nota de voz se sabe cuando la oye el bot: se escribe en ella, y se mira si es para un profesional.
			const dictated = mark.voice && asked && !asked.text ? transcribed(it.text) : undefined;
			if (dictated) care = Object.assign(asked!, { text: dictated, care: careFor(dictated) }).care;
			const offers = this.data.proposals.filter((one) => one.id.startsWith(`${it.id}-`));
			const { text: whole, choices } = choicesIn(it.text);
			const text = plainly(whole);
			if (passed(text) && !offers.length) return [];
			const screen = !care && it === talk!.spoken.at(-1) && wantsScreen(it.text);
			return text || screen || offers.length || it.pointed?.length || it.files?.length ? [{ ...base, id: it.id, by: id, text: text || (screen ? 'Para esto necesito mi navegador.' : 'Te dejo esto.'), offers, ...(choices && { choices }), ...(screen && { screen }), ...(it.pointed?.length && { pointed: it.pointed }), ...(mark.spoken && { spoken: true }), ...(alone && { job: true }) }] : [];
		});
	}
	readonly rooms = $derived.by((): Room[] => {
		const made = (one: Member | Group, bots: string[], said: Line[], name?: string): Room => {
			const all = [...said, ...(one.calls ?? []).map((it): Line => ({ id: it.id, at: it.at, by: 'yo', text: '', offers: [], call: it.seconds }))].sort((a, b) => a.at - b.at);
			return { id: one.id, ...(name && { name }), bots, said: all, unread: all.filter((it) => it.by !== 'yo' && it.at > (one.seen ?? 0)).length };
		};
		const alone = this.data.team.map((one) => made(one, [one.id], this.#linesOf(one.id, this.talkOf(one.id))));
		const together = this.data.groups.map((one) => {
			const all = new Map<string, Line>();
			// Lo que la persona dijo a varios es una sola cosa, de cuando se la dijo al primero.
			for (const line of one.bots.flatMap((bot) => this.#linesOf(bot, this.talkOf(bot, one.id)))) {
				const had = all.get(line.id);
				const first = had && had.at <= line.at ? had : line;
				// De una nota de voz, lo que dice lo deja escrito el que la oyó, que puede no ser el primero.
				const heard = line.voice && !first.text ? [had, line].find((it) => it?.text) : undefined;
				all.set(line.id, heard ? { ...first, text: heard.text, care: heard.care } : first);
			}
			return made(one, one.bots, [...all.values()], one.name);
		});
		return [...alone, ...together];
	});
	room = (id?: string | null) => (id ? this.rooms.find((one) => one.id === id) : undefined);
	readonly unread = $derived(this.rooms.filter((one) => one.unread).length);
	looked(id: string) {
		const [one, last] = [this.member(id) ?? this.group(id), this.room(id)?.said.findLast((it) => it.by !== 'yo')?.at];
		if (one && last && (one.seen ?? 0) < last) one.seen = last;
	}
	/** Junta a varios bots, o cambia un grupo que ya hay. Su id. */
	gather(name: string, bots: string[], id?: string): string {
		this.last = undefined;
		const had = this.group(id);
		if (had) return Object.assign(had, { name, bots }).id;
		const made: Group = { id: fresh(), name, bots, since: Date.now(), sessions: {} };
		this.data.groups.push(made);
		return made.id;
	}
	/** Deja dicho que hubo una llamada, y cuánto duró. */
	called(id: string, seconds: number) {
		const one = this.member(id) ?? this.group(id);
		if (one) one.calls = [...(one.calls ?? []).slice(-19), { id: fresh(), at: Date.now(), seconds }];
	}
	/** Lo que pasa ahora mismo y conviene que un bot sepa: por dónde va el entreno (run.svelte.ts). */
	around: () => string[] = () => [];

	/** Su conversación con un bot, que se empieza si no la hay. */
	async chatOf(id: string): Promise<string> {
		const session = await heart.converse(id, undefined, this.member(id)?.session);
		const own = this.member(id);
		if (own && own.session !== session) own.session = session;
		return session;
	}
	/** Le dice algo a un bot en un chat, con lo que necesita saber. Si se le pudo decir. */
	async #tell(id: string, room: string, text: string, mark: About, files: Attached[], more: string[] = []): Promise<boolean> {
		const bot = this.bot(id);
		if (!bot) return false;
		const at = `${room}/${id}`;
		this.troubles[room] = undefined;
		this.#sent[at] = this.talkOf(id, room)?.ended ?? 0;
		try {
			const group = this.group(room);
			const session = group ? await heart.converse(id, groupName(group.name), group.sessions[id]) : await heart.converse(id, undefined, this.member(id)?.session);
			// Mientras se empezaba pudo juntarse con lo de otro sitio: se apunta en lo que hay ahora.
			const [own, them] = [this.member(id), this.group(room)];
			if (them) {
				if (them.sessions[id] !== session) them.sessions[id] = session;
			} else if (own && own.session !== session) own.session = session;
			this.#sent[at] = this.talkOf(id, room)?.ended ?? 0;
			await heart.say(id, session, compose(text, $state.snapshot(this.data) as Data, bot.craft, mark, [...this.around(), ...more]), files);
			return true;
		} catch (error) {
			delete this.#sent[at];
			this.troubles[room] = error instanceof Error ? error.message : String(error);
			return false;
		}
	}
	/** Le dice algo a un bot, o a un grupo. Si se pudo decir. */
	async ask(id: string, text: string, mark: About = {}, files: Attached[] = []): Promise<boolean> {
		const words = text.trim() || (mark.voice ? 'Nota de voz.' : files.length ? 'Mira esto.' : '');
		if (!words) return false;
		// Si espera una respuesta, lo que se le diga es esa.
		const open = this.askedIn(id);
		if (open && text.trim() && !files.length && !mark.job) {
			this.troubles[id] = undefined;
			return heart.guide(open.bot, open.session, open, text.trim()).then(() => true, (error: Error) => ((this.troubles[id] = error.message), false));
		}
		return this.group(id) ? this.#round(id, words, mark, files) : this.#tell(id, id, words, mark, files);
	}
	/** En qué máquina está el navegador de un bot, para lo que se habla en un chat. */
	machineOf = (id: string, room = id) => heart.machineOf(id, this.talkOf(id, room)?.session);
	/** Le da su navegador al bot que lo pidió, y que siga con lo que estaba. Por qué no, si no se pudo. */
	async lend(room: string, line: string): Promise<string | undefined> {
		const one = this.room(room)?.said.find((it) => it.id === line);
		if (!one?.screen) return;
		const id = one.by;
		const now = await heart.power(id, this.machineOf(id, room), true);
		if (typeof now !== 'string') return now.why;
		if (now !== 'on') return `No se pudo encender el navegador de ${this.nameOf(id)}. Inténtalo otra vez.`;
		if (this.doingIn(room)) return `${this.nameOf(id)} ya tiene su navegador. Escríbele para que siga.`;
		// Lo pendiente sigue yendo de lo mismo: la rutina o la comida de que se hablaba.
		const { routine, meal } = heardFrom(this.talkOf(id, room)?.spoken.findLast((it) => it.by === 'person')?.text ?? '').mark;
		const mark: About = { ...(routine && { routine }), ...(meal && { meal }), lent: true };
		await (this.group(room) ? this.#round(room, given, mark, [], [id]) : this.#tell(id, room, given, mark, []));
	}
	/** Cuál es la última vuelta de cada grupo: al empezar otra, o al pararlo, la de antes no sigue. */
	#rounds: Record<string, number> = {};
	/**
	 * En un grupo contestan por turnos: a quien se nombre o, si no, todos. Cada uno lee lo que dijeron los demás desde que habló, y si uno
	 * nombra a otro, a ese le toca después; hasta un tope, para que no sigan solos sin fin. Si se le pudo decir al primero.
	 */
	#round(id: string, text: string, mark: About, files: Attached[], only?: string[]): Promise<boolean> {
		const nth = (this.#rounds[id] = (this.#rounds[id] ?? 0) + 1);
		const turn = fresh();
		const bots = this.group(id)?.bots ?? [];
		// A qué se dedica cada uno, para contárselo a los demás.
		for (const bot of bots) void profiles.look(bot).catch(() => undefined);
		const named = (said: string) => bots.filter((bot) => mentionPartsOf(said).some((one) => one.mention?.ref === bot) || said.includes(`@${this.nameOf(bot)}`));
		const first = only ?? named(text);
		const turns = first.length ? [...first] : [...bots];
		return new Promise((done) => {
			void (async () => {
				let any = false;
				for (let at = 0; at < turns.length && at < bots.length + 4 && this.#rounds[id] === nth; at++) {
					const [bot, group, said] = [turns[at], this.group(id), this.room(id)?.said ?? []];
					if (!group) break;
					const since = said.slice(said.findLastIndex((one) => one.by === bot) + 1).filter((one) => one.id !== turn && !one.call);
					const others = group.bots.filter((one) => one !== bot).map((one) => ({ name: this.nameOf(one), does: profiles.of(one) || (this.bot(one)?.does ?? '') }));
					// Lo que ya oyó uno, los demás lo leen.
					const words = mark.voice ? cut(said.find((one) => one.id === turn)?.text ?? '', 1500) : '';
					const did = await this.#tell(bot, id, text, { ...mark, turn, ...(words && { words }) }, files, among(group.name, others, since.map((one) => ({ who: one.by === 'yo' ? 'La persona' : this.nameOf(one.by), text: one.text || '(una nota de voz)' })), !at || first.includes(bot)));
					any ||= did;
					if (at === 0) done(did);
					if (!did) continue;
					await this.#ends(bot, id);
					const talk = this.talkOf(bot, id);
					if (talk?.why) this.troubles[id] = `${this.nameOf(bot)}: ${talk.why}`;
					const answer = talk?.spoken.at(-1);
					if (answer?.by === 'bot') for (const next of named(plainly(answer.text))) if (next !== bot && !turns.slice(at + 1).includes(next)) turns.push(next);
				}
				done(any);
			})();
		});
	}
	async hush(id: string) {
		if (this.#rounds[id]) this.#rounds[id]++;
		for (const bot of this.group(id)?.bots ?? [id]) {
			const session = this.talkOf(bot, id)?.session;
			if (session && this.#waits(bot, id)) await heart.stop(bot, session).catch((error: Error) => (this.troubles[id] = error.message));
		}
	}
	/** Lo programado en una conversación que se va a vaciar pasa antes a otra nueva, que es la que dice (agenda.svelte.ts). */
	carry: (bot: string, session: string) => Promise<string | undefined> = async () => undefined;
	/** Vacía una conversación: la siguiente empieza de nuevo, y botzcore guarda esta en su papelera. */
	async leave(id: string) {
		const group = this.group(id);
		if (this.#rounds[id]) this.#rounds[id]++;
		let next: string | undefined;
		for (const bot of group?.bots ?? [id]) {
			const session = this.talkOf(bot, id)?.session;
			if (session && !group) next = await this.carry(bot, session);
			if (session) await heart.end(bot, session);
			delete this.#sent[`${id}/${bot}`];
		}
		if (group) Object.assign(group, { sessions: {}, seen: undefined, calls: undefined });
		const one = this.member(id);
		if (one) [one.session, one.seen, one.calls] = [next, undefined, undefined];
		this.troubles[id] = undefined;
	}
	/** Quita un grupo, con lo que se habló en él. */
	async disband(id: string) {
		await this.leave(id);
		this.last = undefined;
		this.data.groups = this.data.groups.filter((one) => one.id !== id);
	}
	/** Atiende lo que los bots han dicho y no se había atendido, también lo que dijeron con Fitelia cerrada. */
	attend() {
		if (this.still) return;
		for (const one of this.data.team) {
			const core = heart.bot(one.id);
			if (core && core.name !== one.name) one.name = core.name;
			const rooms = [one.id, ...this.data.groups.filter((it) => it.bots.includes(one.id)).map((it) => it.id)];
			const talks = rooms.flatMap((room) => {
				const talk = this.talkOf(one.id, room);
				const at = `${room}/${one.id}`;
				if (talk && this.#sent[at] !== undefined && talk.ended > this.#sent[at] && talk.replying === undefined) delete this.#sent[at];
				return talk ?? [];
			});
			// Hasta dónde se ha atendido es una sola cuenta para todas sus conversaciones: se miran a la vez.
			if (!talks.length || talks.some((it) => !it.read)) continue;
			const since = one.heard ?? 0;
			for (const talk of talks) this.#attend(one, talk, since);
		}
		const settled = this.data.proposals.filter((one) => one.state);
		if (settled.length > 40) this.data.proposals = this.data.proposals.filter((one) => !one.state || settled.indexOf(one) >= settled.length - 30);
	}
	#attend(one: Member, talk: Talk, since: number) {
		let mark: About = {};
		let care = false;
		for (const [nth, said] of talk.spoken.entries()) {
			if (said.by === 'person') {
				const heard = heardFrom(said.text);
				mark = heard.mark;
				care = !!careFor(mark.words ?? heard.text);
				continue;
			}
			// Lo programado en botzcore lo dice por su cuenta: no va de lo último que se habló.
			if (!nth || talk.spoken[nth - 1].by === 'bot') mark = {};
			// La nota de voz se oye al contestar: si es para un profesional, tampoco sale nada de esta respuesta.
			if (mark.voice && !mark.words) care ||= !!careFor(transcribed(said.text) ?? '');
			if (said.at <= since) continue;
			one.heard = Math.max(one.heard ?? 0, said.at);
			// Si lo que se dijo es para un profesional, de ahí no sale ningún cambio en el plan.
			if (care) continue;
			for (const it of offered(said.text, { id: said.id, bot: one.id, at: said.at }, this.data, mark)) if (!this.data.proposals.some((had) => had.id === it.id)) this.data.proposals.push(it);
		}
	}

	// Lo que los bots hacen solos a su hora lo lleva la agenda de botzcore (agenda.svelte.ts). Esto es para donde no la hay: se hace aquí,
	// mientras la app está abierta.
	/** Si las de un bot las lleva Fitelia: sin saberlo aún, no se hace nada. */
	alone: (bot: string) => boolean = () => false;
	job = (id?: string) => (id ? this.data.jobs.find((one) => one.id === id) : undefined);
	keepJob(what: Pick<Job, 'bot' | 'task' | 'at' | 'days' | 'notify'>, id?: string) {
		const had = this.job(id);
		if (had) Object.assign(had, { ...what, days: what.days, done: undefined, paused: undefined, missed: undefined });
		else this.data.jobs.push({ ...what, id: fresh() });
	}
	holdJob(id: string, paused: boolean) {
		const one = this.job(id);
		if (!one) return;
		one.paused = paused || undefined;
		// Lo que tocó mientras estaba parada no se hace de golpe al volver.
		if (!paused && one.at <= Date.now()) this.#onward(one);
	}
	dropJob(id: string) {
		if (this.job(id)) this.#act('Quitaste la tarea programada', () => (this.data.jobs = this.data.jobs.filter((one) => one.id !== id)));
	}
	#onward(one: Job) {
		const next = nextOf(one);
		if (next) one.at = next;
		else one.done = true;
	}
	/** Se la pide ya. Si se le pudo decir. */
	async runJob(id: string): Promise<boolean> {
		const one = this.job(id);
		if (!one) return false;
		const did = await this.ask(one.bot, one.task, { job: one.id });
		const now = this.job(id);
		if (did && now) [now.last, now.missed] = [Date.now(), undefined];
		return did;
	}
	#clocking = false;
	/** Mira qué toca. Antes de hacerlo se apunta para la próxima: si hay otra Fitelia abierta, no lo hacen las dos. */
	async clock() {
		if (this.still || this.#clocking || this.phase !== 'ready' || heart.link !== 'open' || !this.data.jobs.some((one) => dueNow(one) !== 'no' && this.alone(one.bot))) return;
		this.#clocking = true;
		try {
			if (!(await this.sync())) return;
			for (const id of this.data.jobs.map((one) => one.id)) {
				const one = this.job(id);
				const what = one ? dueNow(one) : 'no';
				if (!one || what === 'no' || !this.alone(one.bot)) continue;
				if (what === 'saltada') {
					one.missed = one.at;
					this.#onward(one);
					continue;
				}
				// Ocupado, o con su pantalla en manos de la persona: se le pide en cuanto pueda.
				if (this.showing(one.bot) || this.taken === one.bot) continue;
				this.#onward(one);
				await this.flush();
				if (!(await this.runJob(id))) {
					const now = this.job(id);
					if (now) now.missed = Date.now();
				}
			}
		} finally {
			this.#clocking = false;
		}
	}
	/** Lo que espera un sí o un no. */
	readonly waiting = $derived(this.data.proposals.filter((one) => !one.state));
	approve(id: string) {
		const one = this.data.proposals.find((it) => it.id === id);
		if (!one || one.state) return;
		const it = $state.snapshot(one) as Proposal;
		const said = { rutina: 'Tu plan quedó actualizado', comida: 'Comida anotada', habito: 'Hábito agregado', meta: 'Meta agregada' }[it.does];
		this.#act(said, () => {
			one.state = 'si';
			if (it.does === 'rutina') this.#settle(it.over && !this.routineOf(it.over) ? { ...it.routine, id: fresh() } : it.routine);
			if (it.does === 'comida') {
				const had = this.data.meals.find((meal) => meal.id === it.over);
				if (had) Object.assign(had, it.meal);
				else this.keepMeal({ ...it.meal, at: Date.now() });
			}
			if (it.does === 'habito') this.keepHabit(it.habit, this.data.habits.find((had) => had.name.toLowerCase() === it.habit.name.toLowerCase())?.id);
			if (it.does === 'meta') this.addGoal(it.goal);
		});
	}
	reject(id: string) {
		const one = this.data.proposals.find((it) => it.id === id);
		if (one) this.#act('Propuesta descartada', () => (one.state = 'no'));
	}
	tick() {
		const now = dayOf();
		if (now !== this.today) this.today = now;
	}
}
const pickHeard = (one?: Member) => (one ? { session: one.session, heard: one.heard, seen: one.seen, calls: one.calls } : {});
const linesIn = (rules: string) => rules.split('\n').map((one) => one.trim()).filter(Boolean);

export const fit = new Fit();
