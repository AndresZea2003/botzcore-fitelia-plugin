<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { daySaid, isDay, monday, said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { foodOf, unitFor } from '../fit/foods';
	import { eatenOn, mealsOn, platesOf } from '../fit/progress';
	import { canCount } from '../fit/sums';
	import { mealKinds, parts } from '../fit/types';
	import { at, goto, page } from '../shell/route.svelte';
	import Days from '../ui/Days.svelte';
	import Dish from '../ui/Dish.svelte';
	import Energy from '../ui/Energy.svelte';
	import Face from '../ui/Face.svelte';
	import { partArt } from '../ui/pictures';
	import { shell } from '../ui/shell.svelte';

	const asked = $derived(page.url.searchParams.get('dia'));
	const day = $derived(isDay(asked) && asked <= fit.today ? asked : fit.today);
	const pool = $derived(monday(day) >= fit.near.from ? fit.near.meals : fit.data.meals);
	const meals = $derived(mealsOn(pool, day));
	const eaten = $derived(eatenOn(pool, day));
	const counts = $derived(fit.data.shows.food && canCount(fit.me));
	const plate = $derived(platesOf(meals));
	const chef = $derived(fit.coach('comida'));
	const to = (other: string) => goto(other === fit.today ? '/comidas' : `/comidas?dia=${other}`);
	function about(one: string) {
		const all = eatenOn(pool, one);
		return { part: counts && fit.goal ? all.kcal / fit.goal.kcal : Math.min(1, all.many / 3), words: `${all.many} ${all.many === 1 ? 'comida' : 'comidas'}` };
	}
</script>

<div class="scroll"><div class="page">
	<header class="head dated"><h1 class="page-title">Comidas</h1><Days {day} {about} onpick={to} wander /></header>
	<div class="board">
		<div class="stack">
			{#if counts}
				<Energy {eaten}><p class="note">{#if !fit.goal}<a href={at('/perfil')}>Pon tu estatura y tu peso</a> para estimar cuánto necesitas{:else if eaten.blind}{eaten.blind === 1 ? 'Una comida va' : `${eaten.blind} comidas van`} sin calorías{:else}Cuentas aproximadas{/if}</p></Energy>
			{/if}
			<section class="sheet box plate" aria-label="Lo que llevó tu día">
				{#each parts as one (one.value)}<div class={{ has: plate[one.value] }}><span class="pic"><img src={partArt[one.value]} alt="" />{#if plate[one.value]}<b class="figures">{plate[one.value]}</b>{/if}</span><span>{one.label}</span></div>{/each}
			</section>
		</div>
		<div class="stack">
			<h2 class="hidden-words">{daySaid(day, fit.today)}</h2>
			<div class="cards">
				{#each mealKinds as kind (kind.value)}
					{@const all = meals.filter((one) => one.kind === kind.value)}
					{@const kcal = all.reduce((sum, one) => sum + (one.kcal ?? 0), 0)}
					<section class={['sheet', 'meal', { empty: !all.length }]} aria-label={kind.label}>
						{#if all.length}
							<header><h3 class="part-title">{kind.label}</h3>{#if counts && kcal}<span class="kcal figures"><b>{said(kcal)}</b> kcal</span>{/if}<button type="button" class="add" aria-label="Añadir a {kind.label.toLowerCase()}" onclick={() => (shell.meal = { kind: kind.value, day })}><Plus size={18} strokeWidth={2.5} /></button></header>
							{#each all as one (one.id)}
								<button type="button" class="press eaten" aria-label="Cambiar {one.text}" onclick={() => (shell.meal = { id: one.id })}>
									{#each one.items ?? [] as it (it.food)}
										{@const food = foodOf(it.food)}
										{#if food}<span class="item"><Dish food={it.food} size={44} /><span class="fill"><strong class="cut">{food.name}</strong><span class="quiet">{said(it.n)} {unitFor(food.unit, it.n)}</span></span>{#if counts}<span class="figures much">{said(Math.round((food.kcal * it.n) / 5) * 5)}</span>{/if}</span>{/if}
									{:else}<span class="item"><Dish size={44} /><span class="fill"><strong class="text">{one.text}</strong></span>{#if counts}<span class="figures much">{one.kcal !== undefined ? said(one.kcal) : 'Sin kcal'}</span>{/if}</span>{/each}
								</button>
							{/each}
						{:else}<button type="button" class="press none" onclick={() => (shell.meal = { kind: kind.value, day })}><Dish kind={kind.value} empty /><strong class="part-title">{kind.label}</strong><span class="add"><Plus size={20} strokeWidth={2.5} /></span></button>{/if}
					</section>
				{/each}
			</div>
			<div class="ends">
				<button type="button" class="big" onclick={() => (shell.meal = { day })}><Plus size={22} strokeWidth={2.5} />Anotar comida</button>
				<button type="button" class="big calm" onclick={() => (chef ? goto(`/equipo?con=${chef.id}`) : (shell.hiring = { craft: 'comida' }))}>{#if chef}<Face bot={chef.id} size={32} />Pedir ideas a {chef.name}{:else}Sumar un bot de comida{/if}</button>
			</div>
		</div>
	</div>
</div></div>

<style>
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 0.875rem;
	}
	.stack,
	.cards {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.875rem;
	}
	.note {
		margin-top: -0.375rem;
		color: var(--color-muted);
		font-size: 0.8125rem;
		text-align: center;

		& a {
			color: var(--color-ink);
			font-weight: 650;
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	.plate {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		text-align: center;

		& > div {
			display: grid;
			justify-items: center;
			gap: 0.5rem;
			color: var(--color-muted);
			font-size: 0.875rem;
			font-weight: 550;
		}
		& .pic {
			position: relative;
			display: grid;
			place-items: center;
			width: 3.25rem;
			height: 3.25rem;
			border-radius: 50%;
			background-color: var(--tile);
		}
		& img {
			width: 62%;
			filter: grayscale(1);
			opacity: 0.4;
		}
		& .has {
			color: var(--color-ink);

			& img {
				filter: none;
				opacity: 1;
			}
		}
		& b {
			position: absolute;
			top: -0.125rem;
			right: -0.25rem;
			display: grid;
			place-items: center;
			min-width: 1.375rem;
			height: 1.375rem;
			padding-inline: 0.25rem;
			border-radius: 999px;
			background-color: var(--done);
			color: var(--on-done);
			font-size: 0.8125rem;
			font-weight: 750;
		}
	}
	.meal {
		padding: 0.875rem 1.125rem;

		& header {
			display: flex;
			align-items: center;
			gap: 0.75rem;
			margin-bottom: 0.25rem;

			& h3 {
				flex: 1;
			}
		}
	}
	.kcal {
		color: var(--color-muted);
		font-size: 0.875rem;

		& b {
			color: var(--color-ink);
			font-size: 1.0625rem;
			font-weight: 750;
		}
	}
	.add {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		background-color: var(--sun-deep);
		color: var(--on-deep);
		cursor: pointer;

		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: 2px;
		}
	}
	.eaten {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
		text-align: left;
	}
	.eaten + .eaten {
		margin-top: 0.25rem;
		padding-top: 0.25rem;
		border-top: 1px solid var(--color-line);
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding-block: 0.3125rem;
	}
	.fill {
		display: grid;
		flex: 1;
		min-width: 0;

		& strong {
			font-weight: 600;
			line-height: 1.25rem;
		}
	}
	.text {
		overflow-wrap: anywhere;
	}
	.much {
		flex: none;
		color: var(--color-muted);
		font-weight: 600;
	}
	.none {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		width: 100%;
		text-align: left;

		& strong {
			flex: 1;
		}
	}
	.ends {
		display: grid;
		gap: 0.625rem;

		& .calm {
			font-size: 1rem;
			font-weight: 650;
		}
	}
	@media (width >= 48rem) {
		.ends {
			grid-template-columns: 1fr 1fr;
			gap: inherit;
		}
	}
	@media (width >= 60rem) {
		.board {
			grid-template-columns: minmax(20rem, 5fr) minmax(0, 8fr);
			gap: 1.125rem;
		}
		.stack,
		.cards {
			gap: 1.125rem;
		}
	}
	@media (width >= 80rem) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
