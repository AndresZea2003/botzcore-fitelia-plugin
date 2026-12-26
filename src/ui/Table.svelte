<script lang="ts">
	import type { Snippet } from 'svelte';
	import Chart from '@lucide/svelte/icons/chart-column';
	import Rows from '@lucide/svelte/icons/table-2';

	// Un gráfico con su nombre, que se puede leer también como tabla.
	let { title, heads, rows, children, choose }: { title: string; heads: [string, string]; rows: [string, string][]; children: Snippet; choose?: Snippet } = $props();
	let table = $state(false);
</script>

<section class="sheet box">
	<header>
		{#if choose}{@render choose()}{:else}<h2 class="part-title">{title}</h2>{/if}
		<button type="button" class="tool" aria-pressed={table} aria-label={table ? 'Ver el gráfico' : 'Ver los números'} title={table ? 'Ver el gráfico' : 'Ver los números'} onclick={() => (table = !table)}>{#if table}<Chart size={17} strokeWidth={1.75} />{:else}<Rows size={17} strokeWidth={1.75} />{/if}</button>
	</header>
	{#if table}
		<div class="all">
			<table class="figures">
				<caption class="hidden-words">{title}</caption>
				<thead><tr><th scope="col">{heads[0]}</th><th scope="col">{heads[1]}</th></tr></thead>
				<tbody>{#each rows as [name, value], at (at)}<tr><th scope="row">{name}</th><td>{value}</td></tr>{/each}</tbody>
			</table>
		</div>
	{:else}{@render children()}{/if}
</section>

<style>
	/* Pequeño a la vista y cómodo para el dedo. */
	.tool {
		position: relative;

		&::after {
			position: absolute;
			inset: -0.5rem;
			content: '';
		}
	}
	.all {
		max-height: 13rem;
		overflow-y: auto;
	}
	table {
		width: 100%;
		font-size: 0.875rem;
	}
	:is(th, td) {
		height: 2.25rem;
		border-bottom: 1px solid var(--color-line);
		font-weight: 450;
		text-align: left;

		&:last-child {
			text-align: right;
		}
	}
	thead th {
		position: sticky;
		top: 0;
		background-color: var(--color-card);
		color: var(--color-muted);
	}
</style>
