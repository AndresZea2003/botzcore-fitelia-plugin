// Un motor de mentira con la misma forma que el que reparte botzcore en /client.js. Lo que contestan estos bots está escrito aquí.
type Bot = { id: string; name: string; created: number; rules: string; look?: string | null; machine?: string | null };
type Attached = { id: string; name: string; kind: string; size: number };
type Said = { id: string; by: 'person' | 'bot'; text: string; at: number; files?: Attached[] };
type Known = { link: string; why?: string; bots: Bot[]; listed: boolean };
type Session = { id: string; bot: string; name: string | null; spoken: Said[] };
// Los bots y lo hablado son de cada entorno: el que haya al conectarse, que es lo que hace una línea de verdad.
let at = 'e-personal';
const read = <T>(name: string, or: T): T => JSON.parse(localStorage.getItem(`arnes:${at}:${name}`) ?? 'null') ?? or;
const write = (name: string, value: unknown) => localStorage.setItem(`arnes:${at}:${name}`, JSON.stringify(value));
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
// `motor`: fuera, callado o lento; y para el navegador de los bots: otra (contestan en otra máquina, con navegador y mini PC), sola (en otra
// que está apagada), instalando (la suya aún lo instala) y ocupado (no se puede encender ahora).
const mode = () => sessionStorage.motor ?? '';
/** Los bots a los que la persona les dio su navegador. Ninguno, hasta que lo hace: así es en botzcore. */
const assigned = () => read<string[]>('navegadores', []);

export const here = () => ({ at: 'aqui' });
export const unknown = (): Known => ({ link: 'reaching', bots: [], listed: false });

const block = (what: unknown) => `\n\n\`\`\`fitelia\n${JSON.stringify(what)}\n\`\`\``;
function answer(said: string, bot: Bot, files: Attached[], bots: Bot[]): string {
	// No oye de verdad: lo que «dice» una nota de voz lo pone quien prueba, en `sessionStorage.dicho`.
	if (said.includes('es una nota de voz, que va adjunta: óyela')) {
		const heard = sessionStorage.dicho ?? '¿Qué me toca hoy?';
		if (heard === 'nada') return 'No pude oír tu nota. ¿Me lo escribes?';
		return `${/duele/.test(heard) ? 'Para ahí, y que te lo vea un médico.' : 'Hoy toca pierna, unos 35 minutos.'}${block([{ oido: heard }, ...(/rutina|duele/.test(heard) ? [{ hace: 'meta', texto: 'Entrenar tres veces' }] : [])])}`;
	}
	const words = said.split('\n')[0].toLowerCase();
	// Como los de botzcore: sin navegador, lo piden con esa línea al final, y solo se enteran de que lo tienen cuando se les dice.
	if (/\babre\b|página|navegador/.test(words) && (!said.includes('Hablas en un grupo') || bot.id === 'bot-rayo')) {
		if (!assigned().includes(bot.id)) return 'Para abrir esa página necesito mi navegador.\n\n<!--botz:desktop-->';
		pages.add(bot.id);
		return said.includes('Continúa la tarea pendiente') ? 'Ya abrí la página que me pediste.' : 'Ya la abrí. Mírala en mi pantalla.';
	}
	if (said.includes('Esto es una llamada')) {
		if (said.includes('suena a algo para un profesional')) return 'Para ahí. Lo mejor es que te vea un médico.';
		const doing = said.match(/Ahora mismo está entrenando «(.+?)», ejercicio (\d+) de (\d+): (.+?), (\d+) de (\d+) series/);
		return doing ? `Vas en ${doing[4].toLowerCase()}, con ${doing[5]} de ${doing[6]} series. Respira y baja despacio.` : 'Te escucho. Hoy podemos ir suave, media hora es suficiente.';
	}
	if (said.includes('Hablas en un grupo')) {
		if (said.includes('contesta solo: PASO') && !words.includes('todos') && bot.id === 'bot-canela' && !words.includes('comer')) return 'PASO';
		const other = bots.find((one) => one.id !== bot.id && said.includes(`- ${one.name} (`)) ?? bots.find((one) => one.id === 'bot-canela');
		if (words.includes('comer') && bot.id === 'bot-rayo' && other) return `De entreno, hoy toca pierna. De comer sabe más @${other.name}.`;
		return bot.id === 'bot-canela' ? 'Yo pondría algo con proteína una hora después.' : 'Hoy toca pierna, unos 35 minutos.';
	}
	if (said.includes('lo dejó programado')) return 'Aquí está lo que dejaste programado: vas bien, sigue con lo de hoy.';
	if (files.length) return files.some((one) => one.kind.startsWith('image/')) ? 'Recibí tu foto. (Respuesta de prueba: este bot no la mira de verdad).' : 'Recibí tu audio. (Respuesta de prueba: este bot no lo oye de verdad).';
	if (said.includes('suena a algo para un profesional')) return 'Lo siento, eso suena incómodo. Mejor para por hoy y que te vea un médico. Aquí sigo cuando quieras.';
	if (said.includes('Ejercicios que Fitelia sabe')) {
		const id = said.match(/^([0-9a-f-]{8}) «/m)?.[1];
		if (/plan|rutina|sem|cambi|cort/.test(words)) return `Te armé algo **corto y completo**. Descansa un minuto entre series.${block([{ hace: 'rutina', ...(id && { cambia: id }), nombre: 'Todo el cuerpo', dias: ['lunes', 'jueves'], ejercicios: [{ ejercicio: 'Sentadilla', series: 3, repeticiones: 12, descanso: 60 }, { ejercicio: 'Flexiones', series: 3, repeticiones: 8, descanso: 60 }, { ejercicio: 'Plancha', series: 3, segundos: 30, descanso: 45 }] }])}`;
		return 'Vas bien. ¿Quieres que te arme un plan para esta semana?';
	}
	if (/Todavía no ha anotado comidas|Lo último que comió/.test(said)) return `Una idea fácil: arroz con pollo y ensalada.${block([{ hace: 'comida', cual: 'cena', texto: 'Arroz con pollo y ensalada', partes: ['harina', 'proteina', 'verdura'], calorias: 480, proteina: 34 }])}`;
	return `Empecemos con algo pequeño.${block([{ hace: 'habito', nombre: 'Acostarme antes de las 11', cuanto: 1, unidad: 'vez', dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'] }])}`;
}

/** Los que ya abrieron algo en su navegador: hasta entonces está en blanco. */
const pages = new Set<string>();

export class Engine {
	readonly far: boolean;
	get both() { return this.far; }
	get desktopSetup() { return mode() === 'instalando' ? 'installing' : 'ready'; }
	known: Known;
	heard: (told: Record<string, unknown>) => void;
	#stops = new Set<string>();
	/** El que solo mira qué plugins hay en un entorno: no es el de esta página. */
	#quiet: boolean;
	readonly wholes: Record<string, string> = {};
	async put(_: string, file: File, held: (bytes: number) => void): Promise<Attached> {
		if (sessionStorage.roto) throw new Error('De prueba: no llega.');
		for (const part of [0.3, 0.7, 1]) await wait(120), held(Math.round(file.size * part));
		const id = crypto.randomUUID();
		this.wholes[id] = URL.createObjectURL(file);
		return { id, name: file.name, kind: file.type || 'application/octet-stream', size: file.size };
	}
	async bring(_: string, file: Attached) {
		if (!this.wholes[file.id]) throw new Error('De prueba: solo dura lo que dure la página.');
	}
	/** `sessionStorage.hay` es la versión que habría en el enlace; «vieja», una versión de botzcore que no sabe mirarlo. */
	get plugins() {
		return sessionStorage.hay === 'vieja' ? undefined : async (now?: boolean) => (await wait(now ? 700 : 60), this.#plugged());
	}
	#added = false;
	async #plugged(pon = false) {
		const there = await (await fetch('/arnes/plugins', { method: 'POST', body: JSON.stringify(pon ? { pon: 'si' } : {}) })).json();
		if (there.denied) return { refused: 'denied' };
		const one = { id: 'fitelia', at: 'https://ejemplo.test/fitelia', added: true, on: there.on, version: sessionStorage.hay || (await (await fetch('/plugin.json')).json()).version };
		return { said: there.on || this.#added ? [one] : [] };
	}
	async addPlugin(link: string) {
		await wait(150);
		if (link !== 'https://ejemplo.test/fitelia') return { refused: 'missing' };
		this.#added = true;
		return this.#plugged();
	}
	async turnPlugin() { return this.#added ? this.#plugged(true) : { refused: 'missing' }; }
	async pointed() { return { refused: 'missing' }; }

	// La pantalla de un bot: una página dibujada aquí, donde se ve por dónde anda la mano y lo que se teclea.
	#lit = new Set<string>();
	/** Si se le pregunta a la máquina que es, y diciendo cuál de sus dos sitios donde los hay. */
	#right = (which?: string) => this.far === (mode() === 'otra') && (!this.both || which === 'browser');
	async desktopCommand(bot: string, action: 'status' | 'open' | 'browser', which?: string) {
		(globalThis as any).mandado = [...((globalThis as any).mandado ?? []).slice(-60), { bot, action, which, far: this.far }];
		await wait(200);
		if (!this.#right(which)) return { refused: 'missing' };
		if (action === 'open') {
			await wait(900);
			if (mode() === 'ocupado') return { refused: 'busy' };
			write('navegadores', [...new Set([...assigned(), bot])]);
			this.#lit.add(bot);
		}
		return { said: { assigned: assigned().includes(bot), running: this.#lit.has(bot) } };
	}
	watchDesktop(bot: string, _: boolean, receive: (data: string | Blob) => void | Promise<void>, closed: () => void, which?: string) {
		(globalThis as any).abiertas = ((globalThis as any).abiertas ?? 0) + 1;
		if (!this.#right(which) || !this.#lit.has(bot)) return void wait(50).then(closed), { send: () => undefined, close: () => undefined };
		const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
		const pen = canvas.getContext('2d')!;
		let [over, manual, x, y, typed] = [false, false, 640, 400, ''];
		const url = () => (pages.has(bot) ? 'https://ejemplo.com/' : 'about:blank');
		const tell = () => void receive(JSON.stringify({ url: url(), width: 1280, height: 800, online: true, busy: false, manual: false, paused: false, native: true, keys: true }));
		tell();
		(globalThis as any).cortar = () => ((over = true), closed());
		void (async () => {
			for (let was = url(); !over; ) {
				if (was !== url()) (was = url()), tell();
				pen.fillStyle = '#eef1f4'; pen.fillRect(0, 0, 1280, 800);
				pen.fillStyle = '#26323d'; pen.fillRect(0, 0, 1280, 56);
				pen.fillStyle = '#fff'; pen.font = '24px sans-serif'; pen.fillText('Pantalla de prueba', 24, 36);
				pen.fillStyle = '#26323d'; pen.fillText(new Date().toLocaleTimeString('es'), 24, 110); pen.fillText(manual ? `La manejas tú: ${typed}` : 'La lleva el bot', 24, 150);
				pen.fillStyle = '#d0402b'; pen.beginPath(); pen.arc(x, y, 12, 0, 7); pen.fill();
				const shot = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.8));
				if (over) break;
				if (shot) await receive(shot);
				await wait(200);
			}
		})();
		return {
			send: (message: string) => {
				if (message === 'release') return (manual = false), tell();
				if (message === 'alive') return;
				const told = message === 'take' ? { op: 'take' } : JSON.parse(message);
				(globalThis as any).pantalla = [...((globalThis as any).pantalla ?? []).slice(-40), told];
				if (told.op === 'take') void wait(250).then(() => ((manual = true), receive(JSON.stringify({ control: 'granted' }))));
				if (typeof told.x === 'number') [x, y] = [told.x, told.y];
				if (typeof told.text === 'string') typed += told.text;
				if (typeof told.key === 'string' && told.key.length === 1 && told.op !== 'take' && told.op !== 'keyup' && told.down !== false) typed += told.key;
			},
			close: () => ((over = true), void closed)
		};
	}
	constructor(where: { at?: string }, { known = unknown(), heard }: { known?: Known; heard?: (told: Record<string, unknown>) => void } = {}) {
		this.#quiet = !heard;
		this.far = where.at === 'otra';
		[this.known, this.heard] = [known, heard ?? (() => undefined)];
		void this.connect();
		// Como botzcore: la lista de bots se renueva entera cada pocos segundos, aunque diga lo mismo.
		setInterval(() => (this.known.bots = structuredClone(read<Bot[]>('bots', []).map((one) => ({ ...one, machine: this.known.bots.find((it) => it.id === one.id)?.machine ?? null })))), 2000);
	}
	get link() { return this.known.link; }
	get why() { return this.known.why; }
	get bots() { return this.known.bots; }
	get listed() { return this.known.listed; }
	async connect() {
		this.known.link = 'reaching';
		await wait(mode() === 'lento' ? 5000 : 120);
		if (mode() === 'fuera') return void (this.known.link = 'away');
		const there = await (await fetch('/arnes/plugins')).json();
		if (there.away) return void (this.known.link = 'away');
		if (!this.#quiet) at = there.at;
		this.known.bots = read<Bot[]>('bots', []).map((one) => ({ ...one, machine: mode() === 'otra' || mode() === 'sola' ? 'otra' : null }));
		this.known.listed = true;
		this.known.link = 'open';
	}
	#save(bots: Bot[]) {
		write('bots', bots);
		this.known.bots = bots;
	}
	async ask(ask: { ask: string; [more: string]: any }): Promise<string | undefined> {
		await wait(30);
		if (this.known.link !== 'open') return 'offline';
		const sessions = read<Session[]>('sesiones', []);
		const bots = read<Bot[]>('bots', []);
		const one = sessions.find((it) => it.id === ask.session);
		if (ask.ask === 'bot.create') this.#save([...bots, { id: crypto.randomUUID(), name: ask.name, created: Date.now(), rules: '', look: null }]);
		else if (ask.ask === 'bot.look') this.#save(bots.map((it) => (it.id === ask.bot ? { ...it, look: ask.look } : it)));
		else if (ask.ask === 'bot.rule') this.#save(bots.map((it) => (it.id === ask.bot ? { ...it, rules: ask.rules } : it)));
		else if (ask.ask === 'bot.rename') this.#save(bots.map((it) => (it.id === ask.bot ? { ...it, name: ask.name } : it)));
		else if (ask.ask === 'bot.remove') this.#save(bots.filter((it) => it.id !== ask.bot));
		else if (ask.ask === 'session.list') this.heard({ tell: 'sessions', bot: ask.bot, sessions: sessions.filter((it) => it.bot === ask.bot).map(({ spoken: _, ...it }) => it) });
		else if (ask.ask === 'session.begin') {
			const made: Session = { id: `${Date.now()}${Math.random().toString().slice(2, 6)}`, bot: ask.bot, name: ask.name, spoken: [] };
			write('sesiones', [...sessions, made]);
			this.heard({ tell: 'begun', session: { id: made.id, bot: made.bot, name: made.name } });
		} else if (ask.ask === 'session.remove') {
			write('sesiones', sessions.filter((it) => it.id !== ask.session));
			this.heard({ tell: 'sessions', bot: ask.bot, sessions: sessions.filter((it) => it.bot === ask.bot && it.id !== ask.session).map(({ spoken: _, ...it }) => it) });
		} else if (ask.ask === 'chat.look') this.heard({ tell: 'chat', bot: ask.bot, session: ask.session, spoken: one?.spoken ?? [], replying: null });
		else if (ask.ask === 'chat.stop') this.#stops.add(ask.session);
		else if (ask.ask === 'chat.say') {
			if (!one) return 'missing';
			void this.#talk(ask.bot, ask.session, ask.text, ask.files ?? []);
		} else return 'missing';
	}
	async #talk(bot: string, session: string, text: string, files: Attached[]) {
		const add = (by: 'person' | 'bot', text: string, files: Attached[] = []) => {
			const spoken: Said = { id: crypto.randomUUID(), by, text, at: Date.now(), ...(files.length && { files }) };
			write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === session ? { ...it, spoken: [...it.spoken, spoken] } : it)));
			this.heard({ tell: 'said', bot, session, spoken });
		};
		add('person', text, files);
		this.heard({ tell: 'replying', bot, session, text: '' });
		await wait(1100);
		if (mode() === 'callado') return this.heard({ tell: 'replied', bot, session, why: 'bodiless' });
		const whole = answer(text, this.known.bots.find((one) => one.id === bot)!, files, this.known.bots);
		for (let at = 6; at < whole.length + 6; at += 6) {
			if (this.#stops.delete(session)) break;
			this.heard({ tell: 'replying', bot, session, text: whole.slice(0, at) });
			await wait(28);
		}
		add('bot', whole);
		this.heard({ tell: 'replied', bot, session, why: null });
	}
}
export class Engines {
	#other?: Engine;
	constructor(readonly own: Engine, { line }: { line?: (where: object) => Engine } = {}) {
		if (mode() === 'otra') this.#other = line?.({ at: 'otra' });
	}
	of(id: string) { return id === 'otra' ? this.#other : undefined; }
	get data() { return this.own; }
	open() { return () => undefined; }
	watch() {}
}

// La cuenta, también de mentira.
export const self = async () => ({ since: Date.UTC(2026, 2, 4) });
export const canMakePasskeys = () => false;
export const passkeys = async () => [];
export const openSessions = async () => [];
