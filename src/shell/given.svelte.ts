import type { Kit } from '../kit.ts';

// Lo que botzcore le da a este plugin. Se renueva cada vez que pide la página; lo de dentro lo lee siempre de aquí. De aquí sale también
// su nombre, que se escribe en un solo sitio: plugin.json.

class Given {
	kit = $state.raw<Kit>();
	take(kit: Kit) {
		this.kit = kit;
	}
	get name() {
		return this.kit?.plugin.name ?? '';
	}
	/** Otro sitio de botzcore. */
	go = (href: string) => this.kit?.go(href);
}

export const given = new Given();

/** Dónde está botzcore: la página lo dice cuando «/» no es él. */
const base = () => document.querySelector<HTMLMetaElement>('meta[name="botzcore"]')?.content || '/';
/** Abre botzcore. */
export const home = () => (base() === '/' ? given.go('/') : location.assign(base()));
/** Sale a entrar otra vez, y vuelve aquí. */
export const signIn = () => location.assign(`${base().replace(/\/*$/, '/')}login?to=${encodeURIComponent(location.pathname + location.search)}`);
