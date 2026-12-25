<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { at, page } from '../shell/route.svelte';
	import { lens } from './lens';
	import PlaceMenu from './PlaceMenu.svelte';
	import { shell } from './shell.svelte';

	// En el teléfono, lo de arriba: volver, o en qué diario se está; y el perfil. Flota, y lo que se desliza pasa por debajo.
	const back = $derived(page.url.pathname === '/perfil' ? '/' : page.url.pathname === '/entreno' && page.url.searchParams.get('rutina') ? '/entreno' : undefined);
</script>

<div class="top-bar">
	{#if back}<a class="round" {@attach lens} href={at(back)} aria-label="Volver" onclick={shell.back}><ChevronLeft size={24} strokeWidth={1.75} /></a>
	{:else}<span class="where"><PlaceMenu look="chip" /></span><a class="round" {@attach lens} href={at('/perfil')} aria-label="Tu perfil"><UserRound size={21} strokeWidth={1.75} /></a>{/if}
</div>

<style>
	.top-bar {
		position: fixed;
		inset: 0 0 auto;
		z-index: 19;
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		padding: calc(var(--under) + 0.625rem) max(1rem, env(safe-area-inset-right)) 0.875rem max(1rem, env(safe-area-inset-left));
		pointer-events: none;

		& > a {
			pointer-events: auto;
		}
		& > .where {
			display: flex;
			min-width: 0;
			pointer-events: auto;
		}
		/* Lo que pasa por debajo se desvanece en el papel, sin una raya que lo corte. */
		&::before {
			content: '';
			position: absolute;
			inset: 0 0 auto;
			z-index: -1;
			height: calc(var(--under) + 0.5rem);
			background: linear-gradient(var(--paper) 70%, transparent);
		}
	}
</style>
