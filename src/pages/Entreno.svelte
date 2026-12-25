<script lang="ts">
	import { Button, ConfirmButton } from '@botzcore/ui';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Plus from '@lucide/svelte/icons/plus';
	import { dateShort, dayOf, daysSaid, long_, many, monday, said, shift, weekLetters, weekNames, weekday } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { minutes, moveName } from '../fit/moves';
	import { run } from '../fit/run.svelte';
	import { at, goto, page } from '../shell/route.svelte';
	import Figure from '../ui/Figure.svelte';
	import RoutineView from '../ui/Routine.svelte';
	import { shell } from '../ui/shell.svelte';

	const asked = $derived(page.url.searchParams.get('rutina'));
	const open = $derived(fit.routineOf(asked));
	const from = $derived(monday(fit.today));
	const week = $derived(
		weekLetters.map((letter, at) => {
			const day = shift(from, at);
			return { letter, day, at, routine: fit.data.routines.find((one) => one.days.includes(at)), done: fit.data.sessions.some((one) => dayOf(one.at) === day) };
		})
	);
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
		<header class="head"><h1 class="page-title">Entreno</h1></header>
		<div class="stack">
			<ol class="sheet box strip" aria-label="Tu semana">
				{#each week as one (one.day)}
					<li class={{ today: one.at === weekday(fit.today), done: one.done, plan: one.routine }} title={one.routine?.name} aria-label="{weekNames[one.at]}: {one.done ? 'entrenaste' : one.routine ? one.routine.name : 'libre'}"><span>{one.letter}</span><i class="score">{Number(one.day.slice(8))}</i></li>
				{/each}
			</ol>
			{#if run.now}<button type="button" class="big" onclick={() => goto('/entrenar')}>Seguir con {run.now.name}</button>{/if}
			<div class="cards">
				{#each fit.data.routines as one (one.id)}
					<article class="sheet card">
						<a class="press" href={at(`/entreno?rutina=${one.id}`)}>
							<span class="figure"><Figure move={one.steps[0]?.move ?? ''} still /></span>
							<span class="fill"><strong class="part-title">{one.name}</strong><span class="quiet">{daysSaid(one.days)}</span><span class="quiet">{many(one.steps.length, 'ejercicio', 'ejercicios')}, {minutes(one.steps)} min</span></span>
							<ChevronRight size={20} strokeWidth={1.75} />
						</a>
						{#if !run.now}<Button look="primary" label="Entrenar" onclick={() => start(one.id)} />{/if}
					</article>
				{:else}<div class="sheet box none"><span class="figure"><Figure move="sentadilla" /></span><p class="part-title">Aún no tienes rutinas</p></div>{/each}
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
								<button type="button" class="row" aria-expanded={seen === one.id} onclick={() => (seen = seen === one.id ? undefined : one.id)}><span class="fill"><strong class="cut">{one.name}</strong><span class="quiet">{dateShort(dayOf(one.at))}{one.feel ? `, ${['fácil', 'bien', 'duro'][one.feel - 1]}` : ''}</span></span><span class="quiet figures">{one.long} min</span></button>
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
	.strip {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		padding-inline: 0.75rem;

		& li {
			display: grid;
			justify-items: center;
			gap: 0.375rem;
			color: var(--color-muted);
			font-size: 0.8125rem;
			font-weight: 550;
		}
		& i {
			display: grid;
			place-items: center;
			width: 2.375rem;
			height: 2.375rem;
			border-radius: 50%;
			font-size: 1.0625rem;
			font-style: normal;
		}
		& .plan i {
			box-shadow: inset 0 0 0 2px var(--mark);
			color: var(--color-ink);
		}
		& .done i {
			background-color: var(--done);
			color: var(--on-done);
		}
		& .today span {
			color: var(--color-ink);
			font-weight: 750;
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 0.25em;
		}
	}
	.cards {
		display: grid;
		gap: inherit;
	}
	.card {
		display: grid;
		gap: 0.75rem;
		padding: 0.75rem;

		& a {
			display: flex;
			align-items: center;
			gap: 0.875rem;
		}
		& > :global(.settings-button) {
			justify-content: center;
			width: 100%;
			min-height: 2.75rem;
		}
	}
	.fill {
		display: grid;
		flex: 1;
		min-width: 0;
	}
	.figure {
		--behind: var(--sun);
		--figure-load: var(--sun-load);
		flex: none;
		width: 4.75rem;
		height: 4.75rem;
		padding: 0.5rem;
		border-radius: var(--round-md);
		background-color: var(--sun);
		color: var(--on-sun);
	}
	:global(:host([data-look='botzcore'])) .figure {
		--behind: var(--sun-deep);
		background-color: var(--sun-deep);
	}
	.none {
		display: grid;
		justify-items: center;
		gap: 0.75rem;

		& .figure {
			width: 8rem;
			height: 8rem;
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
		.cards {
			grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		}
		.none {
			grid-column: 1 / -1;
		}
		.twos {
			justify-self: start;
		}
	}
</style>
