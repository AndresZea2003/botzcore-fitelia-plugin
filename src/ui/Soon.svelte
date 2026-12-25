<script lang="ts">
	import type { Snippet } from 'svelte';

	// Lo que cuesta montar, dos cuadros después de su sitio: así lo que lo trae empieza a moverse en cuanto se toca. Una vez puesto, se queda.
	let { wait, children }: { wait: boolean; children: Snippet } = $props();
	let ready = $state(false);
	$effect.pre(() => {
		if (!wait) ready = true;
	});
	$effect(() => {
		let next = requestAnimationFrame(() => (next = requestAnimationFrame(() => (ready = true))));
		return () => cancelAnimationFrame(next);
	});
</script>

{#if ready}{@render children()}{/if}
