<script lang="ts">
	import { Avatar, Button, defaultLook, seedOf } from '@botzcore/ui';
	import Check from '@lucide/svelte/icons/check';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { crafts } from '../fit/crafts';
	import { dateLong, long_, many, said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { minutes, moveName } from '../fit/moves';
	import { dayTicks, due, eatenOn, mealsOn, weeks } from '../fit/progress';
	import { run } from '../fit/run.svelte';
	import { canCount } from '../fit/sums';
	import { mealKinds, type Habit } from '../fit/types';
	import { at, goto } from '../shell/route.svelte';
	import Dawn from '../ui/Dawn.svelte';
	import Days from '../ui/Days.svelte';
	import Dish from '../ui/Dish.svelte';
	import Energy from '../ui/Energy.svelte';
	import Figure from '../ui/Figure.svelte';
	import { art, habitArt } from '../ui/pictures';
	import Proposal from '../ui/Proposal.svelte';
	import { shell } from '../ui/shell.svelte';

	const done = $derived(fit.ticks.filter((one) => one.done).length);
	const coach = $derived(fit.coach('entreno') ?? fit.bots.find((one) => one.here));
	const doing = $derived(coach && fit.doingOf(coach.id));
	const week = $derived(weeks(fit.near.sessions, 1, fit.today)[0].many);
	const eaten = $derived(eatenOn(fit.near.meals, fit.today));
	const counts = $derived(fit.data.shows.food && canCount(fit.me));
	const meals = $derived(mealsOn(fit.near.meals, fit.today));
	const today = $derived(fit.data.habits.filter((one) => due(one, fit.today)));
	const pair = $derived(today.filter((one) => one.id === 'agua' || one.id === 'sueno'));
	const others = $derived(today.filter((one) => !pair.includes(one)));
	const plan = $derived(run.now ?? fit.routine);
	const lead = $derived(plan?.steps[0]?.move ?? fit.data.routines[0]?.steps[0]?.move ?? 'sentadilla');
	/** Cuánto se hizo de un día. Lo que falta no se señala. */
	function about(day: string) {
		if (day > fit.today) return {};
		const all = dayTicks(fit.near, day);
		const did = all.filter((one) => one.done).length;
		return { part: all.length ? did / all.length : 0, words: `${did} de ${all.length}` };
	}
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

	/** Su cara se mueve al llegar, si se le acerca el dedo y mientras hace algo. Moverla siempre gasta la batería. */
	let awake = $state(true);
	let rest: ReturnType<typeof setTimeout> | undefined;
	function greet() {
		awake = true;
		clearTimeout(rest);
		rest = setTimeout(() => (awake = false), 6000);
	}
	$effect(() => (greet(), () => clearTimeout(rest)));
</script>

{#snippet face()}
	{#if coach}<a class="bot" onpointerenter={greet} href={at(`/equipo?con=${coach.id}`)} aria-label="Hablar con {coach.name}"><Avatar avatar={coach.look} seed={seedOf(coach.id)} size={54} mood={doing?.mood ?? (fit.part === 1 ? 'happy' : 'idle')} watch quiet still={!doing && !awake} /></a>{/if}
{/snippet}

<div class="scroll"><div class="page">
	<header class="head">
		<div><h1 class="page-title">Hoy</h1><p class="quiet">{dateLong(fit.today)}</p></div>
		{#if fit.me?.days.length || week}<a class="weekly" href={at('/entreno')} aria-label="{many(week, 'entreno', 'entrenos')} esta semana"><img src={art('rayo')} alt="" /><b class="figures">{week}{fit.me?.days.length ? `/${fit.me.days.length}` : ''}</b></a>{/if}
		<div class="days"><Days day={fit.today} {about} onpick={(day) => goto(day === fit.today ? '/comidas' : `/comidas?dia=${day}`)} /></div>
	</header>
	<div class={['board', { even: !fit.waiting.length }]}>
		<div class="stack">
			{#if counts}<Energy {eaten} bot={face} />
			{:else}
				<section class="sheet dayly" aria-label="Tu día">
					<Dawn part={fit.part} label="Hoy llevas {done} de {fit.ticks.length}">{@render face()}<strong class="score">{done}</strong><span class="of">de {many(fit.ticks.length, 'cosa', 'cosas')} de hoy</span></Dawn>
				</section>
			{/if}
			{#each fit.waiting.slice(0, 2) as offer (offer.id)}<div class="sheet box"><Proposal {offer} /></div>{/each}
			{#if fit.waiting.length > 2}<Button look="bordered" label="Ver {fit.waiting.length - 2} más" href={at(`/equipo?con=${fit.waiting[2].bot}`)} />{/if}
			{#if pair.length}
				<div class={['twins', 'later', { one: pair.length === 1 }]}>
					{#each pair as one (one.id)}
						{@const n = fit.markOf(one.id)}
						<section class="sheet twin" aria-label={one.name}>
							<button type="button" class="press" onclick={() => (shell.habit = { id: one.id })}><img src={art(one.id === 'agua' ? 'agua' : 'luna')} alt="" /><strong>{one.name}</strong></button>
							<p><strong class="score">{said(n)}</strong><span class="quiet">/ {said(one.goal)} {one.unit}</span></p>
							<span class="bar" aria-hidden="true"><i style:scale="{Math.min(1, n / one.goal)} 1"></i></span>
							<div class="ways"><button type="button" class="way" aria-label="Quitar {one.name.toLowerCase()}" disabled={!n} onclick={() => more(one, -1)}><Minus size={20} strokeWidth={2.25} /></button><button type="button" class="way add" aria-label="Sumar {one.name.toLowerCase()}" onclick={() => more(one, 1)}><Plus size={20} strokeWidth={2.5} /></button></div>
						</section>
					{/each}
				</div>
			{/if}
		</div>
		<div class="rest">
			<div class="stack">
				<section class="sheet box" aria-label="Comidas de hoy">
					<header><h2 class="part-title">Comidas</h2><a class="go" href={at('/comidas')} aria-label="Ver comidas"><ChevronRight size={20} strokeWidth={2} /></a></header>
					<ul class="meals">
						{#each mealKinds as kind (kind.value)}
							{@const all = meals.filter((one) => one.kind === kind.value)}
							{@const kcal = all.reduce((sum, one) => sum + (one.kcal ?? 0), 0)}
							<li><button type="button" class="press" onclick={() => (shell.meal = all.length === 1 && kind.value !== 'algo' ? { id: all[0].id } : { kind: kind.value })}>
								<Dish items={all.flatMap((one) => one.items ?? [])} kind={kind.value} empty={!all.length} />
								<span class="fill"><strong>{kind.label}</strong>{#if all.length}<span class="quiet what">{all.map((one) => one.text).join(', ')}</span>{/if}</span>
								{#if !all.length}<span class="plus"><Plus size={20} strokeWidth={2.5} /></span>{:else if counts && kcal}<span class="kcal figures"><b>{said(kcal)}</b> kcal</span>{:else}<span class="ok"><Check size={18} strokeWidth={3} /></span>{/if}
							</button></li>
						{/each}
					</ul>
				</section>
				<section class="sheet box last">
					<header><h2 class="part-title">Hábitos</h2><button type="button" class="go" aria-label="Nuevo hábito" title="Nuevo hábito" onclick={() => (shell.habit = {})}><Plus size={20} strokeWidth={2} /></button></header>
					{#if others.length}
						<ul class="rows">
							{#each others as one (one.id)}
								{@const n = fit.markOf(one.id)}
								<li class="habit"><button type="button" class="row" onclick={() => (shell.habit = { id: one.id })}><img src={habitArt(one.name)} alt="" /><strong class="fill what">{one.name}</strong></button><button type="button" class={['tick', { done: n >= one.goal }]} aria-pressed={n >= one.goal} aria-label="{one.name}{one.goal > 1 ? `, ${n} de ${one.goal}` : ''}" onclick={() => tap(one)}>{#if n >= one.goal}<Check size={20} strokeWidth={3} />{:else if one.goal > 1}<b class="figures">{n}/{one.goal}</b>{/if}</button></li>
							{/each}
						</ul>
					{:else}<button type="button" class="pick add-first" onclick={() => (shell.habit = {})}>Añadir el primero</button>{/if}
				</section>
			</div>
			<div class="stack first">
				<section class="sheet train" aria-label="Entreno de hoy">
					<div class="stage"><Figure move={lead} still={fit.trained || !plan ? true : false} reps={3} /></div>
					<div class="words">
						{#if run.now}<h2 class="part-title">{run.now.name}</h2><p class="quiet">Lo dejaste a medias</p>
						{:else if fit.trained}<h2 class="part-title">Entreno hecho</h2><p class="quiet">{fit.trained.name}, {fit.trained.long} min</p>
						{:else if fit.routine}<h2 class="part-title">{fit.routine.name}</h2><p class="quiet">{many(fit.routine.steps.length, 'ejercicio', 'ejercicios')}, {minutes(fit.routine.steps)} min</p>
						{:else if fit.data.routines.length}<h2 class="part-title">Hoy descansas</h2><p class="quiet">Descansar también es entrenar</p>
						{:else}<h2 class="part-title">Arma tu primera rutina</h2>{/if}
					</div>
					{#if plan && !fit.trained}<ol class="moves">{#each plan.steps as one (one.id)}<li><span class="cut">{moveName(one.move)}</span><span class="figures">{one.sets} × {one.secs ? long_(one.secs) : one.reps}</span></li>{/each}</ol>{/if}
					{#if run.now}<button type="button" class="big" onclick={train}>Seguir entrenando</button>
					{:else if fit.trained}<span class="well"><Check size={20} strokeWidth={3} />Listo por hoy</span>
					{:else if fit.routine}<button type="button" class="big" onclick={train}>Entrenar</button>
					{:else if fit.data.routines.length}<button type="button" class="big calm" onclick={() => goto('/entreno')}>Entrenar igual</button>
					{:else}<button type="button" class="big" onclick={() => goto('/entreno')}>Empezar</button>{/if}
				</section>
				{#if !fit.data.team.length}
					<button type="button" class="sheet box team press" onclick={() => (shell.hiring = {})}>
						<span class="faces">{#each crafts as one (one.value)}<Avatar avatar={{ ...defaultLook, shape: one.face[0], tint: one.face[1] }} size={44} seed={one.label.length} still quiet />{/each}</span>
						<span class="part-title">Suma un bot a tu equipo</span>
					</button>
				{/if}
			</div>
		</div>
	</div>
</div></div>

<style>
	.weekly {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		height: 2.75rem;
		padding-inline: 0.625rem 0.875rem;
		border-radius: 999px;
		background-color: var(--color-card);
		box-shadow: inset 0 0 0 1px var(--color-line);
		font-size: 1rem;

		& img {
			width: 1.375rem;
			height: 1.375rem;
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: 2px;
		}
	}
	.board,
	.rest {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 0.875rem;
	}
	.stack {
		gap: 0.875rem;
	}
	.head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
	}
	.days {
		grid-column: 1 / -1;
	}
	.bot {
		display: grid;
		margin-bottom: 0.25rem;
		border-radius: 50%;

		&:focus-visible {
			outline: 3px solid currentColor;
		}
	}
	.dayly {
		display: grid;
		padding: 1.5rem 1.625rem 1.5rem;

		& strong {
			font-size: 3.125rem;
		}
		& .of {
			margin-top: 0.25rem;
			color: var(--color-muted);
			font-weight: 550;
		}
	}
	.box > header {
		margin-bottom: 0.375rem;
	}
	.go {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin: -0.625rem -0.625rem -0.625rem 0;
		border-radius: 50%;
		color: var(--color-muted);
		cursor: pointer;

		&:hover {
			color: var(--color-ink);
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: -2px;
		}
	}
	.meals {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.25rem;
		margin-bottom: -0.375rem;

		& button {
			display: flex;
			align-items: center;
			gap: 0.875rem;
			width: 100%;
			padding-block: 0.375rem;
			text-align: left;
		}
		& .fill {
			display: grid;
			flex: 1;
			min-width: 0;

			& strong {
				font-size: 1.0625rem;
				font-weight: 650;
				line-height: 1.375rem;
			}
		}
	}
	/* Lo comido y los hábitos, en dos renglones si hace falta: en uno se perdía la mitad. */
	.what {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		line-height: 1.25rem;
		text-wrap: pretty;
	}
	.kcal {
		flex: none;
		color: var(--color-muted);
		font-size: 0.875rem;

		& b {
			color: var(--color-ink);
			font-size: 1.0625rem;
			font-weight: 750;
		}
	}
	:is(.plus, .ok) {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		background-color: var(--sun-deep);
		color: var(--on-deep);
	}
	.ok {
		background-color: var(--done);
		color: var(--on-done);
	}
	.train {
		display: grid;
		grid-template-columns: 6.25rem minmax(0, 1fr);
		align-items: center;
		gap: 0.875rem 1rem;
		padding: 0.875rem;

		& .stage {
			height: 6.25rem;
			padding: 0.625rem 0.5rem 0.375rem;
			border-radius: var(--round-md);
			background-color: var(--sun);
		}
		& .part-title {
			font-size: 1.3125rem;
			line-height: 1.5625rem;
			text-wrap: balance;
		}
		& .words p {
			margin-top: 0.125rem;
			font-size: 0.9375rem;
		}
		& :is(.big, .well) {
			grid-column: 1 / -1;
			min-height: 3.25rem;
		}
	}
	.moves {
		display: none;
	}
	.well {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		border-radius: 999px;
		background-color: color-mix(in oklab, var(--done) 13%, transparent);
		color: var(--mark);
		font-weight: 700;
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
		justify-items: center;
		gap: 0.625rem;
		padding: 1rem;

		& > button {
			display: grid;
			justify-items: center;
			gap: 0.375rem;
			font-size: 1rem;
			line-height: 1.25rem;
		}
		& > button strong {
			font-weight: 650;
		}
		& img {
			width: 2.75rem;
			height: 2.75rem;
		}
		& p {
			display: flex;
			align-items: baseline;
			gap: 0.3125rem;
		}
		& p strong {
			font-size: 1.75rem;
		}
	}
	.bar {
		width: 100%;
		height: 0.4375rem;
		overflow: hidden;
		border-radius: 999px;
		background-color: var(--energy-rest);

		& i {
			display: block;
			height: 100%;
			border-radius: inherit;
			background-color: var(--done);
			transform-origin: left;
			transition: scale 320ms var(--ease-fluid);
		}
	}
	.ways {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		width: 100%;
		margin-top: 0.125rem;
	}
	.way {
		display: grid;
		place-items: center;
		height: 2.75rem;
		border-radius: 999px;
		background-color: var(--energy-rest);
		cursor: pointer;
		transition: scale 180ms var(--ease-fluid);

		&.add {
			background-color: var(--sun-deep);
			color: var(--on-deep);
		}
		&:active:not(:disabled) {
			scale: 0.94;
		}
		&:disabled {
			opacity: 0.45;
			cursor: default;
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: 2px;
		}
	}
	.habit img {
		width: 1.75rem;
		height: 1.75rem;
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
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		box-shadow: inset 0 0 0 2px var(--color-line-strong);
		font-size: 0.8125rem;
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
	/* En una sola columna: el día, el entreno, las comidas y lo demás. */
	@media (width < 60rem) {
		:is(.rest, .stack) {
			display: contents;
		}
		.board > .stack > :global(*) {
			order: -2;
		}
		.first > * {
			order: -1;
		}
		.board > .stack > .later.later {
			order: 1;
		}
		.last {
			order: 2;
		}
	}
	/* En los teléfonos más estrechos, lo de dentro del arco encoge con él. */
	@media (width < 24rem) {
		.bot {
			zoom: 0.74;
		}
	}
	@media (width < 21.5rem) {
		.bot {
			zoom: 0.5;
		}
	}
	@media (width < 48rem) {
		/* El perfil flota a la altura del título; la semana va debajo, a todo el ancho. */
		:host .page > .head {
			margin-right: 0;
		}
		.weekly {
			margin-right: var(--beside-me, 3.5rem);
		}
	}
	@media (width >= 60rem) {
		.head {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 1.125rem;
			align-items: center;
		}
		.head > div:first-child {
			grid-area: 1 / 1;
		}
		.days {
			grid-column: auto;
		}
		.weekly {
			grid-area: 1 / 1;
			justify-self: end;
		}
		.board {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 1.125rem;
		}
		.stack,
		.rest {
			gap: 1.125rem;
		}
		.rest .first {
			order: -1;
		}
	}
	/* Con sitio, tres columnas a la par: el día, la comida y el entreno. */
	@media (width >= 80rem) {
		.head {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.weekly {
			grid-column: 3;
		}
		.board {
			grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		}
		.rest {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.rest .first {
			order: 0;
		}
		/* Las tres acaban a la misma altura. */
		.even,
		.even .rest {
			align-items: stretch;
		}
		.even .stack {
			display: flex;
			flex-direction: column;

			& > :global(:last-child) {
				flex: 1;
			}
		}
		.train {
			grid-template-rows: minmax(14.5rem, 1fr) auto auto auto;
		}
		.train {
			grid-template-columns: minmax(0, 1fr);
			padding: 1rem;

			& .stage {
				/* El dibujo llena lo que haya, sin pedir más. */
				position: relative;
				align-self: stretch;
				height: auto;
				min-height: 14.5rem;
			}
			& .stage > :global(svg) {
				position: absolute;
				inset: 1.25rem;
				width: calc(100% - 2.5rem);
				height: calc(100% - 2.5rem);
			}
			& .words {
				padding-inline: 0.25rem;
			}
		}
		.moves {
			display: grid;
			gap: 0.5rem;
			padding: 0 0.25rem 0.375rem;

			& li {
				display: flex;
				justify-content: space-between;
				gap: 0.75rem;
			}
			& .figures {
				flex: none;
				color: var(--color-muted);
			}
		}
	}
</style>
