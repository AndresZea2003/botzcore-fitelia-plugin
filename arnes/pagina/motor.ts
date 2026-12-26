// Un motor de mentira con la misma forma que el que reparte botzcore en /client.js. Lo que contestan estos bots está escrito aquí.
type Bot = { id: string; name: string; created: number; rules: string; look?: string | null; machine?: string | null };
type Attached = { id: string; name: string; kind: string; size: number };
type Said = { id: string; by: 'person' | 'bot'; text: string; at: number; files?: Attached[] };
/** Lo que un bot pregunta a mitad de lo que hace, como lo cuenta botzcore. */
type Report = { question: string; dialogue: { turn: string; waiting: boolean; closed: boolean; entries: { id: string; prompt: string | null; answer: string | null; after?: number }[] } };
type Talk = { report?: Report; activities?: Record<string, Report>; spoken: Said[]; replying?: string; why?: string; interrupted?: string; older?: string };
type Known = { link: string; why?: string; bots: Bot[]; listed: boolean; talks: Record<string, Talk>; wholes: Record<string, string> };
/** `fallo` es por qué no se contestó lo último: botzcore lo recuerda también al volver a abrir. */
type Session = { report?: Report; activities?: Record<string, Report>; id: string; bot: string; name: string | null; spoken: Said[]; fallo?: string };
type Draft = { text: string; files: Attached[] };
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
export const unknown = (): Known => ({ link: 'reaching', bots: [], listed: false, talks: {}, wholes: {} });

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

// La agenda y la memoria de cada bot, con las reglas de botzcore (engine/src/bots/agenda.rs): versiones que caducan, trabajos con y sin
// navegador, y una papelera que se lleva lo programado. `sessionStorage.agenda`: sin (un botzcore anterior), missing (la tiene, pero no se la
// da a esta app: así contesta el de verdad fuera de botzcore.com), elsewhere o denied (no la da),
// falla (acepta mirar pero no cambiar) silencio (lo hecho se calla) y tarde (el mensaje llega 3 s antes de que se anote). `ahora(id)`, en la consola, adelanta uno: le toca ya.
const day = 86_400_000;
const pending = (one: Trabajo) => ['active', 'paused', 'running'].includes(one.phase);
type Trabajo = { id: string; bot: string; session: string; desktop: boolean; plan: any; phase: string; anchor: null; recipient?: string; due: number | null; checked: number | null; status: string; message: string | null; version: string; collected: boolean; digest: boolean; saved: boolean; texto?: string };
const jobs = () => read<Trabajo[]>('agenda', []);
/** La que viene después de una hora, y cuál fue la última. */
function window_(plan: any, now: number): [number, number | null] {
	const step = plan.rhythm === 'daily' ? day : plan.rhythm === 'weekly' ? 7 * day : plan.rhythm === 'interval' ? plan.minutes * 60_000 : 0;
	if (!step) return [plan.at, null];
	const last = plan.at + Math.floor(Math.max(0, now - plan.at) / step) * step;
	return [last, last + step];
}

export class Engine {
	readonly far: boolean;
	get both() { return this.far; }
	get desktopSetup() { return mode() === 'instalando' ? 'installing' : 'ready'; }
	known: Known;
	heard: (told: Record<string, unknown>) => void;
	#stops = new Set<string>();
	/** El que solo mira qué plugins hay en un entorno: no es el de esta página. */
	#quiet: boolean;
	get wholes() { return this.known.wholes; }
	get talks() { return this.known.talks; }
	/** `sessionStorage.idioma`: el de un botzcore anterior, que no sabe volver a intentar (menos de 31). */
	get protocol() { return Number(sessionStorage.idioma ?? 42); }
	list(bot: string) { return this.ask({ ask: 'session.list', bot }); }
	lookAt(bot: string, session?: string) { return this.ask({ ask: 'chat.look', bot, session }); }
	/** Lo anterior a lo que hay, como lo da botzcore cuando solo trajo lo último. */
	async earlier(bot: string, session: string) {
		const before = this.talks[session]?.older;
		if (!before) return;
		await wait(150);
		const all = read<Session[]>('sesiones', []).find((it) => it.id === session)?.spoken ?? [];
		const at = all.findIndex((it) => it.id === before);
		this.#tell({ tell: 'earlier', bot, session, before, spoken: all.slice(Math.max(0, at - 2), at), older: at > 2 ? all[at - 2].id : undefined });
	}
	say(bot: string, text: string, files: Attached[] = [], session?: string) { return this.ask({ ask: 'chat.say', bot, session, text, files }); }
	hush(bot: string, session?: string) { return this.ask({ ask: 'chat.stop', bot, session }); }
	finish(bot: string, session: string) { return this.ask({ ask: 'session.remove', bot, session }); }
	async drafted(_: string, session?: string): Promise<Draft> { return await wait(60), read<Record<string, Draft>>('borradores', {})[session!] ?? { text: '', files: [] }; }
	async draft(_: string, text: string, files: Attached[], session?: string) {
		const { [session!]: __, ...rest } = read<Record<string, Draft>>('borradores', {});
		write('borradores', text || files.length ? { ...rest, [session!]: { text, files } } : rest);
		return undefined;
	}
	#written = new Map<string, (written: Draft) => void>();
	written(_: string, heard: (written: Draft) => void, session?: string) { return this.#written.set(session!, heard), () => void this.#written.delete(session!); }
	async drop() { (globalThis as any).soltados = ((globalThis as any).soltados ?? 0) + 1; return undefined; }
	/** Lo apunta antes de contarlo, como el motor de verdad: es él quien lleva las conversaciones, y las olvida si se corta la línea. */
	#tell(told: Record<string, any>) {
		const talk = this.talks[told.session];
		if (told.tell === 'chat') this.talks[told.session] = { report: told.live_activity ?? undefined, activities: told.activities, spoken: told.spoken, replying: told.replying ?? undefined, why: told.why, interrupted: told.interrupted, older: told.older };
		if (talk && told.tell === 'earlier') (talk.spoken = [...told.spoken, ...talk.spoken]), (talk.older = told.older);
		if (talk && told.tell === 'said') {
			talk.spoken.push(told.spoken), (talk.why = undefined);
			// Lo de un turno acabado va con el mensaje con que terminó.
			if (told.spoken.by === 'bot' && talk.report) (talk.activities = { ...talk.activities, [told.spoken.id]: talk.report }), (talk.report = undefined);
		}
		if (talk && told.tell === 'chat.removed') talk.spoken = talk.spoken.filter((one) => !told.messages.includes(one.id));
		if (talk && told.tell === 'mind.report') talk.report = told.report;
		if (talk && told.tell === 'replying') (talk.replying = told.text), (talk.why = talk.interrupted = undefined);
		if (talk && told.tell === 'replied') (talk.replying = undefined), (talk.why = told.why ?? undefined);
		this.heard(told);
	}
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
	#agendas = new Set<(bot: string) => void>();
	onAgenda(heard: (bot: string) => void) { return this.#agendas.add(heard), () => void this.#agendas.delete(heard); }
	#tellAgenda(bot: string) { for (const heard of this.#agendas) heard(bot); }
	get agenda() { return sessionStorage.agenda === 'sin' ? undefined : (bot: string, change: any) => this.#agenda(bot, change); }
	async #agenda(bot: string, change: any): Promise<{ said: unknown } | { refused: string }> {
		(globalThis as any).pedido = [...((globalThis as any).pedido ?? []).slice(-200), { bot, ...change }];
		await wait(60);
		const why = sessionStorage.agenda;
		if (why === 'missing' || why === 'elsewhere' || why === 'denied') return { refused: why };
		if (why === 'falla' && change.kind !== 'list') return { refused: 'busy' };
		const desktop = assigned().includes(bot);
		let all = jobs();
		const view = (results: string[] = []) => ({ said: { desktop, prefs: { mode: 'requested', zone: 'America/Bogota', silence: why === 'silencio', quiet: 1320, awake: 420 }, entries: jobs().filter((one) => one.bot === bot).map(({ bot: _, texto: __, ...one }) => one), results } });
		if (change.kind === 'list') return view();
		const one = change.version ? all.find((it) => it.bot === bot && it.version === change.version) : undefined;
		if (change.version && !one) return { refused: 'stale' };
		if (change.kind === 'results') return view(one!.texto ? [`Hoy\n${one!.texto}`] : []);
		const now = Date.now();
		if (change.kind === 'save' || change.kind === 'desktop') {
			const plan = change.plan;
			if (!read<Session[]>('sesiones', []).some((it) => it.id === change.session && it.bot === bot)) return { refused: 'missing' };
			if (change.kind === 'desktop' && !desktop) return { refused: 'denied' };
			if (change.kind === 'save' && desktop) return { refused: 'desktopassigned' };
			if (!plan.task.trim() || plan.task.length > 2000 || plan.at < now - 60_000 || (plan.until && plan.until <= plan.at) || (plan.bypass && !plan.notify) || (plan.rhythm === 'interval' && plan.minutes < 15)) return { refused: 'unsaid' };
			if (one && one.session !== change.session) return { refused: 'stale' };
			if (one && one.desktop !== (change.kind === 'desktop')) return { refused: 'denied' };
			if (!one && all.filter((it) => it.bot === bot && pending(it)).length >= 64) return { refused: 'unfit' };
			const made: Trabajo = { id: one?.id ?? crypto.randomUUID(), bot, session: change.session, desktop: change.kind === 'desktop', plan, phase: 'active', anchor: null, due: plan.at, checked: one?.checked ?? null, status: 'Programado', message: one?.message ?? null, version: crypto.randomUUID(), collected: false, digest: false, saved: false };
			all = [...all.filter((it) => it.id !== made.id), made];
		} else if (!one) return { refused: 'stale' };
		else if (change.kind === 'remove') all = all.filter((it) => it.id !== one.id);
		else if (change.kind === 'pause') {
			if (one.phase !== 'active' && one.phase !== 'running') return { refused: 'unsaid' };
			Object.assign(one, { phase: 'paused', due: null, status: 'En pausa', version: crypto.randomUUID() });
		} else if (change.kind === 'resume') Object.assign(one, { phase: 'active', due: Math.max(one.plan.at, now), status: 'Reanudado', version: crypto.randomUUID() });
		else return { refused: 'unsaid' };
		write('agenda', all);
		this.#tellAgenda(bot);
		return view();
	}
	/** Hace lo que toca, como el motor de verdad: sin la persona, y dejando la respuesta en esa conversación. */
	async #work() {
		for (const { id } of jobs().filter((one) => one.phase === 'active' && one.due && one.due <= Date.now())) {
			const put = (more: Partial<Trabajo>) => {
				write('agenda', jobs().map((one) => (one.id === id ? { ...one, ...more, version: crypto.randomUUID() } : one)));
				this.#tellAgenda(one.bot);
			};
			const one = jobs().find((it) => it.id === id)!;
			if (one.desktop !== assigned().includes(one.bot)) { put({ phase: 'failed', due: null, status: 'Este bot ahora tiene un escritorio' }); continue; }
			const [last, next] = window_(one.plan, Date.now());
			const after = { phase: next && (!one.plan.until || next < one.plan.until) ? 'active' : 'done', due: next && (!one.plan.until || next < one.plan.until) ? next : null, checked: Date.now() };
			if (Date.now() - last > one.plan.grace * 60_000) { put({ ...after, phase: after.phase === 'done' ? 'expired' : 'active', status: 'Se pasó el margen' }); continue; }
			put({ phase: 'running', due: Date.now() + 1_800_000, status: 'Preparando el resultado' });
			await wait(1500);
			const text = `Aquí va lo programado: ${one.plan.task}`;
			if (sessionStorage.agenda === 'silencio') { put({ ...after, status: 'Guardado para el resumen', collected: true, saved: true, texto: text }); continue; }
			const spoken: Said = { id: crypto.randomUUID(), by: 'bot', text, at: Date.now() };
			write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === one.session ? { ...it, spoken: [...it.spoken, spoken] } : it)));
			if (sessionStorage.agenda === 'tarde') this.#tell({ tell: 'said', bot: one.bot, session: one.session, spoken }), await wait(3000);
			put({ ...after, status: 'Entregado en el chat', message: spoken.id });
			if (sessionStorage.agenda !== 'tarde') this.#tell({ tell: 'said', bot: one.bot, session: one.session, spoken });
		}
	}
	get mind() { return sessionStorage.agenda === 'sin' ? undefined : (bot: string, change: any) => this.#mind(bot, change); }
	async #mind(bot: string, change: any): Promise<{ said: unknown } | { refused: string }> {
		await wait(40);
		type Nota = { bot: string; key: string; revision: string; kind: string; text: string };
		let all = read<Nota[]>('memoria', []);
		if (change.kind !== 'list') {
			const one = all.find((it) => it.bot === bot && it.key === change.key);
			if ((one?.revision ?? '') !== change.revision) return { refused: 'stale' };
			if (change.kind === 'save' && (!change.text.trim() || change.text.length > (change.mode === 'profile' ? 600 : 4000))) return { refused: 'unsaid' };
			all = all.filter((it) => it !== one);
			if (change.kind === 'save') all.push({ bot, key: one?.key ?? (change.mode === 'profile' ? 'profile' : crypto.randomUUID()), revision: crypto.randomUUID(), kind: change.mode, text: change.text });
			write('memoria', all);
			(globalThis as any).memorias = ((globalThis as any).memorias ?? 0) + 1;
		}
		return { said: { notes: all.filter((it) => it.bot === bot), evidence: [], replica: false } };
	}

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
		if (!this.#quiet && !this.far) {
			let busy = false;
			setInterval(() => void (!busy && this.known.link === 'open' && ((busy = true), this.#work().finally(() => (busy = false)))), 500);
			// Se adelanta corriendo también desde cuándo: así la siguiente cae donde debe.
			(globalThis as any).ahora = (id: string, hace = 0) => (write('agenda', jobs().map((one) => (one.id === id ? { ...one, due: Date.now() - hace, plan: { ...one.plan, at: Date.now() - hace } } : one))), undefined);
		}
		// Como botzcore: la lista de bots se renueva entera cada pocos segundos, aunque diga lo mismo.
		setInterval(() => (this.known.bots = structuredClone(read<Bot[]>('bots', []).map((one) => ({ ...one, machine: this.known.bots.find((it) => it.id === one.id)?.machine ?? null })))), 2000);
	}
	get link() { return this.known.link; }
	get why() { return this.known.why; }
	get bots() { return this.known.bots; }
	get listed() { return this.known.listed; }
	async connect() {
		if (!this.#quiet) (globalThis as any).linea = {
			corta: () => ((this.known.link = 'away'), (this.known.talks = {})),
			vuelve: () => this.connect(),
			/** Solo lo último, como cuando botzcore vuelve a pedir una conversación. */
			pagina: (session: string) => { const { bot, spoken } = read<Session[]>('sesiones', []).find((it) => it.id === session)!; this.#tell({ tell: 'chat', bot, session, spoken: structuredClone(spoken.slice(-2)), replying: null, older: spoken.length > 2 ? spoken.at(-2)!.id : undefined }); },
			quita: (bot: string, session: string, id: string) => (write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === session ? { ...it, spoken: it.spoken.filter((one) => one.id !== id) } : it))), this.#tell({ tell: 'chat.removed', bot, session, messages: [id] })),
			escribe: (session: string, text: string) => this.#written.get(session)?.({ text, files: [] })
		};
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
			// La papelera se lleva lo programado en ella.
			write('agenda', jobs().filter((it) => it.session !== ask.session));
			this.heard({ tell: 'sessions', bot: ask.bot, sessions: sessions.filter((it) => it.bot === ask.bot && it.id !== ask.session).map(({ spoken: _, ...it }) => it) });
		} else if (ask.ask === 'chat.look') this.#tell({ tell: 'chat', bot: ask.bot, session: ask.session, spoken: structuredClone(one?.spoken ?? []), replying: one?.report && !one.report.dialogue.closed ? '' : null, live_activity: one?.report && !one.report.dialogue.closed ? one.report : null, activities: one?.activities, why: one?.fallo && one.fallo !== 'nada' ? one.fallo : undefined, interrupted: one?.fallo === 'nada' ? one.spoken.at(-1)?.id : undefined });
		else if (ask.ask === 'chat.guide') {
			const report = one?.report;
			const open = report?.dialogue.entries.find((it) => it.id === ask.question);
			if (!report || report.dialogue.closed || report.dialogue.turn !== ask.turn || !open || open.answer !== null) return 'busy';
			(open.answer = ask.text), (open.after = report.dialogue.entries.length), (report.dialogue.waiting = false);
			write('sesiones', sessions);
			this.#tell({ tell: 'mind.report', bot: ask.bot, session: ask.session, report: structuredClone(report) });
			void wait(900).then(() => {
				report.dialogue.closed = true;
				const spoken: Said = { id: crypto.randomUUID(), by: 'bot', text: `Listo, con «${ask.text}».`, at: Date.now() };
				write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === ask.session ? { ...it, report, activities: { ...it.activities, [spoken.id]: report }, spoken: [...it.spoken, spoken] } : it)));
				this.#tell({ tell: 'mind.report', bot: ask.bot, session: ask.session, report: structuredClone(report) });
				this.#tell({ tell: 'said', bot: ask.bot, session: ask.session, spoken });
				this.#tell({ tell: 'replied', bot: ask.bot, session: ask.session, why: null });
			});
		}
		else if (ask.ask === 'chat.stop') this.#stops.add(ask.session);
		else if (ask.ask === 'chat.say') {
			if (!one) return 'missing';
			(globalThis as any).dichos = ((globalThis as any).dichos ?? 0) + 1;
			void this.#talk(ask.bot, ask.session, ask.text, ask.files ?? []);
		} else if (ask.ask === 'chat.retry') {
			(globalThis as any).reintentos = ((globalThis as any).reintentos ?? 0) + 1;
			const last = one?.spoken.at(-1);
			if (!last || last.id !== ask.question || last.by !== 'person') return 'stale';
			void this.#talk(ask.bot, ask.session, last.text, last.files ?? [], true);
		} else return 'missing';
	}
	async #talk(bot: string, session: string, text: string, files: Attached[], again = false) {
		const failing = (fallo?: string) => write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === session ? { ...it, fallo } : it)));
		failing();
		const add = (by: 'person' | 'bot', text: string, files: Attached[] = []) => {
			const spoken: Said = { id: crypto.randomUUID(), by, text, at: Date.now(), ...(files.length && { files }) };
			write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === session ? { ...it, spoken: [...it.spoken, spoken] } : it)));
			this.#tell({ tell: 'said', bot, session, spoken });
		};
		if (!again) add('person', text, files);
		this.#tell({ tell: 'replying', bot, session, text: '' });
		await wait(1100);
		// Con «PREGÚNTAME», pregunta y no sigue hasta que se le conteste.
		if (text.includes('PREGÚNTAME')) {
			const report: Report = { question: read<Session[]>('sesiones', []).find((it) => it.id === session)!.spoken.at(-1)!.id, dialogue: { turn: crypto.randomUUID(), waiting: true, closed: false, entries: [{ id: crypto.randomUUID(), prompt: text.includes('LIBRE') ? '¿Cuánto tiempo tienes hoy?' : `¿Qué quieres entrenar?\n<!--botz:${text.includes('VARIAS') ? 'multi' : 'single'}:1-->\n- Pierna — Es lo que toca hoy\n- Espalda\n- Descansar`, answer: null }] } };
			write('sesiones', read<Session[]>('sesiones', []).map((it) => (it.id === session ? { ...it, report } : it)));
			return this.#tell({ tell: 'mind.report', bot, session, report: structuredClone(report) });
		}
		if (mode() === 'callado') return failing('bodiless'), this.#tell({ tell: 'replied', bot, session, why: 'bodiless' });
		const whole = answer(text, this.known.bots.find((one) => one.id === bot)!, files, this.known.bots);
		for (let at = 6; at < whole.length + 6; at += 6) {
			if (this.#stops.delete(session)) break;
			this.#tell({ tell: 'replying', bot, session, text: whole.slice(0, at) });
			await wait(28);
		}
		add('bot', whole);
		this.#tell({ tell: 'replied', bot, session, why: null });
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
