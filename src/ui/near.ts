import type { Attachment } from 'svelte/attachments';

/**
 * Avisa cuando esto está a punto de verse, con más de una pantalla de margen. Es como crecen las listas largas: se pinta lo que se
 * ve y poco más, y lo siguiente antes de llegar a ello, así que mil chats cuestan al abrir lo mismo que cuarenta.
 */
export const near =
	(callback: () => void): Attachment<HTMLElement> =>
	(node) => {
		// En el cuadro siguiente: preguntar por los estilos a mitad de montar un chat obliga a calcularlos todos cada vez.
		let eye: IntersectionObserver | undefined;
		const next = requestAnimationFrame(() => {
			let root = node.parentElement;
			while (root && !/auto|scroll/.test(getComputedStyle(root).overflowY)) root = root.parentElement;
			eye = new IntersectionObserver(([it]) => it.isIntersecting && callback(), { root, rootMargin: '1200px 0px' });
			eye.observe(node);
		});
		return () => {
			cancelAnimationFrame(next);
			eye?.disconnect();
		};
	};
