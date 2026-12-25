import { shell } from './shell.svelte';

/** Si se pudo copiar: lo que depende de ello, como dar por contestado un comentario, espera a saberlo. */
export async function copy(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		shell.tell('Copiado');
		return true;
	} catch {
		shell.tell('El navegador no dejó copiar');
		return false;
	}
}

/** El botón de cada mensaje abre el mismo menú del clic derecho: uno para todos, y no uno por mensaje. */
export function menuHere(event: MouseEvent & { currentTarget: HTMLElement }) {
	const { right, bottom } = event.currentTarget.getBoundingClientRect();
	event.currentTarget.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: right - 8, clientY: bottom }));
}
