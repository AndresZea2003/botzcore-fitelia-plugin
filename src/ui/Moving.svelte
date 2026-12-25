<script lang="ts">
	import { Blank, Button } from '@botzcore/ui';
	import { given } from '../shell/given.svelte';
	import { move } from '../shell/move.svelte';

	// Lo que se ve al pasar de un diario a otro: nada del que se deja.
	const said = $derived(
		{
			off: { title: `${given.name} no está en «${move.stop?.name}»`, text: 'Cada diario tiene sus propios plugins. Si la pones, empieza vacía.', act: `Poner ${given.name}` },
			away: { title: `«${move.stop?.name}» no contesta`, text: 'La máquina que guarda ese diario está apagada o sin conexión.', act: 'Volver a probar' },
			denied: { title: `No puedes abrir «${move.stop?.name}»`, text: `Para usar ${given.name} ahí necesitas acceso completo. Lo da quien lo creó, en botzcore.`, act: '' }
		}[move.stop?.why ?? 'away']
	);
</script>

<main>
	{#if move.stop}
		<Blank title={said.title}>
			{said.text}
			{#snippet actions()}
				{#if said.act}<Button look="primary" label={said.act} busy={move.busy} onclick={() => void move.again()} />{/if}
				{#if move.from}<Button look={said.act ? 'bordered' : 'primary'} label="Volver a «{move.from}»" disabled={move.busy} onclick={() => void move.back()} />{/if}
			{/snippet}
		</Blank>
		{#if move.trouble}<p class="trouble" role="alert">{move.trouble}</p>{/if}
	{:else}<p class="quiet" role="status">{move.to ? `Abriendo «${move.to}»…` : 'Cambiando de diario…'}</p>{/if}
</main>

<style>
	main {
		position: fixed;
		inset: 0;
		z-index: 2;
		display: grid;
		place-content: center;
		justify-items: center;
		padding: calc(var(--under) + 1rem) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
	}
	.trouble {
		max-width: 24rem;
		color: var(--color-problem);
		text-align: center;
	}
</style>
