<script lang="ts">
	import { Avatar, seedOf } from '@botzcore/ui';
	import { fit } from '../fit/fit.svelte';

	// La cara de un bot. Se mueve solo donde importa, que animarlos a todos cuesta.
	let { bot: id, size = 40, live = false }: { bot: string; size?: number; live?: boolean } = $props();
	const bot = $derived(fit.bot(id));
	const now = $derived(live ? fit.showing(id) : undefined);
</script>

{#if bot}<span title={now ? `${bot.name}: ${now.words}` : bot.name}><Avatar avatar={bot.look} seed={seedOf(bot.id)} {size} mood={now?.mood ?? 'idle'} still={!now} quiet /></span>{/if}

<style>
	span {
		display: grid;
		flex: none;
		place-items: center;
	}
</style>
