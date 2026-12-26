import { SvelteMap } from 'svelte/reactivity';
import { heart, words } from '../shell/heart.svelte.ts';

// A qué se dedica cada bot: es su descripción en botzcore, la misma que se ve y se cambia allí, y por la que los demás bots saben cuándo
// consultarle. Aquí no se guarda. Como la leen otros, nunca lleva nada de la salud de la persona.

type Note = { key: string; revision: string; kind: string; text: string };
type Told = { notes: Note[]; replica?: boolean };
/** Cuánto cabe en ella. */
const most = 600;

class Profiles {
	readonly #had = new SvelteMap<string, { note?: Note; at: number; /** Aquí solo hay una copia: se cambia en la máquina de la que es. */ copy: boolean }>();

	/** La que tiene, si ya se miró. */
	of = (bot: string): string => this.#had.get(bot)?.note?.text ?? '';
	/** Si se sabe y se puede cambiar. */
	able = (bot: string): boolean => this.#had.get(bot)?.copy === false;
	/** La trae. Lo de hace menos de un minuto vale, si no se pide de nuevo. */
	async look(bot: string, now = false) {
		if (!now && Date.now() - (this.#had.get(bot)?.at ?? 0) < 60_000) return;
		this.#take(bot, await heart.mind<Told>(bot, { kind: 'list' }));
	}
	#take(bot: string, got: { said: Told } | { refused: string }) {
		if ('refused' in got) throw new Error(words(got.refused));
		this.#had.set(bot, { note: got.said.notes.find((one) => one.kind === 'profile'), at: Date.now(), copy: !!got.said.replica });
	}
	/** La cambia; vacía, la quita. */
	async keep(bot: string, text: string) {
		const about = text.trim().slice(0, most);
		for (let tries = 0; ; tries++) {
			await this.look(bot, !!tries);
			const { note, copy } = this.#had.get(bot)!;
			if (copy) throw new Error('La descripción de este bot se cambia en la máquina que guarda sus datos.');
			if ((note?.text ?? '') === about) return;
			const got = await heart.mind<Told>(bot, about ? { kind: 'save', mode: 'profile', key: note?.key ?? '', revision: note?.revision ?? '', text: about } : { kind: 'remove', key: note!.key, revision: note!.revision });
			// La cambiaron en otro sitio mientras tanto: se mira cómo quedó y vale esta, que es la última.
			if ('refused' in got && got.refused === 'stale' && !tries) continue;
			return this.#take(bot, got);
		}
	}
}
export const profiles = new Profiles();
