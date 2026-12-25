import { fit } from '../fit/fit.svelte.ts';
import { call } from '../ui/call.svelte.ts';
import { heart } from './heart.svelte.ts';

// Poner la última versión de Fitelia sin salir de ella. botzcore lee cada plugin de su enlace una vez por hora; aquí se le pide que lo lea
// ya. Lo nuevo entra al recargar la página, que en una aplicación instalada no tiene botón: por eso lo hace este.

const mark = 'fitelia:renovado';

class Renew {
	/** La versión que hay, si no es la que se está usando. */
	newer = $state('');
	state = $state<'' | 'looking' | 'same' | 'renewing'>('');
	trouble = $state('');
	#mine = $state.raw({ id: '', version: '' });

	/** Con qué versión se abrió. Dice cuál es, si se acaba de renovar. */
	begin(id: string, version: string): string | undefined {
		this.#mine = { id, version };
		const was = sessionStorage.getItem(mark);
		sessionStorage.removeItem(mark);
		return was && was !== version ? version : undefined;
	}
	get version(): string {
		return this.#mine.version;
	}

	/** Mira si hay otra. Con `now`, preguntando a su enlace en este momento; si no, lo que botzcore ya sabe. */
	async look(now = true): Promise<void> {
		if (this.state === 'looking' || this.state === 'renewing') return;
		if (now) [this.state, this.trouble] = ['looking', ''];
		try {
			const there = await heart.versionOf(this.#mine.id, now);
			this.newer = there && there !== this.#mine.version ? there : '';
			if (now) this.state = this.newer ? '' : 'same';
		} catch (wrong) {
			if (now) [this.state, this.trouble] = ['', wrong instanceof Error ? wrong.message : 'No se pudo mirar ahora.'];
		}
	}

	/** Guarda lo pendiente y vuelve a abrir Fitelia, ya con la nueva. El entreno que esté en marcha sigue donde iba (run.svelte.ts). */
	async wear(): Promise<void> {
		if (this.state === 'renewing') return;
		this.trouble = '';
		if (call.room) return void (this.trouble = 'Estás en una llamada. Cuélgala y vuelve a intentarlo.');
		// En un grupo los turnos los lleva esta página: recargar a medias dejaría a alguno sin contestar.
		const busy = fit.rooms.map((one) => fit.doingIn(one.id)).find(Boolean);
		if (busy) return void (this.trouble = `${fit.nameOf(busy.bot)} está contestando. Espera a que termine y vuelve a intentarlo.`);
		this.state = 'renewing';
		// Si no llega a guardarse, se queda a mano en este equipo al salir (`leaving`).
		await Promise.race([fit.flush(), new Promise((done) => setTimeout(done, 6000))]);
		sessionStorage.setItem(mark, this.#mine.version);
		location.reload();
	}
}

export const renew = new Renew();
