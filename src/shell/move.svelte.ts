import { agenda } from '../fit/agenda.svelte.ts';
import { fit } from '../fit/fit.svelte.ts';
import { call } from '../ui/call.svelte.ts';
import { given } from './given.svelte.ts';
import { heart } from './heart.svelte.ts';
import { places } from './places.svelte.ts';
import { at } from './route.svelte.ts';

// Pasar de un diario a otro. Primero se guarda todo en el que se deja, luego se lleva el navegador al otro y, por último, la página se hace
// de nuevo: así nada de uno se queda a la vista en el otro. Cada diario de botzcore tiene sus propios plugins: antes de abrir se mira que
// allí esté Fitelia, porque sin ella solo se vería un aviso de botzcore, y sin manera de volver.

type Stop = { id: string; name: string; why: 'off' | 'away' | 'denied' };

class Move {
	/** A cuál se está pasando: tapa la página, que ya no vale. */
	to = $state('');
	/** Ya se está en el otro, y no se pudo abrir Fitelia allí. */
	stop = $state.raw<Stop>();
	busy = $state(false);
	trouble = $state('');
	#from?: { id: string; name: string };
	#link?: string;

	/** Por qué ahora no se puede cambiar, si no se puede. */
	wait(): string | undefined {
		if (call.room) return 'Estás en una llamada. Cuélgala y vuelve a intentarlo.';
		if (agenda.busy) return 'Se está guardando una tarea programada. Inténtalo en un momento.';
		// En un grupo los turnos los lleva esta página: irse a medias dejaría a alguno sin contestar.
		const doing = fit.phase === 'ready' ? fit.rooms.map((one) => fit.doingIn(one.id)).find(Boolean) : undefined;
		return doing && `${fit.nameOf(doing.bot)} está contestando. Espera a que termine y vuelve a intentarlo.`;
	}
	/** Pasa a otro. Con `fresh`, se acaba de crear: se le pone Fitelia sin preguntar. Si no se puede, dice por qué. */
	async enter(id: string, fresh = false): Promise<void> {
		const [from, next] = [places.here, places.of(id)];
		if (!next || id === from?.id || this.to) return;
		const wait = this.wait();
		if (wait) throw new Error(wait);
		this.#from = from && { id: from.id, name: from.name };
		this.to = next.name;
		try {
			this.#link = await Promise.race([heart.linkOf(given.kit?.plugin.id ?? ''), new Promise<undefined>((done) => setTimeout(done, 4000))]);
			if (!(await fit.settle())) throw new Error(`No se pudo guardar lo último de «${from?.name}». Inténtalo de nuevo.`);
			await places.enter(id);
		} catch (wrong) {
			this.to = '';
			fit.still = false;
			fit.save();
			throw wrong;
		}
		await this.#open({ id, name: next.name }, fresh);
	}
	async #open(next: { id: string; name: string }, put: boolean) {
		this.trouble = '';
		const found = await heart.plugged(given.kit?.plugin.id ?? '', put ? this.#link : undefined);
		if (found === 'on') return this.#go(next.name);
		if (put && found === 'off') this.trouble = `No se pudo poner aquí. Hazlo en botzcore, en Ajustes → Plugins.`;
		this.stop = { ...next, why: found };
	}
	/** Pone Fitelia en el que se quiere abrir, o vuelve a mirar si ya se llega. */
	async again() {
		const stop = this.stop;
		if (!stop || this.busy) return;
		this.busy = true;
		await this.#open(stop, stop.why === 'off').finally(() => (this.busy = false));
	}
	/** Vuelve al de antes. */
	async back() {
		if (!this.#from || this.busy) return;
		this.busy = true;
		this.trouble = '';
		try {
			await places.enter(this.#from.id);
			this.#go(this.#from.name);
		} catch (wrong) {
			[this.trouble, this.busy] = [(wrong as Error).message, false];
		}
	}
	get from() {
		return this.#from?.name;
	}
	#go(name: string) {
		places.note(name);
		location.assign(at('/'));
	}
	/** Se cambió desde otro sitio: lo que falte por guardar queda en este equipo, y se abre el de ahora. */
	follow() {
		fit.hold();
		location.replace(at('/'));
	}
}

export const move = new Move();
