<script lang="ts">
	import { Button } from '@botzcore/ui';
	import { eased } from '@botzcore/ui/look';
	import { fly } from 'svelte/transition';
	import { shell } from './shell.svelte';
	import { fit } from '../fit/fit.svelte';
	import { page } from '../shell/route.svelte';

	// Lo último que se hizo, un momento, con cómo deshacerlo. No se va mientras se apunta o se llega a ello.
	let held = $state(false);
	$effect(() => {
		if (!fit.last || held) return;
		const gone = setTimeout(() => (fit.last = undefined), 7000);
		return () => clearTimeout(gone);
	});
</script>

<div class={['place', { above: ['/equipo', '/entrenar'].includes(page.url.pathname) }]} role="status">
	{#if shell.told && !fit.last}
		<div class="floating undo only" transition:fly={{ y: 12, ...eased(220) }}><span>{shell.told}</span></div>
	{/if}
	{#if fit.last}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="floating undo" transition:fly={{ y: 12, ...eased(220) }} onpointerenter={() => (held = true)} onpointerleave={() => (held = false)} onfocusin={() => (held = true)} onfocusout={() => (held = false)}>
			<span>{fit.last.said}</span>
			<Button look="bordered" size="small" label="Deshacer" onclick={() => ((held = false), void fit.undo().catch((wrong: Error) => shell.tell(wrong.message)))} />
		</div>
	{/if}
</div>

<style>
	.place {
		position: fixed;
		inset: auto 0 max(1rem, env(safe-area-inset-bottom));
		z-index: 45;
		display: grid;
		place-items: center;
		padding-inline: 1rem;
		pointer-events: none;
	}
	/* En un chat, arriba, bajo su cabecera: abajo están lo último que se dijo y donde se escribe. */
	.above {
		inset: calc(var(--under) + 7rem) 0 auto;
	}
	@media (width < 48rem) {
		.place {
			bottom: var(--fit-foot);
		}
		.above {
			inset: calc(var(--under) + 4.25rem) 0 auto;
		}
	}
	.undo {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		max-width: 100%;
		padding: 0.25rem 0.25rem 0.25rem 0.875rem;
		border-radius: var(--radius);
		font-size: 0.875rem;
		pointer-events: auto;

		&.only {
			padding: 0.5rem 0.875rem;
		}
	}
</style>
