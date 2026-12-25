<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Plus from '@lucide/svelte/icons/plus';
	import { Button } from '@botzcore/ui';
	import { daySaid, isDay, said, shift } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { eatenOn, mealsOn, platesOf } from '../fit/progress';
	import { canCount } from '../fit/sums';
	import { mealKinds, parts } from '../fit/types';
	import { at, goto, page } from '../shell/route.svelte';
	import Sun from '../ui/Sun.svelte';
	import Ring from '../ui/Ring.svelte';
	import { shell } from '../ui/shell.svelte';

	const asked = $derived(page.url.searchParams.get('dia'));
	const day = $derived(isDay(asked) && asked <= fit.today ? asked : fit.today);
	const meals = $derived(mealsOn(fit.data.meals, day));
	const eaten = $derived(eatenOn(fit.data.meals, day));
	const counts = $derived(fit.data.shows.food && canCount(fit.me));
	const plate = $derived(platesOf(meals));
	const chef = $derived(fit.coach('comida'));
	const to = (other: string) => goto(other === fit.today ? '/comidas' : `/comidas?dia=${other}`);
	/** Se cuenta lo que falta, y pasado ese punto, solo lo comido: no hay nada que regañar. */
	const left = $derived(fit.goal ? fit.goal.kcal - eaten.kcal : 0);
</script>

<div class="scroll"><div class="page">
	<header class="head"><h1 class="page-title">Comidas</h1></header>
	<nav class="days sheet" aria-label="Día">
		<button type="button" class="tool" aria-label="El día antes" onclick={() => to(shift(day, -1))}><ChevronLeft size={22} strokeWidth={1.75} /></button>
		<strong aria-live="polite">{daySaid(day, fit.today)}</strong>
		<button type="button" class="tool" aria-label="El día después" disabled={day === fit.today} onclick={() => to(shift(day, 1))}><ChevronRight size={22} strokeWidth={1.75} /></button>
	</nav>
	<div class="pair">
		<div class="stack">
			{#if counts}
				<Sun left={fit.goal ? { value: left > 0 ? said(left) : '0', label: 'kcal por comer' } : { value: String(eaten.many), label: eaten.many === 1 ? 'comida' : 'comidas' }} right={{ value: `${eaten.protein} g`, label: fit.goal?.protein ? `de ${fit.goal.protein} g de proteína` : 'de proteína' }}>
					{#snippet middle()}
						<Ring part={fit.goal ? Math.min(1, eaten.kcal / fit.goal.kcal) : 0} size={shell.phone.current ? 144 : 176} label="{said(eaten.kcal)} kilocalorías{fit.goal ? ` de ${said(fit.goal.kcal)}` : ''}"><span class="kcal"><strong class="score">{said(eaten.kcal)}</strong><span>{fit.goal ? `de ${said(fit.goal.kcal)}` : 'kcal'}</span></span></Ring>
					{/snippet}
					<p class="note">{#if !fit.goal}<a href={at('/perfil')}>Pon tu estatura y tu peso</a> para estimar cuánto necesitas{:else if eaten.blind}{eaten.blind === 1 ? 'Una comida va' : `${eaten.blind} comidas van`} sin calorías{:else}Cuentas aproximadas{/if}</p>
				</Sun>
			{/if}
			<section class="sheet box" aria-label="Lo que llevó tu día">
				<div class="plate">{#each parts as one (one.value)}<div class={{ has: plate[one.value] }}><strong class="score">{plate[one.value]}</strong><span>{one.label}</span></div>{/each}</div>
			</section>
		</div>
		<div class="stack">
			<section class="sheet box">
				<ul class="rows">
					{#each mealKinds as kind (kind.value)}
						{@const all = meals.filter((one) => one.kind === kind.value)}
						{#each all as one, nth (one.id)}
							<li><button type="button" class="row" onclick={() => (shell.meal = { id: one.id })}><span class="fill"><span class="quiet">{nth ? '' : kind.label}</span><strong class="text">{one.text}</strong></span>{#if counts}<span class="figures end">{one.kcal !== undefined ? `${said(one.kcal)} kcal` : 'Sin kcal'}</span>{/if}</button></li>
						{:else}<li><button type="button" class="row empty" onclick={() => (shell.meal = { kind: kind.value, day })}><strong class="fill">{kind.label}</strong><Plus size={20} strokeWidth={2} /></button></li>{/each}
					{/each}
				</ul>
			</section>
			<button type="button" class="big" onclick={() => (shell.meal = { day })}><Plus size={22} strokeWidth={2.25} />Anotar comida</button>
			<Button look="bordered" label={chef ? `Pedir ideas a ${chef.name}` : 'Sumar un bot de comida'} onclick={() => (chef ? goto(`/equipo?con=${chef.id}`) : (shell.hiring = { craft: 'comida' }))} />
		</div>
	</div>
</div></div>

<style>
	.days {
		display: grid;
		grid-template-columns: 2.75rem 1fr 2.75rem;
		align-items: center;
		margin-bottom: 0.75rem;
		padding: 0.25rem;
		text-align: center;

		& .tool {
			width: 2.75rem;
			height: 2.75rem;
		}
		& .tool:disabled {
			opacity: 0.3;
		}
		& strong {
			font-weight: 650;
		}
	}
	.kcal {
		display: grid;
		justify-items: center;
		gap: 0.25rem;

		& strong {
			font-size: 2rem;
		}
		& span {
			color: var(--on-sun-quiet);
			font-size: 0.8125rem;
			line-height: 1rem;
		}
	}
	.note {
		color: var(--on-sun-quiet);
		font-size: 0.875rem;

		& a {
			color: var(--on-sun);
			font-weight: 600;
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	.plate {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		text-align: center;

		& div {
			display: grid;
			gap: 0.375rem;
			color: var(--color-muted);
			font-size: 0.875rem;
		}
		& strong {
			font-size: 1.625rem;
		}
		& .has strong {
			color: var(--color-ink);
		}
	}
	.text {
		overflow-wrap: anywhere;
		line-height: 1.375rem;
	}
	.end {
		flex: none;
		color: var(--color-muted);
		font-size: 0.9375rem;
	}
	.empty {
		color: var(--color-muted);
	}
	@media (width >= 48rem) {
		.days {
			max-width: 24rem;
			margin-bottom: 1rem;
		}
	}
</style>
