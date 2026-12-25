<script lang="ts">
	import { Button } from '@botzcore/ui';
	import MousePointer from '@lucide/svelte/icons/mouse-pointer-2';
	import { fit } from '../fit/fit.svelte';
	import type { Bot } from '../fit/types';
	import Live from './Live.svelte';
	import { shell } from './shell.svelte';

	// La pantalla de un bot con lo que se hace con ella: ver en qué está, tomarla y devolverla.
	let { bot, room }: { bot: Bot; /** El chat desde el que se mira. */ room: string } = $props();

	let live = $state<ReturnType<typeof Live>>();
	let control = $state<'view' | 'pending' | 'mine'>('view');
	const mine = $derived(control === 'mine');
	const doing = $derived(fit.doingOf(bot.id) ?? fit.data.groups.map((one) => fit.doingOf(bot.id, one.id)).find(Boolean));
	const status = $derived(mine ? `La manejas tú. ${bot.name} espera a que se la devuelvas.` : doing ? `${doing.words}…` : 'Sin nada que hacer por ahora.');

	// Mientras la maneja la persona, a este bot no le entra nada de lo programado.
	$effect(() => {
		if (!mine) return;
		fit.taken = bot.id;
		return () => (fit.taken = undefined);
	});
	function take() {
		if (!live) return;
		if (doing || live.taken()) return shell.tell(`${bot.name} la está usando. Espera a que termine`);
		void live.take((why) => shell.tell(why || `No se pudo tomar la pantalla de ${bot.name}. Inténtalo otra vez`));
	}
</script>

<div class="status">
	<span class={['dot', { working: doing && !mine, mine }]}></span>
	<p role="status">{status}</p>
	{#if mine}<Button size="small" look="primary" label="Devolver" onclick={() => live?.release()} />
	{:else if !live?.lacking()}<Button size="small" look="bordered" icon={MousePointer} label="Tomar el control" disabled={control === 'pending'} onclick={take} />{/if}
</div>
<Live bind:this={live} bind:control {bot} {room} working={!!doing} />

<style>
	.status {
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.625rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem 0.375rem 1rem;
		border-block: 1px solid var(--color-line);
		font-size: 0.8125rem;

		& p {
			flex: 1;
			min-width: 0;
		}
	}
	.dot {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background-color: var(--color-muted);

		&.working,
		&.mine {
			background-color: var(--accent);
		}
		&.working {
			animation: beat 1.4s ease-in-out infinite;
		}
	}
	@keyframes beat {
		50% {
			opacity: 0.35;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dot.working {
			animation: none;
		}
	}
</style>
