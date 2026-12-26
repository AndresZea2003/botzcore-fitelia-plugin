import { tick } from 'svelte';

/** Trae a la vista lo que se acaba de decir: en una ventana baja, un aviso al final del formulario no se ve. */
export const inView = (one?: Element | null) => one?.scrollIntoView({ block: 'nearest' });
/** Lo primero que está mal en un formulario, cuando ya se ha dicho. */
export async function firstWrong(form: Element) {
	await tick();
	inView(form.querySelector('.text-field:has(.wrong)'));
}
