<script lang="ts">
	import { said } from '../fit/days';

	// Barras: cuánto hubo cada semana o cada día, y la meta como una raya. Se toca una y dice lo suyo; debajo, lo mismo en una tabla.
	export type Bar = { key: string; label: string; value: number; tip: string; /** Lo que lleva hoy todavía puede crecer. */ now?: boolean };
	let { bars, goal, unit, label, every = 1 }: { bars: Bar[]; goal?: number; unit: string; label: string; /** Cada cuántas se escribe su nombre. */ every?: number } = $props();
	const top = $derived(Math.max(goal ?? 0, ...bars.map((one) => one.value), 1) * 1.12);
	let chosen = $state<number>();
	const last = $derived(bars.length - 1);
	const at = $derived(chosen ?? last);
</script>

<figure>
	<figcaption><strong class="score">{said(bars[at]?.value ?? 0)}</strong><span class="quiet">{bars[at]?.tip}</span></figcaption>
	<div class="plot" role="group" aria-label={label} onpointerleave={() => (chosen = undefined)}>
		{#if goal}<span class="goal" style:bottom="{(goal / top) * 100}%"><em>{said(goal)} {unit}</em></span>{/if}
		{#each bars as one, index (one.key)}
			<button type="button" class={{ chosen: index === at }} aria-label="{one.tip}: {said(one.value)} {one.value === 1 && unit === 'entrenos' ? 'entreno' : unit}" onpointerenter={() => (chosen = index)} onfocus={() => (chosen = index)} onclick={() => (chosen = index)}><i style:height="{(one.value / top) * 100}%"></i></button>
		{/each}
	</div>
	<div class="names" aria-hidden="true">{#each bars as one, index (one.key)}<span>{(last - index) % every ? '' : one.label}</span>{/each}</div>
</figure>

<style>
	figcaption {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin-bottom: 0.75rem;

		& strong {
			font-size: 1.75rem;
		}
	}
	.plot {
		position: relative;
		display: flex;
		gap: 2px;
		height: 8.5rem;
		border-bottom: 1px solid var(--color-line-strong);
	}
	button {
		position: relative;
		display: flex;
		flex: 1;
		align-items: flex-end;
		justify-content: center;
		min-width: 0;
		height: 100%;
		cursor: default;
		outline: none;
	}
	i {
		width: min(1.375rem, 78%);
		border-radius: 4px 4px 0 0;
		background-color: var(--data-soft);
		transform-origin: bottom;
		transition: background-color 140ms var(--ease-fluid);
	}
	.chosen i {
		background-color: var(--data);
	}
	button:focus-visible i {
		outline: 2px solid var(--color-ink);
		outline-offset: 2px;
	}
	.goal {
		position: absolute;
		inset-inline: 0;
		z-index: 1;
		border-top: 1.5px dashed var(--color-muted);
		pointer-events: none;

		& em {
			position: absolute;
			right: 0;
			bottom: 0.1875rem;
			padding-inline: 0.25rem;
			border-radius: 0.25rem;
			background-color: color-mix(in oklab, var(--color-card) 82%, transparent);
			color: var(--color-muted);
			font-size: 0.75rem;
			font-style: normal;
			line-height: 1rem;
		}
	}
	.names {
		display: flex;
		gap: 2px;
		margin-top: 0.375rem;
		color: var(--color-muted);
		font-size: 0.75rem;

		& span {
			display: grid;
			flex: 1 1 0;
			justify-content: center;
			min-width: 0;
			white-space: nowrap;
		}
	}
</style>
