import { untrack } from 'svelte';

/** Lo que dura y cómo frena: lo mismo que los paneles de botzcore. */
const [ms, easing] = [320, 'cubic-bezier(0.22, 1, 0.36, 1)'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Cuando algo se abre o se cierra a un lado, la página se coloca una sola vez, ya como va a quedar, y cada parte se desliza desde donde se la
 * veía. Animar el ancho o los márgenes obligaría a recolocar y repintar el chat entero en cada imagen; mover lo ya pintado no cuesta nada.
 * Es como lo hace botzcore (side/arrange.ts). `open` es lo que cambia, `parts` lo que se mueve con ello, y `far` cuánto se va a la izquierda
 * al abrirse: se dice, y no se mide antes de cambiar, porque eso obligaría a colocar la página dos veces, que es lo que más tarda.
 */
export function glide(open: () => boolean, parts: () => (Element | null | undefined)[], far: () => number) {
	const moving = new Map<Element, { it: Animation; way: number }>();
	let was: boolean | undefined;
	$effect(() => {
		const now = open();
		if (now === was) return;
		const first = was === undefined;
		was = now;
		if (first) return;
		untrack(() => {
			const all = parts().filter((one): one is Element => !!one);
			const way = all.length ? (now ? far() : -far()) : 0;
			for (const one of all) {
				// Si aún se estaba moviendo, sigue desde donde se la ve.
				const last = moving.get(one);
				const left = last ? last.way * (1 - (last.it.effect?.getComputedTiming().progress ?? 1)) : 0;
				last?.it.cancel();
				moving.delete(one);
				const from = way + left;
				if (calm.matches || Math.abs(from) < 0.5) continue;
				const it = one.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: ms, easing });
				moving.set(one, { it, way: from });
				it.onfinish = () => moving.get(one)?.it === it && moving.delete(one);
			}
		});
	});
}
