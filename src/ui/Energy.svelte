<script lang="ts">
	import type { Snippet } from 'svelte';
	import { said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import type { Eaten } from '../fit/progress';
	import Dawn from './Dawn.svelte';

	// La energía de un día: lo comido, subiendo por el arco, y debajo lo que llevaba. Todo aproximado.
	let { eaten, bot, children }: { eaten: Eaten; bot?: Snippet; children?: Snippet } = $props();
	const goal = $derived(fit.goal);
	const three = $derived([
		{ name: 'Proteínas', has: eaten.protein, of: goal?.protein },
		{ name: 'Carbohidratos', has: eaten.carbs, of: goal?.carbs },
		{ name: 'Grasas', has: eaten.fat, of: goal?.fat }
	]);
</script>

<section class="sheet energy" aria-label="Tu energía">
	<div class="sky">
		<Dawn part={goal ? eaten.kcal / goal.kcal : 0} label="{said(eaten.kcal)} kilocalorías{goal ? ` de ${said(goal.kcal)}` : ''}">
			{@render bot?.()}
			<strong class="score">{said(eaten.kcal)}</strong>
			<span class="of">{goal ? `de ${said(goal.kcal)} kcal` : 'kcal'}</span>
		</Dawn>
	</div>
	<dl>
		{#each three as one (one.name)}
			<div>
				<dt>{one.name}</dt>
				<dd class="figures"><b>{said(one.has)}</b>{one.of ? ` / ${said(one.of)}` : ''} g</dd>
				{#if one.of}<span class="bar" aria-hidden="true"><i style:scale="{Math.min(1, one.has / one.of)} 1"></i></span>{/if}
			</div>
		{/each}
	</dl>
	{@render children?.()}
</section>

<style>
	.energy {
		display: grid;
		gap: 1.375rem;
		padding: 1.5rem 1.125rem 1.25rem;
	}
	.sky {
		display: grid;
		padding-inline: 0.5rem;
	}
	strong {
		font-size: 3.125rem;
	}
	.of {
		margin-top: 0.25rem;
		color: var(--color-muted);
		font-weight: 550;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.875rem;
		text-align: center;

		& dt {
			color: var(--color-muted);
			font-size: 0.8125rem;
			font-weight: 550;
		}
		& dd {
			font-size: 0.9375rem;
			color: var(--color-muted);
			white-space: nowrap;
		}
		& b {
			color: var(--color-ink);
			font-size: 1.0625rem;
			font-weight: 750;
		}
	}
	@media (width < 24rem) {
		strong {
			font-size: 2.5rem;
		}
		.sky {
			padding-inline: 0;
		}
		dl {
			gap: 0.5rem;

			& dd {
				font-size: 0.8125rem;
			}
			& b {
				font-size: 0.9375rem;
			}
			& dt {
				font-size: 0.75rem;
			}
		}
	}
	.bar {
		display: block;
		height: 0.4375rem;
		margin-top: 0.5rem;
		overflow: hidden;
		border-radius: 999px;
		background-color: var(--energy-rest);

		& i {
			display: block;
			height: 100%;
			border-radius: inherit;
			background-color: var(--done);
			transform-origin: left;
			transition: scale 600ms var(--ease-fluid);
		}
	}
</style>
