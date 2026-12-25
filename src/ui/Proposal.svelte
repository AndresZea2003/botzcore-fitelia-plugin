<script lang="ts">
	import { Button } from '@botzcore/ui';
	import Check from '@lucide/svelte/icons/check';
	import { dateLong, daysSaid, long_, many, said, upper } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { minutes, moveName } from '../fit/moves';
	import { labelOf, mealKinds, type Proposal } from '../fit/types';
	import Face from './Face.svelte';

	// Lo que un bot propone, y la decisión de la persona. Nada cambia hasta que dice que sí.
	let { offer, bare = false }: { offer: Proposal; /** Dentro de su chat: quién lo trae ya se ve. */ bare?: boolean } = $props();
	const over = $derived(offer.does === 'rutina' ? fit.routineOf(offer.over) : undefined);
	const title = $derived(
		offer.does === 'rutina' ? offer.routine.name : offer.does === 'comida' ? offer.meal.text : offer.does === 'habito' ? offer.habit.name : offer.goal.text
	);
	const about = $derived(
		offer.does === 'rutina'
			? `${over ? 'Cambia tu rutina' : 'Rutina nueva'}, ${minutes(offer.routine.steps)} min`
			: offer.does === 'comida'
				? `${offer.over ? 'Completa' : 'Anota'}: ${labelOf(mealKinds, offer.meal.kind).toLowerCase()}`
				: offer.does === 'habito'
					? `Hábito nuevo${offer.habit.goal > 1 ? `, ${said(offer.habit.goal)} ${offer.habit.unit} al día` : ''}`
					: offer.goal.until
						? `Meta para el ${dateLong(offer.goal.until).toLowerCase()}`
						: 'Meta nueva'
	);
	const yes = { rutina: 'Usar', comida: 'Anotar', habito: 'Agregar', meta: 'Agregar' };
</script>

<article class={['offer', { bare }]} aria-label="Propuesta: {title}">
	{#if !bare}<header><Face bot={offer.bot} size={32} /><p>{offer.said.replace(/[*_`#]+/g, '') || `${fit.bot(offer.bot)?.name ?? 'Un bot'} te propone esto.`}</p></header>{/if}
	<div class="what">
		<strong>{title}</strong>
		<span class="quiet">{upper(about)}</span>
		{#if offer.does === 'rutina'}
			<span class="quiet">{daysSaid(offer.routine.days)}</span>
			<ul>{#each offer.routine.steps as step (step.id)}<li><span class="cut">{moveName(step.move)}</span><span class="figures">{step.sets} × {step.secs ? long_(step.secs) : step.reps}{step.kg ? `, ${said(step.kg)} kg` : ''}</span></li>{/each}</ul>
		{:else if offer.does === 'comida' && offer.meal.kcal && fit.data.shows.food}
			<span class="figures">Unas {said(offer.meal.kcal)} kcal{offer.meal.protein ? ` y ${offer.meal.protein} g de proteína` : ''}</span>
		{:else if offer.does === 'habito' && offer.habit.days.length < 7}<span class="quiet">{daysSaid(offer.habit.days)}</span>{/if}
	</div>
	{#if offer.state}<p class="quiet settled">{#if offer.state === 'si'}<Check size={15} strokeWidth={2.25} />Aprobado{:else}Descartado{/if}</p>
	{:else}<div class="ends"><Button look="bordered" label="No" onclick={() => fit.reject(offer.id)} /><Button look="primary" label={yes[offer.does]} onclick={() => fit.approve(offer.id)} /></div>{/if}
</article>

<style>
	.offer {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.75rem;

		& p {
			display: -webkit-box;
			overflow: hidden;
			line-clamp: 3;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 3;
			line-height: 1.375rem;
		}
	}
	.what {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		padding: 0.75rem 0.875rem;
		border-radius: var(--round-md);
		background-color: color-mix(in oklab, var(--color-ink) 6%, transparent);

		& strong {
			font-weight: 650;
			line-height: 1.375rem;
		}
	}
	ul {
		display: grid;
		gap: 0.25rem;
		margin-top: 0.5rem;
		font-size: 0.9375rem;

		& li {
			display: flex;
			justify-content: space-between;
			gap: 0.75rem;
		}
		& .figures {
			flex: none;
		}
	}
	.ends {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;

		& > :global(*) {
			width: 100%;
			justify-content: center;
		}
	}
	.settled {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
</style>
