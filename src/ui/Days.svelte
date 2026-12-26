<script lang="ts">
	import { ToolButton } from '@botzcore/ui';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { dateLong, monday, shift, weekLetters } from '../fit/days';
	import { fit } from '../fit/fit.svelte';

	// La semana, de lunes a domingo. Cada día lleva dentro cuánto se hizo de él; el que se mira va lleno.
	type Said = { part?: number; plan?: boolean; words?: string };
	let { day, about, onpick, wander = false }: { day: string; about: (day: string) => Said; onpick?: (day: string) => void; /** Si se puede ir a otras semanas. */ wander?: boolean } = $props();
	const from = $derived(monday(day));
	const week = $derived(weekLetters.map((letter, at) => ({ letter, day: shift(from, at) })));
</script>

{#snippet inside(one: { letter: string; day: string })}
	{@const { part = 0, plan } = about(one.day)}
	<span>{one.letter}</span>
	<i class={['figures', { here: one.day === day, today: one.day === fit.today, whole: part >= 1, plan }]}>
		{#if part > 0 && part < 1}<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.25" /><circle class="part" cx="20" cy="20" r="18.25" pathLength="1" stroke-dasharray="{part} 2" /></svg>{/if}
		{Number(one.day.slice(8))}
	</i>
{/snippet}

<nav class={{ wander }} aria-label="Semana">
	{#if wander}<ToolButton label="Semana anterior" onclick={() => onpick?.(shift(day, -7))}><ChevronLeft size={20} strokeWidth={2} /></ToolButton>{/if}
	<ol>
		{#each week as one (one.day)}
			{@const words = `${dateLong(one.day)}${about(one.day).words ? `: ${about(one.day).words}` : ''}`}
			<li>
				{#if onpick}<button type="button" class="day" disabled={one.day > fit.today} aria-label={words} aria-current={one.day === day ? 'date' : undefined} onclick={() => onpick(one.day)}>{@render inside(one)}</button>
				{:else}<div class="day" role="img" aria-label={words}>{@render inside(one)}</div>{/if}
			</li>
		{/each}
	</ol>
	{#if wander}<ToolButton label="Semana siguiente" disabled={shift(from, 7) > fit.today} onclick={() => onpick?.(shift(day, 7) > fit.today ? fit.today : shift(day, 7))}><ChevronRight size={20} strokeWidth={2} /></ToolButton>{/if}
</nav>

<style>
	nav.wander i {
		width: min(2.25rem, 84%);
	}
	nav.wander {
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr) 2.25rem;
		align-items: center;

		& :global(.tool) {
			width: 2.25rem;
			height: 2.75rem;
			margin-top: 1.25rem;
		}
		& :global(.tool:disabled) {
			opacity: 0.25;
		}
	}
	ol {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
	}
	.day {
		display: grid;
		justify-items: center;
		gap: 0.375rem;
		width: 100%;
		padding-block: 0.125rem;
		color: var(--color-muted);
		font-size: 0.8125rem;
		font-weight: 600;

		&:is(button) {
			cursor: pointer;
		}
		&:disabled {
			cursor: default;
		}
		&:disabled i {
			opacity: 0.55;
		}
		&:focus-visible {
			outline: none;
		}
		&:focus-visible i {
			outline: 2px solid var(--color-ink);
			outline-offset: 2px;
		}
	}
	i {
		position: relative;
		display: grid;
		place-items: center;
		width: min(2.5rem, 88%);
		aspect-ratio: 1;
		border-radius: 50%;
		color: var(--color-ink);
		font-size: 1rem;
		font-style: normal;
		font-weight: 650;
		transition: background-color 220ms var(--ease-fluid);
	}
	.plan {
		background-color: var(--sun-deep);
	}
	.whole {
		background-color: var(--done);
		color: var(--on-done);
	}
	.here {
		background-color: var(--color-ink);
		color: var(--color-page);
	}
	.here.whole {
		box-shadow:
			0 0 0 2px var(--color-page),
			0 0 0 4.5px var(--done);
	}
	svg {
		position: absolute;
		inset: 0;
		fill: none;
		rotate: -90deg;
	}
	circle {
		stroke: var(--color-line);
		stroke-width: 3;
	}
	.part {
		stroke: var(--done);
		stroke-linecap: round;
	}
	.here svg {
		inset: -4.5px;
	}
</style>
