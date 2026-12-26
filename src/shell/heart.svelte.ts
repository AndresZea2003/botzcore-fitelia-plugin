import { trailOf, type Pending, type Report, type Trail } from './asked.ts';
import { looksOwed, type AccountPasskey, type AccountSession, type DraftPlace, type Written } from '@botzcore/ui';
import { untrack } from 'svelte';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { shrink } from '../fit/media.ts';
import { places } from './places.svelte.ts';

// Los bots de verdad: los de la persona en botzcore, en la máquina que guarda sus datos. Se habla con ese motor como lo hace la app de
// botzcore, con lo que ella misma reparte para eso (`/client.js`); aquí solo se le da un sitio donde Svelte se entere de cada cambio.
// Cada bot del equipo tiene una conversación propia de Fitelia, que es una sesión suya en botzcore.

/** Un bot, con lo que aquí se lee de él. */
export type Core = { id: string; name: string; created: number; rules: string; look?: string | null; /** En qué máquina contesta, si se le dio una. */ machine?: string | null };
/** Un archivo que un bot señala en lo que dice. */
export type Pointed = { name: string; kind: string; size: number };
export type Said = { id: string; by: 'person' | 'bot'; text: string; at: number; pointed?: Pointed[]; files?: Attached[]; /** Si no lo dijo la persona, sino otro bot. */ sender?: unknown };
/** Un archivo que va con algo que se dice: `preview` es su imagen pequeña, si la tiene. */
export type Attached = { id: string; name: string; kind: string; size: number; preview?: string };
/** Cómo está el navegador de un bot: encendido, apagado, sin activar (así está hasta que la persona se lo da) o por qué no se sabe. */
export type Power = 'on' | 'off' | 'none' | { why: string };
/** La línea con la pantalla de un bot. */
export type Channel = { send(message: string): void; close(): void };
/** Una conversación con un bot. */
export type Talk = {
	bot: string;
	session: string;
	name: string | null;
	/** La máquina en que se contesta aquí: la de la primera vez. */
	machine?: string | null;
	spoken: Said[];
	/** Si ya se sabe lo que se dijo en ella. */
	read: boolean;
	/** Lo que lleva contestado, mientras contesta. */
	replying?: string;
	/** Lo que preguntó a mitad de cada respuesta, y lo que se le contestó. */
	trail?: Trail;
	/** Por qué no contestó la última vez, en palabras de la persona. */
	why?: string;
	/** Lo último que se le dijo, si se quedó sin respuesta y botzcore puede volver a intentarla. */
	owed?: string;
	/** Cuántas veces ha acabado de contestar desde que se le oye. */
	ended: number;
};

type Link = 'reaching' | 'open' | 'away';
type Session = { id: string; bot: string; name: string | null; machine?: string | null };
type Which = 'browser' | 'computer';
/** Un plugin de un entorno: `at` es su enlace. */
type Plugin = { id: string; version: string; at?: string; added?: boolean; on?: boolean };
type Told = { tell: 'sessions'; bot: string; sessions: Session[] } | { tell: 'begun'; session: Session } | { tell: 'chat'; bot: string; session: string; replying: string | null } | { tell: 'mind.report' | 'replied' | 'said' | 'replying' | 'led' | 'earlier' | 'chat.removed' | 'chat.cut'; bot: string; session: string };
/** Una conversación, como la lleva el motor que reparte botzcore. */
type Kept = { spoken: Said[]; replying?: string; report?: Report; activities?: Record<string, Report>; why?: string; /** La pregunta que se quedó sin respuesta sin saberse por qué. */ interrupted?: string; machine?: string; /** Lo primero que se tiene, si aún falta lo de antes. */ older?: string; largest?: number };
interface Engine {
	readonly link: Link;
	readonly why?: string;
	/** Si ahí cada bot tiene dos sitios, su navegador y un mini PC, y hay que decir de cuál se habla. */
	readonly both?: boolean;
	/** Cómo va la instalación de lo que les da pantalla. */
	readonly desktopSetup?: string;
	readonly bots: Core[];
	readonly listed: boolean;
	connect(): Promise<string | undefined>;
	ask(ask: { ask: string; [more: string]: unknown }): Promise<string | undefined>;
	/** Qué idioma habla: lo que uno de antes no entiende, no lo contesta. */
	readonly protocol?: number;
	/** Las conversaciones que se han mirado, por su id, y al día mientras dure la línea. */
	readonly talks: Record<string, Kept>;
	list(bot: string): Promise<string | undefined>;
	lookAt(bot: string, session?: string): Promise<string | undefined>;
	earlier?(bot: string, session?: string): Promise<string | undefined>;
	say(bot: string, text: string, files?: Attached[], session?: string): Promise<string | undefined>;
	hush(bot: string, session?: string): Promise<string | undefined>;
	finish(bot: string, session: string): Promise<string | undefined>;
	/** Lo que se está escribiendo en una conversación, que botzcore guarda. */
	drafted(bot: string, session?: string): Promise<Written>;
	draft(bot: string, text: string | undefined, files: Attached[], session?: string): Promise<string | undefined>;
	written?(bot: string, heard: (written: Written) => void, session?: string): () => void;
	drop(bot: string, file: string): Promise<string | undefined>;
	/** Los archivos que ya están enteros en esta página, por su id: de dónde se ven. */
	readonly wholes: Record<string, string>;
	put(bot: string, file: File, held: (bytes: number) => void): Promise<Attached>;
	bring(bot: string, file: Attached, requested?: boolean): Promise<void>;
	/** Lo que se ve en la pantalla de un bot, en directo. No todas las versiones de botzcore lo dan. */
	watchDesktop?(bot: string, preview: boolean, receive: (data: string | Blob | Uint8Array) => void | Promise<void>, closed: (why?: string) => void, which?: Which): Channel;
	desktopCommand?(bot: string, action: 'status' | 'open' | 'browser', which?: Which): Promise<{ said: { assigned: boolean; running: boolean } } | { refused: string }>;
	/** Lo programado de un bot, y lo que recuerda. No todas las versiones de botzcore lo dan. */
	agenda?(bot: string, change: { kind: string }): Promise<{ said: unknown } | { refused: string }>;
	onAgenda?(heard: (bot: string) => void): () => void;
	mind?(bot: string, change: { kind: string }): Promise<{ said: unknown } | { refused: string }>;
	/** Los plugins de la persona; con `now`, volviendo a leer cada uno de su enlace. No todas las versiones de botzcore lo dan. */
	plugins?(now?: boolean): Promise<{ said: Plugin[] } | { refused: string }>;
	addPlugin?(link: string): Promise<{ said: Plugin[] } | { refused: string }>;
	turnPlugin?(id: string, on: boolean): Promise<{ said: Plugin[] } | { refused: string }>;
	pointed(bot: string, spoken: string, nth: number, at?: number, most?: number, session?: string): Promise<{ bytes: Uint8Array<ArrayBuffer> } | { refused: string }>;
}
interface Engines {
	readonly own: Engine;
	/** El que guarda los datos: el de los bots. */
	readonly data: Engine | undefined;
	/** El motor de una máquina, si se alcanza. */
	of?(id: string): Engine | undefined;
	open(): () => void;
	watch(): unknown;
}
type Client = {
	Engine: new (where: object, means?: { known?: object; heard?: (told: Told) => void; owed?: typeof looksOwed }) => Engine;
	Engines: new (own: Engine, tending?: { listed?: object; far?: Map<string, Engine>; line?: (where: object) => Engine }) => Engines;
	here(at?: string): object;
	unknown(where: object): object;
	self?(): Promise<{ since?: number }>;
	passkeys?(): Promise<AccountPasskey[]>;
	addPasskey?(): Promise<void>;
	removePasskey?(id: string): Promise<void>;
	canMakePasskeys?(): boolean;
	openSessions?(): Promise<AccountSession[]>;
	closeSession?(token: string): Promise<void>;
	closeOthers?(): Promise<void>;
	Stale?: new () => Error;
	declined?: (wrong: unknown) => boolean;
};

function watched<T extends object>(value: T): T {
	const kept = $state(value);
	return kept;
}

/** Por qué algo no se hizo, o un bot no contestó, dicho para la persona. */
export function words(why: string): string {
	const said: Record<string, string> = {
		bodiless: 'Este bot no tiene con qué responder: elige un proveedor en los ajustes de botzcore.',
		brainless: 'En la máquina de este bot falta el programa con el que responde.',
		unlogged: 'El proveedor de este bot no tiene la sesión iniciada: iníciala en los ajustes de botzcore.',
		mute: 'El bot no dio respuesta. Inténtalo de nuevo.',
		offline: 'La máquina de este bot no contesta.',
		busy: 'Aún está respondiendo: espera a que termine, o páralo.',
		updating: 'botzcore se está actualizando. Inténtalo en un momento.',
		provideroffline: 'No se pudo conectar con el proveedor de IA. Revisa tu internet e inténtalo de nuevo.',
		moving: 'La máquina de este bot está cambiando. Inténtalo en un momento.',
		preparing: 'La máquina de este bot se está preparando. Inténtalo en un momento.',
		unsaid: 'Es demasiado largo para decirlo de una vez.',
		unnamed: 'Ponle un nombre, no muy largo.',
		missing: 'Eso ya no está en botzcore.',
		passless: 'El motor de botzcore no tiene pase ahora.',
		denied: 'No tienes permiso para hacer eso aquí.',
		away: 'botzcore no contesta ahora.'
	};
	return said[why] ?? `botzcore no pudo hacerlo (${why}).`;
}

/** Cómo se llama en botzcore la conversación de Fitelia con un bot. */
export const sessionName = 'Fitelia';
/** Y la de un grupo, que cada uno de los suyos tiene la suya. */
export const groupName = (name: string) => `${sessionName}: ${name}`.slice(0, 60);
const ours = (name: string | null) => !!name && (name === sessionName || name.startsWith(`${sessionName}: `));
const key = (bot: string, session: string) => `${bot}/${session}`;
/** Desde qué idioma del motor sabe volver a intentar una respuesta. */
const retries = 31;

/** Una foto del teléfono pesa veinte veces más de lo que hace falta; un gif o un dibujo, como estén. */
async function light(file: File): Promise<File> {
	if (!/^image\/(jpeg|png|webp|heic|avif)$/.test(file.type)) return file;
	const { file: got } = await shrink(file, 1600).catch(() => ({ file }));
	return got instanceof File ? got : new File([got], file.name.replace(/\.\w+$/, '.webp'), { type: got.type });
}

/** Por qué una máquina no da todavía navegador. */
const setups: Record<string, string> = {
	space: 'A esa máquina le falta espacio para instalar el navegador del bot.',
	incompatible: 'Esa máquina no puede darle navegador al bot. Elígele otra en botzcore.'
};

class Heart {
	#engines = $state.raw<Engines>();
	#started?: Promise<void>;
	#talks = new SvelteMap<string, Talk>();
	/** A qué motor se le preguntó: si es otro, se empieza de nuevo. */
	#of?: Engine;
	#asked = new Map<string, Promise<unknown>>();
	#begun?: Session;
	/** De qué bots se saben ya sus conversaciones: antes, no se empieza otra. */
	#listed = new SvelteSet<string>();
	/** De qué bots se quieren las conversaciones: los del equipo, y no todos los de la persona. */
	#wanted = $state.raw<string[]>([]);
	/** Lo que botzcore da a sus apps: aquí, para la cuenta. */
	client = $state.raw<Client>();
	/** Con qué cuenta se entró, si esta versión de botzcore lo dice. */
	account = $state.raw<{ email: string; owner: boolean }>();
	/** Si no se pudo ni empezar. */
	lost = $state(false);

	start() {
		return (this.#started ??= this.#begin().catch(() => ((this.lost = true), (this.#started = undefined))));
	}
	async #begin() {
		const from = (path: string) => import(/* @vite-ignore */ new URL(path, location.origin).href) as Promise<Client>;
		const client = await from('/client.js').catch(() => from('/door/client.js'));
		this.client = client;
		const line = (where: object) => {
			const engine: Engine = new client.Engine(where, { known: watched(client.unknown(where)), heard: (told) => this.#hear(engine, told), owed: looksOwed });
			return engine;
		};
		const engines = new client.Engines(line(client.here()), { listed: watched({ listed: Date.now() }), far: new SvelteMap(), line });
		engines.open();
		this.lost = false;
		$effect.root(() => {
			$effect(() => void engines.watch());
			$effect(() => {
				if (location.hostname.endsWith('.localhost') && engines.own.why === 'unasked' && engines.own.link === 'away') void engines.own.connect();
			});
			$effect(() => {
				const engine = engines.data;
				if (engine !== this.#of) {
					this.#of = engine;
					this.#talks.clear();
					this.#asked.clear();
					this.#listed.clear();
				}
				if (engine?.link !== 'open' || !engine.listed) return void this.#asked.clear();
				for (const bot of this.#wanted) {
					if (this.#asked.has(bot) || !engine.bots.some((one) => one.id === bot)) continue;
					this.#asked.set(bot, engine.list(bot));
				}
			});
		});
		this.#engines = engines;
	}
	/** Los bots de los que se quiere saber qué se dice. */
	follow(bots: string[]) {
		if (bots.join() !== this.#wanted.join()) this.#wanted = bots;
	}

	#hear(engine: Engine, told: Told) {
		if (engine !== this.#engines?.data) return;
		if (told.tell === 'sessions') {
			const there = new Set(told.sessions.map(({ id }) => key(told.bot, id)));
			for (const [at, talk] of this.#talks) if (talk.bot === told.bot && !there.has(at)) this.#talks.delete(at);
			if (!this.#wanted.includes(told.bot)) return;
			for (const one of told.sessions) if (ours(one.name)) this.#keep(engine, one);
			this.#listed.add(told.bot);
			return;
		}
		if (told.tell === 'begun') {
			this.#begun = told.session;
			if (ours(told.session.name)) this.#keep(engine, told.session);
			return;
		}
		if (!('session' in told)) return;
		const talk = this.#talks.get(key(told.bot, told.session));
		if (!talk) return;
		if (told.tell === 'replied' || (told.tell === 'chat' && told.replying == null)) talk.ended++;
		this.#follow(engine, talk);
	}
	/** Se queda con una conversación, y mira lo que hay en ella. */
	#keep(engine: Engine, { id, bot, name, machine }: Session) {
		const at = key(bot, id);
		const there = this.#talks.get(at);
		if (there) Object.assign(there, { name, machine });
		else this.#talks.set(at, watched<Talk>({ bot, session: id, name, machine, spoken: [], read: false, ended: 0 }));
		if (!this.#asked.has(at)) this.#asked.set(at, engine.lookAt(bot, id));
	}
	/**
	 * Lo que pasa en una conversación lo lleva el motor que reparte botzcore. Aquí se queda lo último que se supo, porque él lo olvida
	 * cuando se corta la línea, y lo hablado se puede leer también sin conexión.
	 */
	#follow(engine: Engine, talk: Talk, whole = false) {
		const now = engine.talks[talk.session];
		if (!now) return;
		// El motor puede volver a traer solo lo último: lo de antes se pide, y mientras tanto queda lo que había.
		if (now.older && !whole && engine.earlier) void engine.earlier(talk.bot, talk.session).then((why) => why && why !== 'away' && this.#follow(engine, talk, true));
		else [talk.spoken, talk.read] = [now.spoken, true];
		const last = now.spoken.at(-1);
		talk.replying = now.replying;
		const trail = trailOf(now.activities, now.report);
		if (trail || talk.trail) talk.trail = trail && $state.snapshot(trail);
		talk.why = now.why ? words(now.why) : undefined;
		if (now.machine) talk.machine = now.machine;
		talk.owed = last?.by === 'person' && !last.sender && now.replying === undefined && (now.why || now.interrupted === last.id) && (engine.protocol ?? 0) >= retries ? last.id : undefined;
	}

	get #engine() {
		return this.#engines?.data;
	}
	/** Si se llega a los bots: buscándolos, a mano, o el motor no contesta. */
	get link(): Link {
		if (this.lost) return 'away';
		const engine = this.#engine;
		if (engine?.link === 'open') return engine.listed ? 'open' : 'reaching';
		return !this.#engines || engine?.link === 'reaching' || this.#engines.own.link === 'reaching' ? 'reaching' : 'away';
	}
	/** Todos los bots de la persona en botzcore. */
	get bots(): Core[] {
		return this.#engine?.bots ?? [];
	}
	bot = (id: string) => this.bots.find((one) => one.id === id);
	/** La conversación de Fitelia con un bot: la que se dice o, si no está, la última que hay. */
	talk = (bot: string, session?: string): Talk | undefined => (session ? this.#talks.get(key(bot, session)) : undefined) ?? [...this.#talks.values()].filter((one) => one.bot === bot && one.name === sessionName).sort((a, b) => (a.session < b.session ? 1 : -1))[0];

	/** La de un grupo, que se busca por la suya y por ninguna otra. */
	talkIn = (bot: string, session?: string): Talk | undefined => (session ? this.#talks.get(key(bot, session)) : undefined);

	async #through(does: (engine: Engine) => Promise<string | undefined>) {
		await places.sure;
		const engine = this.#engine;
		if (engine?.link !== 'open') throw new Error(words('away'));
		const refused = await does(engine);
		if (refused) throw new Error(words(refused));
	}
	#do = (ask: { ask: string; [more: string]: unknown }) => this.#through((engine) => engine.ask(ask));
	/** Crea un bot en botzcore, con su cara y sus reglas. Su id. */
	async create(name: string, look: string, rules: string): Promise<string> {
		const before = new Set(this.bots.map((one) => one.id));
		await this.#do({ ask: 'bot.create', name });
		// El motor dice los bots que hay antes de dar por hecho lo que se le pidió; por si acaso, un respiro.
		for (let tries = 0; tries < 40; tries++) {
			const made = this.bots.find((one) => !before.has(one.id) && one.name === name);
			if (made) {
				await this.look(made.id, look);
				if (rules) await this.rule(made.id, rules);
				return made.id;
			}
			await new Promise((done) => setTimeout(done, 50));
		}
		throw new Error(words('missing'));
	}
	rename = (bot: string, name: string) => this.#do({ ask: 'bot.rename', bot, name });
	look = (bot: string, look: string) => this.#do({ ask: 'bot.look', bot, look });
	rule = (bot: string, rules: string) => this.#do({ ask: 'bot.rule', bot, rules });
	/** Lo borra de botzcore. */
	remove = (bot: string) => this.#do({ ask: 'bot.remove', bot });
	#opening = new Map<string, Promise<string>>();
	/** La conversación de Fitelia con un bot, que se empieza si no la hay. */
	converse(bot: string, name = sessionName, session?: string): Promise<string> {
		const which = `${bot}/${name}`;
		const had = this.#opening.get(which);
		if (had) return had;
		const opening = (async () => {
			for (let tries = 0; tries < 50 && !this.#listed.has(bot); tries++) await new Promise((done) => setTimeout(done, 100));
			const there = name === sessionName ? this.talk(bot, session) : this.talkIn(bot, session);
			if (there) return there.session;
			return this.begin(bot, name);
		})().finally(() => this.#opening.delete(which));
		this.#opening.set(which, opening);
		return opening;
	}
	/** Empieza una nueva, aunque haya otra. */
	async begin(bot: string, name = sessionName): Promise<string> {
		this.#begun = undefined;
		await this.#do({ ask: 'session.begin', bot, name });
		const begun = this.#begun as Session | undefined;
		if (begun?.bot !== bot) throw new Error(words('missing'));
		// El motor solo lleva la cuenta de las que se han mirado: hasta entonces no se le dice nada.
		await this.#asked.get(key(bot, begun.id));
		return begun.id;
	}
	/** Le contesta a lo que preguntó, y sigue con lo que estaba. */
	async guide(bot: string, session: string, { turn, id }: Pending, text: string) {
		const engine = this.#engine;
		if (engine?.link !== 'open') throw new Error(words('away'));
		const refused = await engine.ask({ ask: 'chat.guide', bot, session, turn, question: id, text });
		if (refused) throw new Error(refused === 'busy' ? 'Esa pregunta ya se respondió, o ya no la espera.' : words(refused));
	}
	say(bot: string, session: string, text: string, files: Attached[] = []) {
		const talk = this.#talks.get(key(bot, session));
		if (talk) talk.why = undefined;
		return this.#through((engine) => engine.say(bot, text, files, session));
	}
	/** Vuelve a intentar la respuesta que no llegó, sin decirlo otra vez. */
	async again(bot: string, session: string) {
		const talk = this.#talks.get(key(bot, session));
		const last = talk?.spoken.at(-1);
		if (!talk?.owed || talk.owed !== last?.id) return;
		await this.#through(async (engine) => {
			const refused = await engine.ask({ ask: 'chat.retry', bot, session, question: last.id });
			if (refused !== 'stale') return refused;
			// Ya no es lo último: se mira qué hay. Si nadie contestó, se dice de nuevo.
			const wrong = await engine.lookAt(bot, session);
			if (wrong || engine.talks[session]?.spoken.at(-1)?.by !== 'person') return wrong;
			return engine.say(bot, last.text, last.files, session);
		});
	}
	stop = (bot: string, session: string) => this.#through((engine) => engine.hush(bot, session));
	/** La quita: botzcore la guarda treinta días en su papelera. */
	end = (bot: string, session: string) => this.#through((engine) => engine.finish(bot, session));

	// La agenda de botzcore y lo que recuerda cada bot. Quien las lleva es fit/agenda.svelte.ts.
	/** Si esta versión de botzcore las tiene. */
	get hasAgenda(): boolean {
		return typeof this.#engine?.agenda === 'function';
	}
	async #answer<T>(what: 'agenda' | 'mind', bot: string, change: { kind: string }): Promise<{ said: T } | { refused: string }> {
		await places.sure;
		const engine = this.#engine;
		if (engine?.link !== 'open') return { refused: 'away' };
		return ((await engine[what]?.(bot, change)) ?? { refused: 'missing' }) as { said: T } | { refused: string };
	}
	agenda = <T>(bot: string, change: { kind: string; [more: string]: unknown }) => this.#answer<T>('agenda', bot, change);
	mind = <T>(bot: string, change: { kind: string; [more: string]: unknown }) => this.#answer<T>('mind', bot, change);
	/** Avisa cuando cambia la agenda de un bot, sea cual sea el motor. */
	onAgenda(heard: (bot: string) => void): () => void {
		return $effect.root(() => {
			$effect(() => this.#engine?.onAgenda?.(heard));
		});
	}
	/** Quién está aquí, en unas letras: en los datos no va su correo. */
	get me(): string {
		let sum = 0x811c9dc5;
		for (const one of this.account?.email.toLowerCase() ?? '') sum = Math.imul(sum ^ one.codePointAt(0)!, 0x01000193) >>> 0;
		return sum.toString(36);
	}
	/** Lo que dice un mensaje de otra conversación de botzcore: la mira entera. */
	async lookup(bot: string, session: string, id: string): Promise<string | undefined> {
		await this.#through((engine) => engine.lookAt(bot, session));
		return this.#engine?.talks[session]?.spoken.find((one) => one.id === id)?.text;
	}

	/** Qué versión hay de un plugin. Con `now`, la de su enlace en este momento. */
	async versionOf(id: string, now: boolean): Promise<string | undefined> {
		const engine = this.#engine;
		if (engine?.link !== 'open') throw new Error(words('away'));
		if (!engine.plugins) throw new Error('Tu botzcore no sabe buscar versiones desde aquí. Hazlo en sus Ajustes, en Plugins.');
		const got = await engine.plugins(now);
		if ('refused' in got) throw new Error(words(got.refused));
		return got.said.find((one) => one.id === id)?.version;
	}

	/** De qué enlace es un plugin, para ponerlo también en otro entorno. */
	async linkOf(id: string): Promise<string | undefined> {
		const engine = this.#engine;
		const got = engine?.link === 'open' ? await engine.plugins?.(false).catch(() => undefined) : undefined;
		return got && 'said' in got ? got.said.find((one) => one.id === id)?.at : undefined;
	}
	/**
	 * Mira si un plugin está puesto en el entorno en que está ahora el navegador, que puede no ser el de esta página: con motores nuevos. Con
	 * `link`, lo pone si no lo está. `denied`: esa persona no puede usar ahí los plugins.
	 */
	async plugged(id: string, link?: string): Promise<'on' | 'off' | 'away' | 'denied'> {
		const client = this.client;
		if (!client) return 'away';
		const engines = new client.Engines(new client.Engine(client.here()));
		const close = engines.open();
		try {
			for (const until = Date.now() + 12_000; Date.now() < until && engines.data?.link !== 'open'; ) await new Promise((done) => setTimeout(done, 250));
			const engine = engines.data;
			if (engine?.link !== 'open') return 'away';
			// Un botzcore que no lo sabe decir: se abre, y él dirá.
			if (!engine.plugins) return 'on';
			let got = await engine.plugins(false);
			const there = () => ('said' in got ? got.said.find((one) => one.id === id) : undefined);
			if (link && 'said' in got && !there()?.on) {
				const had = there();
				if ((!had || had.added === false) && engine.addPlugin) got = await engine.addPlugin(link);
				if (engine.turnPlugin) got = await engine.turnPlugin(id, true);
			}
			if ('refused' in got) return got.refused === 'denied' ? 'denied' : link ? 'off' : 'away';
			return there()?.on ? 'on' : 'off';
		} catch {
			return 'away';
		} finally {
			close();
		}
	}

	/** Pregunta con qué cuenta se entró. */
	async who() {
		const answer = await fetch('/door/account', { cache: 'no-store', headers: { accept: 'application/json' } }).catch(() => undefined);
		const told = answer?.ok ? ((await answer.json().catch(() => undefined)) as { email?: string; owner?: boolean } | undefined) : undefined;
		if (told?.email) this.account = { email: told.email, owner: !!told.owner };
	}

	/** Lo escrito en un chat que aún no tiene conversación en botzcore: pasa a ella en cuanto la haya. */
	readonly #loose = new Map<string, { text: string; files: Attached[] }>();
	/**
	 * Dónde se guarda lo que se está escribiendo en un chat, con sus archivos: en su conversación de botzcore, así que sigue ahí al volver,
	 * también desde otro aparato. Antes de haberla, solo aquí. Nada, mientras no se sabe si la hay o botzcore no contesta.
	 */
	writing(chat: string, bot: string, session?: string): DraftPlace | undefined {
		const at = this.#engine;
		if (at?.link !== 'open' || !this.#listed.has(bot)) return;
		const engine = () => this.#engine ?? at;
		const left = session && this.#loose.get(chat);
		if (left) this.#loose.delete(chat);
		if (left && (left.text || left.files.length)) void engine().draft(bot, left.text, left.files, session);
		return {
			key: chat,
			longest: 8000,
			largest: session ? at.talks[session]?.largest : undefined,
			carrier: {
				put: async (file, held) => {
					const small = await light(file);
					return engine().put(bot, small, (bytes) => held((bytes / Math.max(1, small.size)) * file.size)).catch(() => {
						throw new Error('No se pudo adjuntar');
					});
				},
				drop: (id) => engine().drop(bot, id),
				bring: (file) => engine().bring(bot, file, true),
				whole: (id) => engine().wholes[id],
				drafted: async () => (session ? engine().drafted(bot, session) : { text: '', files: [] }),
				draft: async (text, files) => (session ? engine().draft(bot, text, files, session) : this.#loose.set(chat, { text, files })),
				written: (heard) => (session && at.written?.(bot, heard, session)) || (() => undefined)
			}
		};
	}
	/** De dónde se ve entero un archivo de lo dicho, si ya está aquí. */
	whole = (id: string): string | undefined => this.#engine?.wholes[id];
	/** Lo trae. */
	bring = async (bot: string, file: Attached): Promise<void> => {
		const engine = this.#engine;
		if (engine?.link !== 'open') throw new Error(words('away'));
		await engine.bring(bot, file, true);
	};

	/** La máquina que tiene el navegador de un bot: aquella en que contesta en esa conversación, que no siempre es la que guarda los datos. */
	machineOf = (bot: string, session?: string): string | undefined => (session ? this.#talks.get(key(bot, session))?.machine : undefined) ?? this.bot(bot)?.machine ?? undefined;
	#seat(machine?: string): Engine | undefined {
		return machine && this.#engines?.of ? this.#engines.of(machine) : this.#engine;
	}
	/** Si la máquina en que contesta sabe enseñar su pantalla. */
	watches = (machine?: string): boolean => typeof (this.#seat(machine) ?? this.#engine)?.watchDesktop === 'function';
	/**
	 * Por dónde se llega a esa pantalla, en una palabra que solo cambia cuando cambia eso. La lista de bots se renueva cada poco: quien la
	 * mira se guía por esto, y no la vuelve a abrir cada vez. Vacía, si ahora no se llega.
	 */
	wayTo(machine?: string): string {
		const engine = this.#seat(machine);
		if (this.link !== 'open' || !this.watches(machine)) return '';
		return `${machine ?? 'suya'} ${engine?.link ?? 'away'}${engine?.both ? ' navegador' : ''}`;
	}
	/** Se pone a mirar la pantalla de un bot. No se entera de lo que cambie en los motores: si la línea se corta, avisa ella. */
	screen(bot: string, machine: string | undefined, receive: (data: string | Blob) => void | Promise<void>, closed: () => void): Channel | undefined {
		return untrack(() => {
			const engine = this.#seat(machine);
			if (!engine?.watchDesktop || engine.link !== 'open') return;
			return engine.watchDesktop(bot, false, (data) => (data instanceof Uint8Array ? undefined : receive(data)), closed, engine.both ? 'browser' : undefined);
		});
	}
	/** Cómo está el navegador de un bot. Con `open`, se lo da y lo enciende: solo cuando la persona lo pide. */
	async power(bot: string, machine?: string, open = false): Promise<Power> {
		const engine = this.#seat(machine);
		if (engine?.link !== 'open') return { why: 'La máquina en que contesta este bot está sin conexión: enciéndela, o elígele otra en botzcore.' };
		if (engine.desktopSetup && engine.desktopSetup !== 'ready') return { why: setups[engine.desktopSetup] ?? 'Su navegador se está instalando en esa máquina. Espera unos minutos.' };
		const answer = await engine.desktopCommand?.(bot, open ? 'open' : 'status', engine.both ? 'browser' : undefined).catch(() => undefined);
		if (!answer) return { why: 'Esa máquina no da navegador a los bots. Actualiza botzcore en ella.' };
		if ('refused' in answer) return { why: answer.refused === 'busy' ? 'El bot está con otra cosa: espera a que termine y vuelve a intentarlo.' : words(answer.refused) };
		return answer.said.running ? 'on' : answer.said.assigned ? 'off' : 'none';
	}

	/** Un archivo que un bot señaló, traído de la máquina en que está. */
	async fetch(bot: string, session: string, spoken: string, nth: number, file: Pointed): Promise<Blob> {
		const engine = this.#engine;
		if (engine?.link !== 'open') throw new Error(words('away'));
		const parts: Uint8Array<ArrayBuffer>[] = [];
		for (let at = 0; at < file.size; ) {
			const got = await engine.pointed(bot, spoken, nth, at, 512 * 1024, session);
			if ('refused' in got) throw new Error(words(got.refused));
			if (!got.bytes.length) break;
			parts.push(got.bytes);
			at += got.bytes.length;
		}
		return new Blob(parts, { type: file.kind });
	}
}

export const heart = new Heart();
