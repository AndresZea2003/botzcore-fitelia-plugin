import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { untrack } from 'svelte';
import { heart, words } from '../shell/heart.svelte.ts';
import { pause } from '../shell/pause.ts';
import { isJoined } from '../shell/people.ts';
import { places } from '../shell/places.svelte.ts';
import { fit } from './fit.svelte.ts';
import { dueNow } from './jobs.ts';
import { noteOf } from './note.ts';
import { isNote, isOver, jobsOf, matched, nextAt, noted, passes, plansOf, shown, type Entry, type View, type What } from './plans.ts';
import type { Job } from './types.ts';

// Las tareas programadas son las de la agenda de botzcore: allí se guardan, se ven y se hacen a su hora, también con Fitelia cerrada. Aquí se
// leen, se crean y se cambian, y no se guarda copia. Se programan en la conversación de Fitelia con cada bot, así que lo que contesta llega
// solo a su chat. Donde un bot no la tiene, las lleva Fitelia como antes, mientras está abierta (`clock` en fit.svelte.ts).

type Note = { key: string; revision: string; text: string };

/** Por qué botzcore no lo hizo, en palabras de la persona. */
const refusal = (why: string): string =>
	why === 'stale' ? 'Esta tarea acaba de cambiar en botzcore. Mírala y vuelve a intentarlo.'
	: why === 'unfit' ? 'Este bot ya tiene demasiadas tareas pendientes. Quita alguna antes.'
	: why === 'unsaid' ? 'botzcore no aceptó el texto o la hora. Revísalos.'
	: why === 'denied' ? 'botzcore no deja programarle esto a este bot. Mira allí en qué máquina contesta y qué acceso tiene.'
	: why === 'desktopassigned' ? 'El navegador de este bot acaba de cambiar. Vuelve a intentarlo.'
	: why === 'elsewhere' ? 'botzcore no puede llevar tareas en el equipo que guarda tus datos ahora mismo. Inténtalo en un momento.'
	: why === 'busy' ? 'El bot está ocupado con esto. Inténtalo en un momento.'
	: words(why);
/** Esta pestaña, para que lo de antes no lo pasen dos a la vez. */
const tab = crypto.randomUUID().slice(0, 8);

class Agenda {
	readonly #views = new SvelteMap<string, View>();
	/** Los bots cuyas tareas botzcore no puede llevar. */
	readonly #without = new SvelteSet<string>();
	readonly #looked = new Map<string, number>();
	/** Cuántas veces se le ha pedido algo a cada bot: lo que contesta una petición vieja no vale. */
	readonly #turns = new Map<string, number>();
	readonly #tending = new Set<string>();
	readonly #notes = new Map<string, { note?: Note; text: string; at: number }>();
	/** Cuántas cosas pidió la persona que aún no acaban: mientras, no se cambia de diario. */
	busy = $state(0);

	begin(): () => void {
		void heart.who();
		fit.alone = (bot) => this.works(bot) === false || this.theirs;
		fit.carry = (bot, session) => this.#carry(bot, session);
		const stop = heart.onAgenda((bot) => void (this.#views.has(bot) && this.#look(bot).catch(() => undefined)));
		const timer = setInterval(() => untrack(() => this.#step()), 1500);
		const hidden = () => document.visibilityState === 'hidden' && untrack(() => this.#leaving());
		document.addEventListener('visibilitychange', hidden);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', hidden);
			stop();
		};
	}

	/** Si las tareas de un bot las lleva botzcore. Sin saberse aún, nada. */
	works = (bot: string): boolean | undefined => (this.#views.has(bot) ? true : this.#without.has(bot) || (heart.link === 'open' && !heart.hasAgenda) ? false : undefined);
	/** Si el bot tiene su propio escritorio, con navegador: ahí hace lo programado. */
	desktop = (bot: string): boolean => !!this.#views.get(bot)?.desktop;
	/** Se la pide ya, por su chat: lo programado sigue como estaba. */
	now = (job: Job): Promise<boolean> => (job.entries ? fit.ask(job.bot, job.task, { job: job.id }) : fit.runJob(job.id));
	/** El diario es de otra persona: lo que ya había antes lo pasa ella, y lo de aquí se hace mientras se tenga botzcore abierto. */
	get theirs(): boolean {
		return isJoined(places.here);
	}

	/** Todas, las de botzcore y las que lleva Fitelia: primero lo que viene, luego lo parado y al final lo último que se hizo. */
	readonly jobs = $derived.by((): Job[] => {
		const there = fit.data.team.flatMap(({ id, session }) => {
			const view = this.#views.get(id);
			return view ? jobsOf(id, view, heart.talk(id, session)?.session ?? session) : [];
		});
		const all = [...fit.data.jobs, ...there];
		const over = all.filter((one) => one.done).sort((a, b) => (b.last ?? b.at) - (a.last ?? a.at));
		// De lo terminado basta con lo último de cada bot: lo demás está en el historial de botzcore.
		const recent = over.filter((one) => !one.entries || over.filter((it) => it.entries && it.bot === one.bot).indexOf(one) < 5);
		return [...all.filter((one) => !one.done).sort((a, b) => Number(!!a.paused) - Number(!!b.paused) || a.at - b.at), ...recent];
	});
	job = (id?: string): Job | undefined => (id ? this.jobs.find((one) => one.id === id || one.entries?.includes(id)) : undefined);

	async #ask(bot: string, change: { kind: string; [more: string]: unknown }): Promise<View> {
		const turn = (this.#turns.get(bot) ?? 0) + 1;
		this.#turns.set(bot, turn);
		const got = await heart.agenda<View>(bot, change);
		if ('refused' in got) {
			if (change.kind === 'list' && !passes(got.refused)) {
				this.#views.delete(bot);
				this.#without.add(bot);
			}
			throw new Error(refusal(got.refused));
		}
		if (this.#turns.get(bot) === turn && !fit.still) {
			this.#without.delete(bot);
			this.#views.set(bot, got.said);
		}
		return got.said;
	}
	#look(bot: string): Promise<View> {
		this.#looked.set(bot, Date.now());
		return this.#ask(bot, { kind: 'list' });
	}
	// Para cambiar algo se parte de lo que hay ahora, no de lo que se está enseñando: botzcore avisa de un cambio antes de contestar a quien lo
	// pidió, y entre medias lo de la pantalla es lo de antes.
	async #remove(bot: string, ids: string[]): Promise<void> {
		if (!ids.length) return;
		let view = await this.#look(bot);
		for (const id of ids) {
			for (let tries = 0; ; tries++) {
				if (tries) view = await this.#look(bot);
				const one = view.entries.find((it) => it.id === id);
				if (!one) break;
				try {
					view = await this.#ask(bot, { kind: 'remove', version: one.version });
					break;
				} catch (wrong) {
					// Pudo cambiar justo ahora, porque le tocaba: se mira otra vez.
					if (tries) throw wrong;
				}
			}
		}
	}
	/** Deja una tarea en botzcore como se dice: aprovecha los trabajos que ya tenía, añade los que falten y quita los que sobren. */
	async #put(bot: string, what: What, had: Entry[] = [], session?: string): Promise<string[]> {
		let view = await this.#look(bot);
		const chat = session ?? had[0]?.session ?? (await fit.chatOf(bot));
		// Con escritorio y sin él son trabajos distintos, y los de una conversación no pasan a otra: esos se hacen de nuevo.
		const pairs = matched(plansOf(what), had.filter((one) => one.desktop === view.desktop && one.session === chat));
		const [made, kept]: [string[], string[]] = [[], []];
		try {
			for (const { plan, over } of pairs) {
				const [before, now] = [new Set(view.entries.map((one) => one.id)), over && view.entries.find((one) => one.id === over.id)];
				if (over && !now) throw new Error(refusal('stale'));
				view = await this.#ask(bot, { kind: view.desktop ? 'desktop' : 'save', session: chat, version: now?.version ?? null, plan });
				const one = now ? view.entries.find((it) => it.id === now.id) : view.entries.find((it) => !before.has(it.id) && it.session === chat && it.plan.task === plan.task);
				if (!one) throw new Error('botzcore no confirmó la tarea. Mira si quedó antes de repetirla.');
				(now ? kept : made).push(one.id);
			}
		} catch (wrong) {
			// Que no quede a medias.
			await this.#remove(bot, made).catch(() => undefined);
			throw wrong;
		}
		await this.#remove(bot, had.map((one) => one.id).filter((id) => !kept.includes(id)));
		return [...kept, ...made];
	}
	#entries = (job: Job): Entry[] => (this.#views.get(job.bot)?.entries ?? []).filter((one) => job.entries?.includes(one.id));
	async #during<T>(what: () => Promise<T>): Promise<T> {
		this.busy++;
		try {
			return await what();
		} finally {
			this.busy--;
		}
	}

	/** Programa una tarea, o cambia la que se dice. */
	plan = (what: What & { bot: string }, id?: string): Promise<void> =>
		this.#during(async () => {
			const { bot, ...rest } = what;
			if (heart.link !== 'open') throw new Error(words('away'));
			if (this.works(bot) === undefined) await this.#look(bot).catch(() => undefined);
			const had = this.job(id);
			if (this.works(bot) === undefined) throw new Error(words('away'));
			if (!this.works(bot)) {
				fit.keepJob(what, had?.entries ? undefined : had?.id);
				if (had?.entries) await this.#remove(had.bot, had.entries);
				return;
			}
			try {
				await this.#put(bot, rest, had?.bot === bot ? this.#entries(had) : []);
			} catch (wrong) {
				// La agenda dejó de estar justo ahora: la lleva Fitelia. La que ya estaba allí no, que se haría dos veces.
				if (this.works(bot) !== false || had?.entries) throw wrong;
				return fit.keepJob(what, had?.id);
			}
			if (!had) return;
			if (!had.entries) fit.data.jobs = fit.data.jobs.filter((one) => one.id !== had.id);
			else if (had.bot !== bot) await this.#remove(had.bot, had.entries);
		});
	hold = (id: string, paused: boolean): Promise<void> =>
		this.#during(async () => {
			const job = this.job(id);
			if (!job) return;
			if (!job.entries) return fit.holdJob(id, paused);
			if (!paused) return this.#resume(job);
			await this.#pause(job.bot, job.entries);
		});
	async #pause(bot: string, ids: string[]) {
		let view = await this.#look(bot);
		for (const id of ids) {
			const one = view.entries.find((it) => it.id === id);
			if (one && (one.phase === 'active' || one.phase === 'running')) view = await this.#ask(bot, { kind: 'pause', version: one.version });
		}
	}
	/** Sigue desde la próxima vez. Lo que tocó mientras estaba parada no se hace de golpe, que es lo que haría botzcore si pasó hace poco. */
	async #resume(job: Job) {
		const at = nextAt(job);
		if (at <= Date.now()) throw new Error('Esa hora ya pasó. Edítala y elige otra.');
		await this.#put(job.bot, { ...job, at }, this.#entries(job));
	}
	/** La deja como estaba, pero con el permiso que el bot tiene ahora: con su navegador, o sin él. */
	allow = (id: string): Promise<void> =>
		this.#during(async () => {
			const job = this.job(id);
			if (job) await this.#resume(job);
		});
	/** La quita. Se puede deshacer mientras se dice. */
	drop = (id: string): Promise<void> =>
		this.#during(async () => {
			const job = this.job(id);
			if (!job) return;
			if (!job.entries) return fit.dropJob(id);
			const session = this.#entries(job)[0]?.session;
			await this.#remove(job.bot, job.entries);
			const at = nextAt(job);
			fit.last = {
				said: 'Quitaste la tarea programada',
				...(!job.done && at > Date.now() && { back: () => this.#during(async () => {
					const made = await this.#put(job.bot, { ...job, at }, [], session);
					if (job.paused || job.unfit) await this.#pause(job.bot, made);
				}) })
			};
		});
	/** Lo que contestó la última vez, si no está en su chat de Fitelia: lo callado por el silencio, o lo de otra conversación de botzcore. */
	async result(job: Job): Promise<string> {
		const one = this.#entries(job).filter((it) => it.checked).sort((a, b) => b.checked! - a.checked!)[0];
		if (one?.collected) {
			const got = await heart.agenda<{ results: string[] }>(job.bot, { kind: 'results', version: one.version });
			// La primera línea es cuándo.
			if ('said' in got && got.said.results[0]) return got.said.results[0].split('\n').slice(1).join('\n');
		}
		const text = one?.message ? await heart.lookup(job.bot, one.session, one.message) : undefined;
		if (!text) throw new Error('Esa respuesta ya no está en botzcore.');
		return text;
	}

	#step() {
		if (fit.still || fit.phase !== 'ready' || heart.link !== 'open') return;
		if (!heart.hasAgenda) return;
		for (const bot of new Set([...fit.data.team.map((one) => one.id), ...Object.keys(fit.data.planned ?? {})])) {
			if (this.#tending.has(bot)) continue;
			this.#tending.add(bot);
			void this.#tend(bot)
				.catch(() => undefined)
				.finally(() => this.#tending.delete(bot));
		}
	}
	async #tend(bot: string) {
		// Se borró de botzcore, y con él lo suyo.
		if (!heart.bot(bot)) return this.#unmark(bot, true);
		if (Date.now() - (this.#looked.get(bot) ?? 0) > 45_000) await this.#look(bot);
		if (!this.#views.has(bot) || this.busy) return;
		if (!fit.member(bot)) return this.#leave(bot);
		await this.#bring(bot);
		await this.#remember(bot);
	}
	/** Salió del equipo, o se borró todo: se quita lo que se le programó en su chat de Fitelia. Mientras se pueda deshacer, se espera. */
	async #leave(bot: string) {
		const chat = fit.data.planned?.[bot]?.[heart.me];
		if (!chat || fit.last?.before) return;
		await this.#remove(bot, this.#views.get(bot)!.entries.filter((one) => one.session === chat && shown(one)).map((one) => one.id));
		await this.#remember(bot);
		this.#views.delete(bot);
	}

	/** Las que Fitelia llevaba por su cuenta pasan a botzcore, una sola vez. Las de un diario ajeno, cuando entre quien lo lleva. */
	async #bring(bot: string) {
		const waiting = () => fit.data.jobs.filter((one) => one.bot === bot && !one.done);
		if (this.theirs || !waiting().length || !(await fit.sync())) return;
		// Otra Fitelia abierta puede querer lo mismo: se dice que las pasa esta, se deja un rato para que lo diga la otra, y se mira quién quedó.
		const taken = (one: Job) => !!one.moving && !one.moving.startsWith(tab) && Date.now() - Number(one.moving.split('.')[1]) < 60_000;
		if (waiting().some(taken)) return;
		const turn = `${tab}.${Date.now()}`;
		for (const one of waiting()) one.moving = turn;
		// Dos veces: la primera puede ser la de un guardado que ya iba en camino.
		await fit.flush();
		await fit.flush();
		await pause(2500);
		if (fit.unsaved || !(await fit.sync())) return;
		for (const { id } of waiting()) {
			const one = fit.job(id);
			if (!one || one.done || one.moving !== turn) continue;
			// La que tocaba hace nada se hace enseguida; la de hace mucho se da por saltada.
			const late = !one.paused && !one.days?.length && dueNow(one) !== 'no';
			if (late && dueNow(one) === 'saltada') {
				Object.assign(one, { missed: one.at, done: true });
				continue;
			}
			const job = $state.snapshot(one) as Job;
			const what = { ...job, task: job.task.trim(), at: late ? Date.now() + 5000 : nextAt(job) };
			if (what.at <= Date.now()) {
				one.done = true;
				continue;
			}
			// Si se registró y no dio tiempo a apuntarlo aquí, lo que haya es eso: se completa, y no se repite.
			const [chat, plans] = [await fit.chatOf(bot), plansOf(what)];
			const twins = (await this.#look(bot)).entries.filter((it) => shown(it) && !isOver(it) && it.session === chat && plans.some((plan) => plan.task === it.plan.task && plan.rhythm === it.plan.rhythm && (late || plan.at === it.plan.at)));
			const made = await this.#put(bot, what, twins);
			if (job.paused) await this.#pause(bot, made);
			fit.data.jobs = fit.data.jobs.filter((it) => it.id !== id);
			await fit.flush();
		}
	}

	/** Se va a vaciar una conversación: lo programado en ella se borraría con ella, así que pasa antes a otra nueva. */
	async #carry(bot: string, session: string): Promise<string | undefined> {
		if (this.works(bot) === false) return;
		// Sin saber qué tiene programado no se vacía: se perdería sin decirlo.
		const there = await this.#look(bot).catch((wrong) => {
			if (this.works(bot) !== false) throw wrong;
		});
		if (!there) return;
		const jobs = this.jobs.filter((one) => one.bot === bot && one.entries && !one.done);
		const own = jobs.filter((one) => there.entries.some((it) => it.session === session && one.entries!.includes(it.id)));
		if (!own.length) return;
		return this.#during(async () => {
			const next = await heart.begin(bot);
			try {
				for (const job of own) {
					const at = nextAt(job);
					if (at <= Date.now()) continue;
					const made = await this.#put(bot, { ...job, at }, [], next);
					// La que esperaba permiso sigue esperándolo: con el de ahora, la persona no la pidió.
					if (job.paused || job.unfit) await this.#pause(bot, made);
				}
			} catch (wrong) {
				await heart.end(bot, next).catch(() => undefined);
				throw new Error(`No se vació, porque se perdería lo que tiene programado. ${wrong instanceof Error ? wrong.message : ''}`.trim());
			}
			return next;
		});
	}

	#unmark(bot: string, all = false) {
		const marks = fit.data.planned?.[bot];
		if (!marks) return;
		delete marks[heart.me];
		if (all || !Object.keys(marks).length) delete fit.data.planned![bot];
	}
	/**
	 * Le deja al bot, en una memoria suya, lo que necesita para hacer lo programado con Fitelia cerrada, y la quita cuando ya nadie de este
	 * diario le tiene nada. Solo por lo programado en su chat de Fitelia: lo que se le pida en otra conversación no va de esto.
	 */
	async #remember(bot: string, hurry = false) {
		const [member, view] = [fit.member(bot), this.#views.get(bot)];
		if (!view || !heart.account) return;
		const chat = member && (heart.talk(bot, member.session)?.session ?? member.session);
		const tasks = chat ? view.entries.filter((one) => one.session === chat && shown(one) && !isOver(one)).map((one) => one.plan.task) : [];
		if (tasks.length && chat) {
			if (fit.data.planned?.[bot]?.[heart.me] !== chat) fit.data.planned = { ...fit.data.planned, [bot]: { ...fit.data.planned?.[bot], [heart.me]: chat } };
		} else if (!fit.data.planned?.[bot]) return;
		if (tasks.length) await this.#note(bot, noted(noteOf($state.snapshot(fit.data) as typeof fit.data, member!.craft, tasks)), hurry);
		// Otra persona de este diario aún le tiene algo: la suya se queda.
		else if (Object.keys(fit.data.planned[bot]).some((who) => who !== heart.me) || (await this.#note(bot, '', true))) this.#unmark(bot);
	}
	/** Si quedó como se dice. */
	async #note(bot: string, text: string, hurry: boolean): Promise<boolean> {
		let had = this.#notes.get(bot);
		if (had && had.text === text) return true;
		// No se reescribe a cada tecla.
		if (had?.text && !hurry && Date.now() - had.at < 60_000) return false;
		if (!had) {
			const got = await heart.mind<{ notes: Note[] }>(bot, { kind: 'list' });
			// Este botzcore no lleva memorias, así que no hay nada que quitar.
			if ('refused' in got) return got.refused === 'missing';
			const note = got.said.notes.find((one) => isNote(one.text));
			this.#notes.set(bot, (had = { note, text: note?.text ?? '', at: 0 }));
			if (had.text === text) return true;
		}
		const { note } = had;
		const got = await heart.mind<{ notes: Note[] }>(bot, text ? { kind: 'save', key: note?.key ?? '', revision: note?.revision ?? '', mode: 'reference', text } : { kind: 'remove', key: note!.key, revision: note!.revision });
		if ('refused' in got) {
			// Otro la cambió: se mira de nuevo a la próxima.
			this.#notes.delete(bot);
			return false;
		}
		this.#notes.set(bot, { note: got.said.notes.find((one) => isNote(one.text)), text, at: Date.now() });
		return true;
	}
	/** Se deja la página: lo último que se anotó entra en la memoria sin esperar. */
	#leaving() {
		if (fit.still || fit.phase !== 'ready' || heart.link !== 'open') return;
		for (const { id } of fit.data.team) if (this.#views.has(id) && !this.#tending.has(id)) void this.#remember(id, true).catch(() => undefined);
	}
}

export const agenda = new Agenda();
