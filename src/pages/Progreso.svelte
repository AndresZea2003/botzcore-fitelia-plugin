<script lang="ts">
	import { Button, Select } from '@botzcore/ui';
	import Dumbbell from '@lucide/svelte/icons/dumbbell';
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';
	import { dateShort, dayOf, many, said, shift } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { moveName } from '../fit/moves';
	import { best, due, eatenDays, marked, practised, smooth, weeks } from '../fit/progress';
	import { canCount } from '../fit/sums';
	import { goto } from '../shell/route.svelte';
	import Bars from '../ui/Bars.svelte';
	import Curve from '../ui/Curve.svelte';
	import { shell } from '../ui/shell.svelte';
	import Table from '../ui/Table.svelte';
	import Tick from '../ui/Tick.svelte';

	const all = $derived(weeks(fit.near.sessions, 8, fit.today));
	const week = $derived(all.at(-1)!);
	const counts = $derived(fit.data.shows.food && canCount(fit.me));
	const food = $derived(eatenDays(fit.near.meals, 14, fit.today));
	const eats = $derived(food.filter((one) => one.kcal));
	const moves = $derived(practised(fit.data.sessions));
	let asked = $state('');
	const move = $derived(moves.includes(asked) ? asked : (moves[0] ?? ''));
	const lift = $derived(move ? best(fit.data.sessions, move) : undefined);
	const weighs = $derived(fit.data.shows.weight && canCount(fit.me));
	const weights = $derived([...fit.data.weights].sort((a, b) => (a.id < b.id ? -1 : 1)).slice(-120));
	const days = $derived(Array.from({ length: 28 }, (_, at) => shift(fit.today, at - 27)));
	const habits = $derived(fit.data.habits.map((habit) => ({ habit, days: days.map((day) => ({ day, on: due(habit, day), n: marked(fit.near.marks, day, habit.id) })) })));
	// La que se logra se queda unos segundos, por si fue sin querer, y pasa a las logradas.
	let leaving = $state<string[]>([]);
	const goals = $derived(fit.data.goals.filter((one) => !one.done || leaving.includes(one.id)));
	const reached = $derived(fit.data.goals.filter((one) => one.done && !leaving.includes(one.id)).sort((a, b) => b.done! - a.done!));
	const stay = (id: string) => (leaving = leaving.filter((one) => one !== id));
	function reach(id: string, done: boolean) {
		stay(id);
		if (done) leaving.push(id);
		fit.tickGoal(id);
	}
</script>

<div class="scroll"><div class="page">
	<header class="head"><h1 class="page-title">Progreso</h1></header>
	<p class="say">{#if week.many}Esta semana: <strong>{many(week.many, 'entreno', 'entrenos')}</strong> y <strong>{many(week.minutes, 'minuto', 'minutos')}</strong>.{:else if fit.data.sessions.length}Llevas <strong>{many(fit.data.sessions.length, 'entreno', 'entrenos')}</strong> en total.{:else}Aquí verás cómo avanzas cuando empieces a anotar.{/if}</p>
	<div class="pair">
		<Table title="Entrenos por semana" heads={['Semana del', 'Entrenos']} rows={all.toReversed().map((one) => [dateShort(one.from), String(one.many)])}>
			{#if fit.data.sessions.length}<Bars label="Entrenos por semana" unit={fit.me?.days.length === 1 ? 'entreno' : 'entrenos'} goal={fit.me?.days.length || undefined} every={2} bars={all.map((one, at) => ({ key: one.from, label: at === 7 ? 'Esta' : dateShort(one.from), value: one.many, tip: at === 7 ? 'esta semana' : `la semana del ${dateShort(one.from)}` }))} />
			{:else}<div class="empty"><p class="quiet">Haz un entreno y verás aquí tus semanas</p><Button look="bordered" icon={Dumbbell} label="Ver mis rutinas" onclick={() => void goto('/entreno')} /></div>{/if}
		</Table>
		{#if counts}
			<Table title="Calorías por día" heads={['Día', 'kcal']} rows={food.toReversed().map((one) => [dateShort(one.day), one.many ? `${said(one.kcal)}${one.blind ? ' (incompleto)' : ''}` : 'Sin anotar'])}>
				{#if eats.length}<Bars label="Calorías por día" unit="kcal" goal={fit.goal?.kcal} every={3} bars={food.map((one, at) => ({ key: one.day, label: at === 13 ? 'Hoy' : dateShort(one.day), value: one.kcal, tip: `kcal ${at === 13 ? 'hoy' : `el ${dateShort(one.day)}`}` }))} />
				{:else}<div class="empty"><p class="quiet">Anota una comida y verás aquí tus días</p><Button look="bordered" icon={Plus} label="Anotar comida" onclick={() => (shell.meal = {})} /></div>{/if}
			</Table>
		{/if}
		{#if lift && lift.points.length > 1}
			<Table title={moveName(move)} heads={['Día', lift.unit]} rows={lift.points.toReversed().map((one) => [dateShort(one.day), said(one.value)])}>
				{#snippet choose()}<div class="choose"><Select bind:value={() => move, (to) => (asked = to)} options={moves.map((one) => ({ value: one, label: moveName(one) }))} label="Ejercicio" /></div>{/snippet}
				<Curve points={lift.points} unit={lift.unit} label="Lo mejor de cada día en {moveName(move)}" />
			</Table>
		{/if}
		{#if weighs}
			<Table title="Peso" heads={['Día', 'kg']} rows={weights.toReversed().map((one) => [dateShort(one.id), said(one.kg)])}>
				{#if weights.length > 1}<Curve points={smooth(weights)} dots={weights.map((one) => ({ day: one.id, value: one.kg }))} unit="kg" about="media de la semana" label="Tu peso, en media de siete días" />
				{:else if weights.length}<p class="score only">{said(weights[0].kg)} kg</p>{/if}
				<div class="under"><Button look="bordered" icon={Plus} label="Anotar peso" onclick={() => (shell.weighing = true)} /></div>
			</Table>
		{/if}
		{#if habits.length}
			<section class="sheet box">
				<header><h2 class="part-title">Hábitos, últimos 28 días</h2></header>
				<ul class="habits">
					{#each habits as { habit, days } (habit.id)}
						{@const did = days.filter((one) => one.n >= habit.goal).length}
						<li><span class="cut">{habit.name}</span><span class="quiet figures">{many(did, 'día', 'días')}</span><span class="dots" role="img" aria-label="{did} de los últimos 28 días">{#each days as one (one.day)}<i class={{ done: one.n >= habit.goal, some: one.n > 0 && one.n < habit.goal, off: !one.on }} title="{dateShort(one.day)}: {said(one.n)} {habit.unit}"></i>{/each}</span></li>
					{/each}
				</ul>
			</section>
		{/if}
		<section class="sheet box">
			<header><h2 class="part-title">Metas</h2><button type="button" class="tool" aria-label="Nueva meta" title="Nueva meta" onclick={() => (shell.goal = true)}><Plus size={19} strokeWidth={2} /></button></header>
			{#if goals.length}
				<ul class="rows">{#each goals as one (one.id)}<li class="row"><span class="fill"><Tick checked={!!one.done} leaving={leaving.includes(one.id)} onchange={(done) => reach(one.id, done)} ongone={() => stay(one.id)}>{one.text}</Tick>{#if one.until && !one.done}<span class="quiet day">Para el {dateShort(one.until)}</span>{/if}</span><button type="button" class="tool" aria-label="Quitar {one.text}" onclick={() => fit.dropGoal(one.id)}><X size={18} strokeWidth={1.75} /></button></li>{/each}</ul>
			{:else}<button type="button" class="pick wide-pick" onclick={() => (shell.goal = true)}>Ponerme una meta</button>{/if}
			{#if reached.length}
				<h3 class="reached">Logradas</h3>
				<ul class="rows">{#each reached as one (one.id)}<li class="row"><span class="fill"><Tick checked onchange={() => reach(one.id, false)}>{one.text}</Tick><span class="quiet day">{dateShort(dayOf(one.done!))}</span></span><button type="button" class="tool" aria-label="Quitar {one.text}" onclick={() => fit.dropGoal(one.id)}><X size={18} strokeWidth={1.75} /></button></li>{/each}</ul>
			{/if}
		</section>
	</div>
</div></div>

<style>
	.say {
		max-width: 34rem;
		margin-bottom: 1.125rem;
		font-size: 1.125rem;
		line-height: 1.625rem;

		& strong {
			font-weight: 700;
		}
	}
	.choose {
		min-width: 0;
		max-width: 16rem;
		flex: 1;
	}
	.empty {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
	}
	.under {
		margin-top: 0.875rem;
	}
	.only {
		font-size: 1.75rem;
	}
	.habits {
		display: grid;
		gap: 0.875rem;

		& li {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.375rem 0.75rem;
			font-weight: 550;
		}
	}
	.dots {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: repeat(28, minmax(0, 1fr));
		gap: 2px;

		& i {
			height: 1.375rem;
			border-radius: 3px;
			background-color: var(--data-rest);
			opacity: 0.75;
		}
		& .some {
			background: linear-gradient(to top, var(--data-soft) 45%, var(--data-rest) 45%);
		}
		& .done {
			background-color: var(--data-soft);
			opacity: 1;
		}
		& .off:not(.done, .some) {
			opacity: 0.3;
		}
	}
	.reached {
		margin-top: 0.875rem;
		color: var(--color-muted);
		font-size: 0.9375rem;
		font-weight: 600;
	}
	.day {
		display: block;
		padding-left: 2.375rem;
	}
	.wide-pick {
		width: 100%;
	}
</style>
