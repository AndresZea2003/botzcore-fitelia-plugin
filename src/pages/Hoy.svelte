<script lang="ts">
	import { Avatar, Button, defaultLook, seedOf } from '@botzcore/ui';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { crafts } from '../fit/crafts';
	import { dateLong, many, said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { minutes } from '../fit/moves';
	import { due, eatenOn, mealsOn, weeks } from '../fit/progress';
	import { run } from '../fit/run.svelte';
	import { canCount } from '../fit/sums';
	import { mealKinds, type Habit } from '../fit/types';
	import { at, goto } from '../shell/route.svelte';
	import Sun from '../ui/Sun.svelte';
	import Proposal from '../ui/Proposal.svelte';
	import Ring from '../ui/Ring.svelte';
	import { shell } from '../ui/shell.svelte';

	const done = $derived(fit.ticks.filter((one) => one.done).length);
	const coach = $derived(fit.coach('entreno') ?? fit.bots.find((one) => one.here));
	const doing = $derived(coach && fit.doingOf(coach.id));
	const week = $derived(weeks(fit.data.sessions, 1, fit.today)[0].many);
	const eaten = $derived(eatenOn(fit.data.meals, fit.today));
	const counts = $derived(fit.data.shows.food && canCount(fit.me));
	const meals = $derived(mealsOn(fit.data.meals, fit.today));
	const today = $derived(fit.data.habits.filter((one) => due(one, fit.today)));
	const pair = $derived(today.filter((one) => one.id === 'agua' || one.id === 'sueno'));
	const others = $derived(today.filter((one) => !pair.includes(one)));
	const score = $derived({
		left: counts ? { value: said(eaten.kcal), label: fit.goal ? `de ${said(fit.goal.kcal)} kcal` : 'kcal' } : { value: String(new Set(meals.map((one) => one.kind)).size), label: meals.length === 1 ? 'comida' : 'comidas' },
		right: { value: String(week), label: fit.me?.days.length ? `de ${many(fit.me.days.length, 'entreno', 'entrenos')}` : week === 1 ? 'entreno' : 'entrenos' }
	});
	function train() {
		if (!run.now && fit.routine) run.start(fit.routine);
		void goto(run.now ? '/entrenar' : '/entreno');
	}
	/** Un toque suma; con todo hecho, vuelve a empezar. */
	const tap = (one: Habit) => fit.mark(one.id, fit.markOf(one.id) >= one.goal ? 0 : fit.markOf(one.id) + 1);
	const more = (one: Habit, way: 1 | -1) => {
		const n = fit.markOf(one.id);
		// El sueño se anota de una vez: el primer toque pone lo que se quiere dormir, y se ajusta.
		fit.mark(one.id, one.id === 'sueno' ? (n ? n + way * 0.5 : way > 0 ? one.goal : 0) : n + way);
	};
</script>

<div class="scroll"><div class="page">
	<header class="head"><div><h1 class="page-title">Hoy</h1><p class="quiet">{dateLong(fit.today)}</p></div></header>
	<div class="pair">
		<div class="stack">
			<Sun {...score}>
				{#snippet middle()}
					<Ring many={fit.ticks.length} {done} size={shell.phone.current ? 136 : 168} label="Hoy llevas {done} de {fit.ticks.length}">
						{#if coach}<a class="bot" href={at(`/equipo?con=${coach.id}`)} aria-label="Hablar con {coach.name}"><Avatar avatar={coach.look} seed={seedOf(coach.id)} size={shell.phone.current ? 78 : 100} mood={doing?.mood ?? (fit.part === 1 ? 'happy' : 'idle')} watch quiet /></a>
						{:else}<span class="score now">{done}<small>/{fit.ticks.length}</small></span>{/if}
					</Ring>
				{/snippet}
				<div class="todo">
					{#if run.now}
						<h2 class="score">{run.now.name}</h2><p>Lo dejaste a medias</p>
						<button type="button" class="big" onclick={train}>Seguir entrenando</button>
					{:else if fit.trained}
						<h2 class="score">Entreno hecho</h2><p>{fit.trained.name}, {fit.trained.long} min</p>
					{:else if fit.routine}
						<h2 class="score">{fit.routine.name}</h2><p>{many(fit.routine.steps.length, 'ejercicio', 'ejercicios')}, {minutes(fit.routine.steps)} min</p>
						<button type="button" class="big" onclick={train}>Entrenar</button>
					{:else if fit.data.routines.length}
						<h2 class="score">Hoy descansas</h2><p>Descansar también es entrenar</p>
						<button type="button" class="big soft" onclick={() => goto('/entreno')}>Entrenar igual</button>
					{:else}
						<h2 class="score">Arma tu primera rutina</h2>
						<button type="button" class="big" onclick={() => goto('/entreno')}>Empezar</button>
					{/if}
				</div>
			</Sun>
			{#each fit.waiting.slice(0, 2) as offer (offer.id)}<div class="sheet box"><Proposal {offer} /></div>{/each}
			{#if fit.waiting.length > 2}<Button look="bordered" label="Ver {fit.waiting.length - 2} más" href={at(`/equipo?con=${fit.waiting[2].bot}`)} />{/if}
			{#if !fit.data.team.length}
				<button type="button" class="sheet box team press" onclick={() => (shell.hiring = {})}>
					<span class="faces">{#each crafts as one (one.value)}<Avatar avatar={{ ...defaultLook, shape: one.face[0], tint: one.face[1] }} size={44} seed={one.label.length} still quiet />{/each}</span>
					<span class="part-title">Suma un bot a tu equipo</span>
				</button>
			{/if}
		</div>
		<div class="stack">
			<section class="sheet box" aria-label="Comidas de hoy">
				<div class="meals">
					{#each mealKinds as kind (kind.value)}
						{@const all = meals.filter((one) => one.kind === kind.value)}
						{@const kcal = all.reduce((sum, one) => sum + (one.kcal ?? 0), 0)}
						<button type="button" class={{ done: all.length }} onclick={() => (shell.meal = all.length === 1 && kind.value !== 'algo' ? { id: all[0].id } : { kind: kind.value })} aria-label="{kind.label}: {all.length ? all.map((one) => one.text).join(', ') : 'sin anotar'}">
							<span class="sign">{#if all.length && counts && kcal}<b class="figures">{said(kcal)}</b>{:else if all.length}<Check size={22} strokeWidth={2.5} />{:else}<Plus size={22} strokeWidth={2} />{/if}</span>
							<span>{kind.label}</span>
						</button>
					{/each}
				</div>
			</section>
			{#if pair.length}
				<div class={['twins', { one: pair.length === 1 }]}>
					{#each pair as one (one.id)}
						{@const n = fit.markOf(one.id)}
						<section class="sheet box twin" aria-label={one.name}>
							<button type="button" class="part-title" onclick={() => (shell.habit = { id: one.id })}>{one.name}</button>
							<p><strong class="score">{said(n)}</strong><span class="quiet">/ {said(one.goal)} {one.unit}</span></p>
							<span class="bar" aria-hidden="true"><i style:scale="{Math.min(1, n / one.goal)} 1"></i></span>
							<div class="ways"><button type="button" class="pick" aria-label="Quitar {one.name.toLowerCase()}" disabled={!n} onclick={() => more(one, -1)}><Minus size={20} /></button><button type="button" class="pick add" aria-label="Sumar {one.name.toLowerCase()}" onclick={() => more(one, 1)}><Plus size={20} /></button></div>
						</section>
					{/each}
				</div>
			{/if}
			<section class="sheet box">
				<header><h2 class="part-title">Hábitos</h2><button type="button" class="tool" aria-label="Nuevo hábito" title="Nuevo hábito" onclick={() => (shell.habit = {})}><Plus size={19} strokeWidth={2} /></button></header>
				{#if others.length}
					<ul class="rows">
						{#each others as one (one.id)}
							{@const n = fit.markOf(one.id)}
							<li class="habit"><button type="button" class="row" onclick={() => (shell.habit = { id: one.id })}><strong class="fill cut">{one.name}</strong></button><button type="button" class={['tick', { done: n >= one.goal }]} aria-pressed={n >= one.goal} aria-label="{one.name}{one.goal > 1 ? `, ${n} de ${one.goal}` : ''}" onclick={() => tap(one)}>{#if n >= one.goal}<Check size={22} strokeWidth={2.75} />{:else if one.goal > 1}<b class="figures">{n}/{one.goal}</b>{/if}</button></li>
						{/each}
					</ul>
				{:else}<button type="button" class="pick add-first" onclick={() => (shell.habit = {})}>Añadir el primero</button>{/if}
			</section>
		</div>
	</div>
</div></div>

<style>
	.bot {
		display: grid;
		border-radius: 50%;

		&:focus-visible {
			outline: 3px solid currentColor;
		}
	}
	.now {
		font-size: 2.75rem;

		& small {
			font-size: 1.375rem;
			opacity: 0.8;
		}
	}
	.todo {
		padding-inline: 0.375rem;

		& h2 {
			font-size: 1.625rem;
			line-height: 1.875rem;
			text-wrap: balance;
		}
		& p {
			margin-top: 0.125rem;
			color: var(--on-sun-quiet);
		}
		& .big {
			margin-top: 1rem;
		}
		& .soft {
			background-color: color-mix(in oklab, var(--on-sun) 16%, transparent);
			color: var(--on-sun);
		}
	}
	.team {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		width: 100%;
		text-align: left;
	}
	.faces {
		display: flex;

		& > :global(* + *) {
			margin-left: -0.75rem;
		}
	}
	.meals {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.25rem;

		& button {
			display: grid;
			justify-items: center;
			gap: 0.5rem;
			padding-block: 0.25rem;
			border-radius: var(--round-md);
			font-size: 0.875rem;
			font-weight: 550;
			cursor: pointer;

			&:active .sign {
				scale: 0.93;
			}
			&:focus-visible {
				outline: 2px solid var(--color-ink);
			}
		}
		& .sign {
			display: grid;
			place-items: center;
			width: 3.75rem;
			height: 3.75rem;
			border-radius: 50%;
			box-shadow: inset 0 0 0 2px var(--color-line-strong);
			color: var(--color-muted);
			transition:
				scale 180ms var(--ease-fluid),
				background-color 220ms var(--ease-fluid);
		}
		& .done .sign {
			background-color: var(--done);
			box-shadow: none;
			color: var(--on-done);
		}
		& b {
			font-weight: 700;
		}
		@media (width < 24rem) {
			& button {
				font-size: 0.75rem;
			}
		}
	}
	.twins {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: inherit;

		&.one {
			grid-template-columns: 1fr;
		}
	}
	.twin {
		display: grid;
		gap: 0.625rem;

		& > button {
			justify-self: start;
			cursor: pointer;
		}
		& p {
			display: flex;
			align-items: baseline;
			gap: 0.375rem;
		}
		& p strong {
			font-size: 2.25rem;
		}
	}
	.bar {
		height: 0.5rem;
		overflow: hidden;
		border-radius: 999px;
		background-color: var(--data-rest);

		& i {
			display: block;
			height: 100%;
			border-radius: inherit;
			background-color: var(--data);
			transform-origin: left;
			transition: scale 320ms var(--ease-fluid);
		}
	}
	.ways {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;

		& .pick:disabled {
			opacity: 0.4;
			cursor: default;
		}
	}
	.habit {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.tick {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		box-shadow: inset 0 0 0 2px var(--color-line-strong);
		font-size: 0.875rem;
		font-weight: 650;
		cursor: pointer;
		transition:
			scale 180ms var(--ease-fluid),
			background-color 220ms var(--ease-fluid);

		&:active {
			scale: 0.9;
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: 2px;
		}
		&.done {
			background-color: var(--done);
			box-shadow: none;
			color: var(--on-done);
		}
	}
	.add-first {
		width: 100%;
	}
</style>
