// Las temáticas: cada una es un aspecto entero (colores, letra, esquinas, fondo), en claro y en oscuro. La que se lleva va en la caja de
// Fitelia (`data-look`), que es por lo que se guían los estilos (css/layout.css y css/sol.css). Una nueva es una hoja de
// estilos y una línea aquí. Es un gusto de cada aparato, así que se guarda en el navegador.

export type Look = 'sol' | 'botzcore';
/** `shown` son sus colores, para enseñarla en pequeño lleve la página la que lleve. */
export const looks: { value: Look; label: string; shown: Record<'page' | 'sun' | 'line' | 'card' | 'accent', string> }[] = [
	{
		value: 'sol',
		label: 'Sol',
		shown: { page: 'light-dark(#f1f1ee, #131209)', sun: 'light-dark(#ffcb14, #2b250d)', line: 'light-dark(#1d1a0e, #ffcb14)', card: 'light-dark(#ffffff, #201e14)', accent: '#ffcb14' }
	},
	{
		value: 'botzcore',
		label: 'botzcore',
		shown: { page: 'light-dark(#e4e4e6, #2b2b2f)', sun: 'light-dark(#ffffff, #232327)', line: 'light-dark(#c9c9ce, #55555c)', card: 'light-dark(#ffffff, #3a3a40)', accent: 'light-dark(#1f1f23, #e7e7ea)' }
	}
];

const kept = { look: 'fitelia:tematica', wall: 'fitelia:fondo', glass: 'fitelia:cristal' };
const keep = (key: string, value: string) => {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Sin sitio donde guardarlo, dura lo que dure la página.
	}
};

const had = (key: string) => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};

class Looks {
	#worn = $state<Look>(looks.find((one) => one.value === had(kept.look))?.value ?? 'sol');
	/** Si detrás de los chats hay dibujitos, o el fondo es liso. */
	#drawn = $state(had(kept.wall) !== 'liso');
	/** Si lo que flota en el teléfono es de cristal, o sólido. */
	#clear = $state(had(kept.glass) !== 'solido');
	/** Las cajas que lo llevan: la de la página y la del recuadro. */
	#hosts = new Set<HTMLElement>();

	wear(host: HTMLElement) {
		this.#hosts.add(host);
		this.#dress();
	}
	#dress() {
		for (const { dataset } of this.#hosts) {
			dataset.look = this.#worn;
			dataset.wall = this.#drawn ? 'dibujos' : 'liso';
			dataset.glass = this.#clear ? 'liquido' : 'solido';
		}
	}
	unwear = (host: HTMLElement) => this.#hosts.delete(host);
	get worn() {
		return this.#worn;
	}
	set worn(look: Look) {
		this.#worn = look;
		this.#dress();
		keep(kept.look, look);
	}
	get clear() {
		return this.#clear;
	}
	set clear(clear: boolean) {
		this.#clear = clear;
		this.#dress();
		keep(kept.glass, clear ? 'liquido' : 'solido');
	}
	get drawn() {
		return this.#drawn;
	}
	set drawn(drawn: boolean) {
		this.#drawn = drawn;
		this.#dress();
		keep(kept.wall, drawn ? 'dibujos' : 'liso');
	}
}

export const wearing = new Looks();
export const wear = (host: HTMLElement) => wearing.wear(host);
