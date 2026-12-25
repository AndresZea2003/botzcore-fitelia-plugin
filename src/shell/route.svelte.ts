import type { Kit } from '../kit.ts';

// Dónde se está. Las pantallas hablan de sus direcciones como si fueran las de una web entera («/tablero», «/estudio?pieza=…»); en la
// barra del navegador van detrás de la de este plugin («/plugin/fitelia/tablero»), así que atrás, adelante y recargar funcionan. Quien
// cambia de página es botzcore (`kit.open`).

const home = 'http://fitelia';

class Route {
	#kit?: Kit;
	#base = '/plugin/fitelia';
	url = $state.raw(new URL('/', home));
	/** De dónde se vino, si fue yendo hacia delante. */
	before?: URL;

	begin(kit: Kit) {
		this.#kit = kit;
		this.#base = `/plugin/${kit.plugin.id}`;
		if (!this.#listening) this.#read();
	}
	#listening?: AbortController;
	/** Sigue al navegador en atrás y adelante, y lleva los enlaces de dentro sin recargar la página. */
	listen(root: ShadowRoot) {
		this.#listening = new AbortController();
		const { signal } = this.#listening;
		addEventListener('popstate', () => ((this.before = undefined), queueMicrotask(() => this.#read())), { signal });
		root.addEventListener('click', (event) => this.#click(event as MouseEvent), { signal });
	}
	end() {
		this.#listening?.abort();
		this.#listening = undefined;
	}
	/** botzcore acaba de cambiar de página: lo que diga la barra es donde se está. */
	follow() {
		this.#read();
	}
	#read() {
		const { pathname, search } = location;
		if (pathname !== this.#base && !pathname.startsWith(`${this.#base}/`)) return;
		const to = new URL((pathname.slice(this.#base.length) || '/') + search, home);
		if (to.href !== this.url.href) this.url = to;
	}
	/** La dirección de verdad de una pantalla, para un enlace. */
	at = (path: string) => (path.startsWith('/') ? this.#base + (path === '/' ? '' : path.replace(/^\/(?=[?#])/, '')) : path);
	/** La pantalla a la que lleva una dirección de verdad, si es de aquí. */
	#within(href: string): string | undefined {
		const to = new URL(href, location.href);
		if (to.origin !== location.origin || (to.pathname !== this.#base && !to.pathname.startsWith(`${this.#base}/`))) return;
		return (to.pathname.slice(this.#base.length) || '/') + to.search + to.hash;
	}
	#click(event: MouseEvent) {
		if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = event.composedPath().find((one): one is HTMLAnchorElement => one instanceof HTMLAnchorElement && one.hasAttribute('href'));
		if (!link || link.target || link.hasAttribute('download')) return;
		const to = this.#within(link.href);
		if (to === undefined) return;
		event.preventDefault();
		this.go(to);
	}
	go(path: string) {
		const to = new URL(path, home);
		if (to.pathname + to.search === this.url.pathname + this.url.search) return;
		this.before = this.url;
		this.url = to;
		this.#kit?.open(this.at(to.pathname + to.search).slice(this.#base.length));
	}
}

export const route = new Route();
/** Con los nombres de siempre: la página en que se está, ir a otra y la dirección de una para un enlace. */
export const page = {
	get url() {
		return route.url;
	}
};
export const goto = async (path: string) => route.go(path);
export const at = route.at;
