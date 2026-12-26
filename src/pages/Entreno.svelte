<script lang="ts">
	import { Button, ConfirmButton } from '@botzcore/ui';
	import Plus from '@lucide/svelte/icons/plus';
	import { dateShort, dayOf, daysSaid, long_, many, said, weekday } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { minutes, moveName } from '../fit/moves';
	import { weeks } from '../fit/progress';
	import { run } from '../fit/run.svelte';
	import type { Routine } from '../fit/types';
	import { at, goto, page } from '../shell/route.svelte';
	import Days from '../ui/Days.svelte';
	import Figure from '../ui/Figure.svelte';
	import RoutineView from '../ui/Routine.svelte';
	import { shell } from '../ui/shell.svelte';

	const asked = $derived(page.url.searchParams.get('rutina'));
	const open = $derived(fit.routineOf(asked));
	function about(day: string) {
		const done = (day >= fit.near.from ? fit.near : fit.data).sessions.find((one) => dayOf(one.at) === day);
		const routine = day >= fit.today ? fit.data.routines.find((one) => one.days.includes(weekday(day))) : undefined;
		return { part: done ? 1 : 0, plan: !done && !!routine, words: done ? 'entrenaste' : (routine?.name ?? 'libre') };
	}
	const did = $derived(weeks(fit.near.sessions, 1, fit.today)[0]);
	/** La que toca antes, primero. */
	const turn = (one: Routine) => Math.min(...one.days.map((day) => (day - weekday(fit.today) + 7) % 7), 8);
	const routines = $derived([...fit.data.routines].sort((a, b) => turn(a) - turn(b)));
	const coach = $derived(fit.coach('entreno'));
	let all = $state(false);
	const past = $derived([...fit.data.sessions].sort((a, b) => b.at - a.at));
	let seen = $state<string>();
	function start(id: string) {
		const routine = fit.routineOf(id);
		if (!run.now && routine) run.start(routine);
		void goto('/entrenar');
	}
</script>

{#if asked}
	{#key open?.id ?? asked}<RoutineView routine={open} />{/key}
{:else}
	<div class="scroll"><div class="page">
		<header class="head dated"><h1 class="page-title">Entreno</h1><Days day={fit.today} {about} /></header>
		<div class="stack">
			<div class="top">
				<p>{#if did.many}<b>{many(did.many, 'entreno', 'entrenos')}</b> y <b>{did.minutes} min</b> esta semana{:else if fit.routine && !fit.trained}Hoy toca <b>{fit.routine.name}</b>{:else}Esta semana está por estrenar{/if}</p>
			</div>
			{#if run.now}<button type="button" class="big" onclick={() => goto('/entrenar')}>Seguir con {run.now.name}</button>{/if}
			<div class="cards">
				{#each routines as one, nth (one.id)}
					<article class="sheet card">
						<a class="press" href={at(`/entreno?rutina=${one.id}`)}>
							<span class="figure">{#each one.steps.slice(0, 4) as step, at (step.id)}<span><Figure move={step.move} still={nth > 0 || at > 0} reps={3} /></span>{/each}</span>
							<span class="fill"><strong class="part-title">{one.name}</strong><span class="quiet">{daysSaid(one.days)}</span><span class="quiet">{many(one.steps.length, 'ejercicio', 'ejercicios')}, {minutes(one.steps)} min</span></span>
						</a>
						{#if !run.now}<button type="button" class={['big', { soft: nth }]} onclick={() => start(one.id)}>Entrenar</button>{/if}
					</article>
				{:else}<div class="sheet box none"><span class="figure"><Figure move="sentadilla" reps={3} /></span><p class="part-title">Aún no tienes rutinas</p></div>{/each}
			</div>
			<div class="twos">
				<Button look="bordered" icon={Plus} label="Nueva rutina" href={at('/entreno?rutina=nueva')} />
				<Button look="bordered" label={coach ? `Pedirla a ${coach.name}` : 'Sumar un entrenador'} onclick={() => (coach ? goto(`/equipo?con=${coach.id}`) : (shell.hiring = { craft: 'entreno' }))} />
			</div>
			{#if past.length}
				<section class="sheet box">
					<header><h2 class="part-title">Lo que has entrenado</h2></header>
					<ul class="rows">
						{#each all ? past : past.slice(0, 5) as one (one.id)}
							<li>
								<button type="button" class="row" aria-expanded={seen === one.id} onclick={() => (seen = seen === one.id ? undefined : one.id)}><span class="mini"><Figure move={one.done[0]?.move ?? ''} still /></span><span class="fill"><strong class="cut">{one.name}</strong><span class="quiet">{dateShort(dayOf(one.at))}{one.feel ? `, ${['fácil', 'bien', 'duro'][one.feel - 1]}` : ''}</span></span><span class="quiet figures">{one.long} min</span></button>
								{#if seen === one.id}
									<div class="seen"><ul>{#each one.done as it, nth (nth)}<li><span class="cut">{moveName(it.move)}</span><span class="figures">{it.sets.map((set) => (set.secs ? long_(set.secs) : `${set.reps}${set.kg ? `×${said(set.kg)}` : ''}`)).join(' · ')}</span></li>{/each}</ul><ConfirmButton size="small" label="Quitar" asked="¿Quitarlo?" tone="danger" onconfirm={() => fit.dropSession(one.id)} /></div>
								{/if}
							</li>
						{/each}
					</ul>
					{#if !all && past.length > 5}<Button look="bordered" size="small" label="Ver todo" onclick={() => (all = true)} />{/if}
				</section>
			{/if}
		</div>
	</div></div>
{/if}

<style>
	.top {
		display: grid;
		gap: 0.875rem;

		& p {
			color: var(--color-muted);
			text-align: center;
		}
		& b {
			color: var(--color-ink);
			font-weight: 700;
		}
	}
	.cards {
		display: grid;
		gap: inherit;
	}
	.card {
		display: grid;
		align-content: space-between;
		gap: 0.875rem;
		padding: 0.875rem;

		& a {
			display: flex;
			align-items: center;
			gap: 1rem;
		}
		& .part-title {
			font-size: 1.3125rem;
			line-height: 1.5625rem;
		}
		& .quiet {
			font-size: 0.9375rem;
		}
		& .big {
			min-height: 3rem;
			font-size: 1.0625rem;
		}
		& .soft {
			background-color: var(--sun-deep);
			color: var(--on-deep);
		}
	}
	.fill {
		display: grid;
		flex: 1;
		min-width: 0;
	}
	.figure {
		flex: none;
		width: 6.25rem;
		height: 6.25rem;
		padding: 0.625rem 0.5rem 0.375rem;
		border-radius: var(--round-md);
		background-color: var(--sun);
		color: var(--on-sun);
	}
	.card .figure span:not(:first-child) {
		display: none;
	}
	.mini {
		flex: none;
		width: 3rem;
		height: 3rem;
		padding: 0.25rem;
		border-radius: 0.9rem;
		background-color: var(--tile);
	}
	.none {
		display: grid;
		justify-items: center;
		gap: 0.75rem;

		& .figure {
			width: 9rem;
			height: 9rem;
		}
	}
	.twos {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;

		& > :global(*) {
			justify-content: center;
			min-height: 2.75rem;
		}
	}
	.seen {
		display: grid;
		justify-items: start;
		gap: 0.625rem;
		padding-bottom: 0.875rem;

		& ul {
			display: grid;
			gap: 0.375rem;
			width: 100%;
		}
		& li {
			display: flex;
			justify-content: space-between;
			gap: 0.75rem;
			font-size: 0.9375rem;
		}
		& .figures {
			color: var(--color-muted);
		}
	}
	@media (width >= 48rem) {
		.top p {
			font-size: 1.0625rem;
			text-align: left;
		}
		.cards {
			grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		}
		/* Con sitio, el ejercicio se ve en grande. */
		.card a {
			display: grid;
			gap: 0.875rem;
		}
		.card .figure {
			width: 100%;
			height: 9.5rem;
			padding: 1rem 0.75rem;
		}
		.card .figure {
			display: grid;
			grid-auto-columns: minmax(0, 1fr);
			grid-auto-flow: column;
			gap: 0.25rem;
		}
		.card .figure span:not(:first-child) {
			display: block;
		}
		.card .figure span {
			min-height: 0;
		}
		.card .fill {
			padding-inline: 0.25rem;
		}
		.none {
			grid-column: 1 / -1;
		}
		.twos {
			justify-self: start;
		}
	}
</style>
