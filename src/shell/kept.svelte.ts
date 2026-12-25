import { given } from './given.svelte.ts';
import { heart } from './heart.svelte.ts';
import { mark, most, pack, split, unpack } from './parts.ts';
import { places } from './places.svelte.ts';

// Lo que Fitelia guarda en botzcore, con los datos del entorno de la persona y en la máquina que los tiene: viaja con ellos y se ve igual
// desde cualquier sitio. Va comprimido y partido (parts.ts) en dos juegos: se escribe entero en el que no se usa, se comprueba y solo entonces se dice
// que es el bueno. Un corte a medias nunca deja sin nada.

type Manifest = { v: 1; slot: 'a' | 'b'; parts: number; mark: string; at: number; by: string };
export type Read = { state: 'away' } | { state: 'none' } | { state: 'broken' } | { state: 'read'; text: string; stamp: string };

const head = 'datos';
const me = crypto.randomUUID();
const stampOf = (one: Manifest) => `${one.at}-${one.by}-${one.mark}`;

class Kept {
	/** Si contesta la máquina que guarda los datos. Sin ella, botzcore no dice que algo falta: contesta como si no lo hubiera. */
	get near(): boolean {
		return this.#told || (!!given.kit && !given.kit.machines().length && heart.link === 'open');
	}
	/** Si botzcore dice qué máquina es. De un motor que no se ha unido a ninguna cuenta no dice nada, aunque guarde igual: se sabe porque sus bots contestan. */
	get #told(): boolean {
		return !!given.kit?.machines().some((one) => one.keeps);
	}
	async #manifest(): Promise<Manifest | undefined | 'away'> {
		// Nada se lee ni se escribe sin saber que se sigue en el mismo diario (places.svelte.ts).
		await places.sure;
		if (!this.near) return 'away';
		let said = await given.kit!.kept.get(head);
		// Que no lo dé puede ser que no lo haya, o que esa máquina no quiso contestar: se distingue guardando algo y volviéndolo a leer. Sin
		// estar seguro no se da por vacío, porque se escribiría encima de lo que hay.
		if (said === undefined) {
			const probe = String(Date.now());
			await given.kit!.kept.put('prueba', probe);
			if ((await given.kit!.kept.get('prueba')) !== probe) return 'away';
			said = await given.kit!.kept.get(head);
			if (said === undefined) return undefined;
		}
		return JSON.parse(said) as Manifest;
	}
	/** Quién y cuándo guardó lo último, para saber si cambió desde otro sitio. */
	async stamp(): Promise<string | undefined> {
		const now = await this.#manifest();
		return now && now !== 'away' ? stampOf(now) : undefined;
	}
	async read(): Promise<Read> {
		for (let tries = 0; ; tries++) {
			let now: Manifest | undefined | 'away';
			try {
				now = await this.#manifest();
			} catch {
				return { state: 'broken' };
			}
			if (now === 'away') return { state: 'away' };
			if (!now) return { state: 'none' };
			const { slot } = now;
			const parts = await Promise.all(Array.from({ length: now.parts }, (_, at) => given.kit!.kept.get(`${head}-${slot}-${at}`)));
			const packed = parts.join('');
			if (mark(packed) === now.mark) return { state: 'read', text: await unpack(packed), stamp: stampOf(now) };
			// Mientras se leía, otro equipo pudo escribir encima dos veces: se vuelve a mirar.
			if (tries === 2) return { state: this.near ? 'broken' : 'away' };
			await new Promise((done) => setTimeout(done, 300));
		}
	}
	/** Lo guarda. Cómo quedó señalado, o por qué no se pudo. */
	async write(text: string): Promise<{ stamp: string } | { refused: 'away' | 'full' }> {
		const packed = await pack(text);
		const parts = split(packed);
		if (parts.length > most) return { refused: 'full' };
		const before = await this.#manifest();
		if (before === 'away') return { refused: 'away' };
		const kit = given.kit!;
		const next: Manifest = { v: 1, slot: before?.slot === 'a' ? 'b' : 'a', parts: parts.length, mark: mark(packed), at: Date.now(), by: me };
		await Promise.all(parts.map((part, at) => kit.kept.put(`${head}-${next.slot}-${at}`, part)));
		// Guardar no avisa si falla: se vuelve a leer antes de darlo por bueno.
		const back = await Promise.all(parts.map((_, at) => kit.kept.get(`${head}-${next.slot}-${at}`)));
		if (back.join('') !== packed) return { refused: 'away' };
		await places.sure;
		await kit.kept.put(head, JSON.stringify(next));
		const now = await this.#manifest();
		return now && now !== 'away' && now.mark === next.mark ? { stamp: stampOf(now) } : { refused: 'away' };
	}
}

export const kept = new Kept();
