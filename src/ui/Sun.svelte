<script lang="ts">
	import type { Snippet } from 'svelte';

	// Lo más importante de una pantalla, sobre amarillo: un sol en medio (Ring.svelte) y, a cada lado, una cifra.
	type Side = { value: string; label: string; href?: string };
	let { middle, left, right, children }: { middle: Snippet; left?: Side; right?: Side; children?: Snippet } = $props();
</script>

{#snippet side(one: Side | undefined)}
	<div class="side">{#if one}<strong class="score">{one.value}</strong><span>{one.label}</span>{/if}</div>
{/snippet}

<section class="sun">
	<div class="sky">
		{@render side(left)}
		{@render middle()}
		{@render side(right)}
	</div>
	{@render children?.()}
</section>

<style>
	.sun {
		--behind: var(--sun);
		display: grid;
		gap: 1rem;
		padding: 1.25rem 1.125rem 1.125rem;
		border-radius: var(--radius);
		background-color: var(--sun);
		color: var(--on-sun);
		text-align: center;
	}
	:global(:host([data-look='botzcore'])) .sun {
		box-shadow: inset 0 0 0 1px var(--color-line);
	}
	.sky {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 0.5rem;
		min-height: 9.5rem;
	}
	.side {
		display: grid;
		justify-items: center;
		gap: 0.375rem;

		& strong {
			font-size: 1.625rem;
		}
		& span {
			color: var(--on-sun-quiet);
			font-size: 0.8125rem;
			font-weight: 500;
			line-height: 1.0625rem;
			text-wrap: balance;
		}
	}
	@media (width >= 48rem) {
		.sky {
			min-height: 12rem;
		}
		.side {
			& strong {
				font-size: 2.25rem;
			}
			& span {
				font-size: 0.9375rem;
				line-height: 1.1875rem;
			}
		}
	}
</style>
