import { MediaQuery } from 'svelte/reactivity';
import { fit } from '../fit/fit.svelte.ts';
import type { Craft, MealKind } from '../fit/types.ts';
import { page, route } from '../shell/route.svelte.ts';

// Lo que rodea a las pantallas: si es un teléfono, los formularios abiertos y lo que se avisa.

class Shell {
	/** Si es un teléfono: la navegación va abajo y todo ocupa la pantalla (css/phone.css, que corta en el mismo sitio). */
	readonly phone = new MediaQuery('(width < 48rem)', false);
	/** Si se maneja con el dedo, también en una tableta o con el teléfono tumbado. */
	readonly touch = new MediaQuery('(width < 48rem), (pointer: coarse)', false);
	/** Si lo abierto ocupa la pantalla entera, sin la barra de abajo. */
	get deep() {
		const { pathname, searchParams } = page.url;
		return pathname === '/entrenar' || (pathname === '/entreno' && !!searchParams.get('rutina')) || (pathname === '/equipo' && !!searchParams.get('con'));
	}
	/** Volver por un enlace a donde se estaba: si es de donde se vino, atrás de verdad, para que el botón del teléfono no lo reabra. */
	back = (event: MouseEvent) => {
		const to = new URL((event.currentTarget as HTMLAnchorElement).href);
		if (!route.before || new URL(route.at(route.before.pathname + route.before.search), location.href).href !== to.href) return;
		event.preventDefault();
		history.back();
	};

	/** Una comida que se anota o se cambia. */
	meal = $state.raw<{ id?: string; kind?: MealKind; day?: string }>();
	habit = $state.raw<{ id?: string }>();
	/** Un bot que se suma: con qué oficio, si ya se sabe. */
	hiring = $state.raw<{ craft?: Craft }>();
	/** Los ajustes de un bot, un grupo que se arma o se cambia, y una tarea programada. */
	bot = $state.raw<{ id: string; first?: string }>();
	group = $state.raw<{ id?: string }>();
	job = $state.raw<{ id?: string; bot?: string }>();
	weighing = $state(false);
	goal = $state(false);

	/** Algo que se dice un momento, sin nada que deshacer. */
	told = $state('');
	#telling?: ReturnType<typeof setTimeout>;
	tell(what: string) {
		fit.last = undefined;
		this.told = what;
		clearTimeout(this.#telling);
		this.#telling = setTimeout(() => (this.told = ''), 3000);
	}
}
export const shell = new Shell();
