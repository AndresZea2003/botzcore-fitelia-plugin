<script lang="ts">
	import type { Snippet } from 'svelte';

	// Un formulario que no se ve ni envía nada, alrededor de donde hay opciones para elegir una. Dentro de una raíz en sombra, Chrome no
	// suelta nunca un botón de opción que se quitó, y con él se queda en memoria la pantalla entera; los de un formulario sí se van.
	let { children }: { children: Snippet } = $props();
</script>

<form onsubmit={(event) => event.preventDefault()}>{@render children()}</form>

<style>
	form {
		display: contents;
	}
</style>
