// Los diarios de la persona. Cada uno es un entorno de botzcore: tiene sus propios datos, sus bots y su gente. Quién está en cada uno
// lo lleva botzcore; aquí se sabe cuáles hay y en cuál se abrió esta página.
//
// En cuál se está es del navegador, y no de esta página: si se cambia en otra pestaña, o en botzcore mismo, lo que aquí se guarde iría a
// parar al otro. Por eso nada se lee ni se guarda sin pasar por `sure`, y en cuanto se sabe que cambió no se vuelve a tocar nada.

export type Person = { email: string; name: string; since: number; /** Si tiene acceso completo; si no, solo habla con los bots que le dejen. */ delegated?: boolean };
export type Own = { id: string; name: string; engine?: string; since: number; principal: boolean; members: Person[] };
export type Joined = { id: string; name: string; owner: string; ownerName: string; since: number; delegated?: boolean };
export type Known = { in?: string; own: Own[]; joined: Joined[] };

/** Por donde se avisan las pestañas de que se está en otro: la de botzcore y la de Vendebot. */
const lines = ['botzcore-environment', 'vendebot-business'];
const kept = 'fitelia:diario';
const never = new Promise<never>(() => undefined);

async function door<T>(path: string, method: string, body: unknown, otherwise: string): Promise<T> {
	const response = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => undefined);
	const answered = (await response?.json().catch(() => undefined)) as (T & { message?: string }) | undefined;
	if (!response?.ok) throw new Error(response?.status === 404 ? 'Ya no puedes entrar en ese diario.' : otherwise);
	return answered as T;
}

class Places {
	/** Los que hay. Nada, donde botzcore no los lleva: en uno sin cuenta solo hay uno, y no se puede pasar a otro. */
	known = $state.raw<Known>();
	/** El navegador ya está en otro: lo de esta página es de uno en que no se está. */
	gone = $state(false);
	/** Se pasa a otro desde aquí mismo: lo que se avisa a las demás pestañas no va con esta. */
	#leaving = false;
	/** Ya se llevó al navegador a otro. */
	#moved = false;
	/** En cuál se abrió la página. */
	#at?: string;
	#key?: string;
	#begun = false;
	/** Se cumple cuando se sabe que se sigue donde se abrió. Si no, nunca: la página se va a hacer de nuevo. */
	sure: Promise<void> = Promise.resolve();

	/** Mira en cuál se está. La primera vez, ese es el de la página; después, comprueba que siga siéndolo. */
	begin(): Promise<void> {
		if (!this.#begun) {
			this.#begun = true;
			// Se escucha siempre, también con Fitelia cerrada: botzcore cambia de entorno sin recargar, y lo que hay aquí se queda.
			if (typeof BroadcastChannel === 'function') for (const line of lines) new BroadcastChannel(line).onmessage = () => void (this.#leaving || this.#lost());
		}
		return this.check();
	}
	check(): Promise<void> {
		if (this.gone || this.#leaving) return this.sure;
		return (this.sure = this.#look());
	}
	async #look(): Promise<void> {
		const said = await fetch('/door/environments', { cache: 'no-store', headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) })
			.then((got) => (got.ok && got.headers.get('content-type')?.includes('json') ? (got.json() as Promise<Known>) : undefined))
			.catch(() => undefined);
		if (this.gone) return never;
		// Con qué nombre se guarda lo de aquí no cambia mientras dure la página, aunque se sepa después en cuál está.
		this.#key ??= (Array.isArray(said?.own) && said.in) || 'sin-cuenta';
		// Que no conteste no dice que se esté en otro.
		if (!Array.isArray(said?.own) || !Array.isArray(said.joined)) return;
		if (this.#at && said.in && said.in !== this.#at) {
			if (this.#leaving) return never;
			this.#lost();
			return never;
		}
		this.#at ??= said.in;
		this.known = said;
	}
	#lost() {
		this.gone = true;
		this.sure = never;
	}

	/** El de esta página, para guardar lo suyo aparte en este equipo. */
	get key(): string {
		return this.#key ?? 'sin-cuenta';
	}
	get here(): Own | Joined | undefined {
		const { own = [], joined = [] } = this.known ?? {};
		return this.#at ? this.of(this.#at) : (own.find((one) => one.principal) ?? own[0] ?? joined[0]);
	}
	of = (id: string): Own | Joined | undefined => this.known?.own.find((one) => one.id === id) ?? this.known?.joined.find((one) => one.id === id);
	/** Si hay más de uno: antes, no hay a dónde ir. */
	get many(): boolean {
		return (this.known?.own.length ?? 0) + (this.known?.joined.length ?? 0) > 1;
	}

	/** Lleva el navegador a otro, y se lo dice a las demás pestañas. Lo de esta página ya no vale: solo queda hacerla de nuevo. */
	async enter(id: string): Promise<void> {
		this.#leaving = true;
		try {
			await door('/door/in', 'POST', { environment: id }, 'No se pudo cambiar de diario. Inténtalo de nuevo.');
		} catch (wrong) {
			if (this.#moved) throw wrong;
			// Pudo cambiar y perderse la respuesta: se pregunta antes de seguir como si nada.
			this.#leaving = false;
			await Promise.race([this.check(), new Promise((done) => setTimeout(done, 6000))]);
			throw wrong;
		}
		this.#moved = true;
		this.sure = never;
		if (typeof BroadcastChannel !== 'function') return;
		for (const line of lines) {
			const telling = new BroadcastChannel(line);
			telling.postMessage('entered');
			telling.close();
		}
	}
	/** Crea uno, en la máquina de la persona que diga `keeper` o, si no, en la primera suya. */
	async make(name: string): Promise<Own> {
		type Installed = { id: string; own?: boolean; data?: boolean };
		const installed = (await fetch('/door/engines', { cache: 'no-store' }).then((got) => got.json()).catch(() => [])) as Installed[];
		const mine = !!this.#at && !!this.known?.own.some((one) => one.id === this.#at);
		// Estando en el de otra persona, las máquinas que dice botzcore son las de ella.
		const engine = mine ? (installed.find((one) => one.own && one.data) ?? installed.find((one) => one.own))?.id : this.known?.own.find((one) => one.engine)?.engine;
		if (!engine) throw new Error(mine ? 'Para crear un diario hace falta botzcore instalado en un equipo tuyo.' : 'Pasa primero a un diario tuyo, y créalo desde ahí.');
		const before = new Set(this.known?.own.map((one) => one.id));
		const now = await door<Known>('/door/environments', 'POST', { name, engine }, 'No se pudo crear el diario. Inténtalo de nuevo.');
		const made = now.own?.find((one) => !before.has(one.id));
		if (!made) throw new Error('No se pudo crear el diario. Inténtalo de nuevo.');
		this.known = { ...now, in: this.#at };
		return made;
	}

	/** Deja dicho a cuál se va, para decirlo al llegar; y dice en cuál se acaba de entrar. */
	note(name: string) {
		try {
			sessionStorage.setItem(kept, name);
		} catch {
			// No se dice, y ya.
		}
	}
	arrived(): string | undefined {
		try {
			const was = sessionStorage.getItem(kept);
			sessionStorage.removeItem(kept);
			return was ?? undefined;
		} catch {
			return undefined;
		}
	}
}

export const places = new Places();
