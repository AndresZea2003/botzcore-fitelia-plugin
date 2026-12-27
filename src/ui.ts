import { mount, unmount } from 'svelte';
import App from './App.svelte';
import fonts from './css/fonts.css?inline';
import sheet from './css/layout.css?inline';
import type { Kit, Parts } from './kit.ts';
import { given } from './shell/given.svelte.ts';
import { route } from './shell/route.svelte.ts';
import { stage as where } from './shell/stage.ts';
import Tile from './Tile.svelte';
import { wear } from './ui/looks.svelte.ts';
import { pace } from './ui/pace.ts';

// Fitelia es un plugin de botzcore como cualquier otro: su parte de página recibe una caja, lo que botzcore le da a todo plugin (su
// kit) y qué enseñar de sí. Se pinta en una raíz en sombra propia, para que sus estilos no toquen los de la página ni los de la página
// los suyos. El tema claro u oscuro sí llega de ella, porque las variables y `color-scheme` cruzan la sombra.

/** Lo que solo vale dicho en la página, y no dentro de una sombra: las letras y las propiedades registradas. Una vez. */
function announce() {
	if (document.getElementById('fitelia-pagina')) return;
	const style = Object.assign(document.createElement('style'), { id: 'fitelia-pagina' });
	style.textContent = `${fonts}\n${(sheet.match(/@property\s+[^{]+\{[^}]*\}/g) ?? []).join('\n')}`;
	document.head.append(style);
}

/** Una caja con su sombra, los estilos dentro y donde se abre lo que va encima de todo. */
function shaded(name: string) {
	announce();
	const host = document.createElement('div');
	host.dataset.fitelia = name;
	const root = host.attachShadow({ mode: 'open' });
	// Los de cada pieza los añade Svelte detrás de estos, y así ganan a igualdad de condiciones.
	const style = document.createElement('style');
	style.textContent = sheet;
	const target = Object.assign(document.createElement('div'), { className: 'fitelia' });
	const atop = Object.assign(document.createElement('div'), { className: 'fitelia atop' });
	root.append(style, target, atop);
	wear(host);
	if (pace.slow) host.dataset.lento = '';
	return { host, root, target, atop };
}

/** Cambia algo de sitio sin que pierda por dónde iba, donde el navegador sabe hacerlo. */
function move(what: HTMLElement, into: HTMLElement) {
	const able = into as HTMLElement & { moveBefore?: (node: Node, before: Node | null) => void };
	if (able.moveBefore && what.isConnected && into.isConnected) able.moveBefore(what, null);
	else into.append(what);
}

type Stage = ReturnType<typeof shaded> & { app: Record<string, unknown>; aside: HTMLElement; leaving?: ReturnType<typeof setTimeout> };
let stage: Stage | undefined;

const parts: Parts = {
	/**
	 * La página entera. botzcore la vuelve a pedir cada vez que cambia lo que sigue a su nombre en la dirección, también cuando es ella
	 * misma quien va de una pantalla a otra: al deshacerse se aparta un momento y, si la piden enseguida, vuelve tal como estaba.
	 */
	page(into: HTMLElement, kit: Kit) {
		given.take(kit);
		route.begin(kit);
		if (stage) {
			clearTimeout(stage.leaving);
			move(stage.host, into);
			route.follow();
		} else {
			const made = shaded('pagina');
			into.append(made.host);
			(globalThis as { __fiteliaAtop?: HTMLElement }).__fiteliaAtop = made.atop;
			[where.host, where.atop] = [made.host, made.atop];
			route.listen(made.root);
			const aside = document.createElement('div');
			aside.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none';
			aside.inert = true;
			// Puesto desde ya: al pasar por un sitio recién hecho, el navegador vuelve a empezar todas las animaciones, y los bots parpadean.
			document.body.append(aside);
			stage = { ...made, aside, app: mount(App, { target: made.target, props: { host: made.host } }) };
		}
		const here = stage;
		return () => {
			move(here.host, here.aside);
			here.leaving = setTimeout(() => {
				stage = undefined;
				route.end();
				void unmount(here.app);
				here.aside.remove();
				where.host = where.atop = undefined;
				delete (globalThis as { __fiteliaAtop?: HTMLElement }).__fiteliaAtop;
			}, 250);
		};
	},
	/** Su recuadro en los ajustes de botzcore: cómo entrar en ella. */
	tile(into: HTMLElement, kit: Kit) {
		const { host, target } = shaded('recuadro');
		into.append(host);
		const app = mount(Tile, { target, props: { open: () => kit.open(), name: kit.plugin.name } });
		return () => (void unmount(app), host.remove());
	}
};

export default parts;
