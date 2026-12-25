<script lang="ts">
	import { Button, Modal } from '@botzcore/ui';
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { untrack } from 'svelte';
	import { long_, said, weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { groups, minutes, moveName, moveNamed, moveOf, moves } from '../fit/moves';
	import { limits } from '../fit/plan';
	import { run } from '../fit/run.svelte';
	import { fresh, type Routine, type Step } from '../fit/types';
	import { at, goto } from '../shell/route.svelte';
	import Figure from './Figure.svelte';
	import { plain } from './plain';
	import { shell } from './shell.svelte';
	import Stepper from './Stepper.svelte';

	// Una rutina: sus días y sus ejercicios. Se cambia aquí mismo; se guarda al decirlo.
	let { routine }: { routine?: Routine } = $props();
	const from = untrack(() => routine && ($state.snapshot(routine) as Routine));
	let draft = $state<Routine>(from ?? { id: fresh(), name: `Rutina ${untrack(() => fit.data.routines.length) + 1}`, days: [], steps: [] });
	const changed = $derived(!from || JSON.stringify(draft) !== JSON.stringify(from));
	/** El ejercicio que se está ajustando, y si se está eligiendo uno nuevo. */
	let open = $state<string>();
	const step = $derived(draft.steps.find((one) => one.id === open));
	let adding = $state(false);
	let sought = $state('');
	const place = $derived(fit.me?.place);
	const found = $derived(moves.filter((one) => (!place || one.places.includes(place) || !!sought) && (!sought.trim() || [one.name, ...(one.also ?? [])].some((name) => plain(name).includes(plain(sought).trim())))));
	const spent = $derived(new Set(fit.data.routines.filter((one) => one.id !== draft.id).flatMap((one) => one.days)));

	function add(move: string) {
		const one = moveOf(move);
		const made: Step = { id: fresh(), move, sets: 3, ...(one?.timed ? { secs: move === 'caminar' ? 600 : 30, ...(move === 'caminar' && { sets: 1 }) } : { reps: 10 }), rest: 60 };
		draft.steps.push(made);
		[adding, sought, open] = [false, '', made.id];
	}
	function shiftStep(way: 1 | -1) {
		const from = draft.steps.findIndex((one) => one.id === open);
		if (!draft.steps[from + way]) return;
		const [one] = draft.steps.splice(from, 1);
		draft.steps.splice(from + way, 0, one);
	}
	const toggle = (day: number) => (draft.days = draft.days.includes(day) ? draft.days.filter((one) => one !== day) : [...draft.days, day].sort((a, b) => a - b));
	const ready = $derived(!!draft.name.trim() && !!draft.steps.length);
	function save() {
		if (!ready) return;
		fit.keepRoutine({ ...($state.snapshot(draft) as Routine), name: draft.name.trim() });
		void goto('/entreno');
	}
	function start() {
		if (!run.now) run.start($state.snapshot(draft) as Routine);
		void goto('/entrenar');
	}
	function drop() {
		void goto('/entreno');
		fit.dropRoutine(draft.id);
	}
</script>

<div class="scroll"><div class="page below narrow with-foot">
	{#if !shell.phone.current}<a class="settings-button" href={at('/entreno')} onclick={shell.back}><ChevronLeft size={16} />Entreno</a>{/if}
	<div class="stack">
		<input class="page-title name" bind:value={draft.name} maxlength="40" aria-label="Nombre de la rutina" autocomplete="off" />
		<div class="week" role="group" aria-label="Días">
			{#each weekLetters as letter, day (day)}<button type="button" class="pick" aria-label="{weekNames[day]}{spent.has(day) && !draft.days.includes(day) ? ', ahora es de otra rutina' : ''}" aria-pressed={draft.days.includes(day)} onclick={() => toggle(day)}>{letter}</button>{/each}
		</div>
		<ol class="sheet steps">
			{#each draft.steps as one (one.id)}
				<li><button type="button" class="row" onclick={() => (open = one.id)}><span class="figure"><Figure move={one.move} still /></span><span class="fill"><strong class="cut">{moveName(one.move)}</strong><span class="quiet figures">{one.sets} × {one.secs ? long_(one.secs) : `${one.reps} ${one.reps === 1 ? 'vez' : 'veces'}`}{moveOf(one.move)?.sides ? ' por lado' : ''}{one.kg ? `, ${said(one.kg)} kg` : ''}</span></span></button></li>
			{/each}
			{#if draft.steps.length < limits.steps}<li><button type="button" class="row add" onclick={() => (adding = true)}><span class="figure"><Plus size={24} strokeWidth={2} /></span><strong class="fill">Añadir ejercicio</strong></button></li>{/if}
		</ol>
		{#if draft.steps.length}<p class="quiet">Dura unos {minutes(draft.steps)} minutos</p>{/if}
		{#if from}<div class="actions"><Button tone="danger" icon={Trash} label="Quitar rutina" onclick={drop} /></div>{/if}
	</div>
</div></div>
<div class="foot">
	{#if changed}<button type="button" class="big" disabled={!ready} onclick={save}>Guardar</button>
	{:else}<button type="button" class="big" onclick={start}>{run.now ? 'Seguir entrenando' : 'Entrenar'}</button>{/if}
</div>

<Modal open={!!step} title={step ? moveName(step.move) : ''} width="24rem" onclose={() => (open = undefined)}>
	{#if step}
		{@const one = moveOf(step.move)}
		<div class="form">
			<div class="show"><Figure move={step.move} /></div>
			{#if one}<ol class="how">{#each one.how as it (it)}<li>{it}</li>{/each}</ol>{/if}
			<div class="much">
				<span>Series</span><Stepper bind:value={step.sets} label="Series" min={limits.sets[0]} max={limits.sets[1]} />
				{#if step.secs !== undefined}<span>Tiempo</span><Stepper bind:value={step.secs} label="Tiempo" step={step.secs >= 120 ? 60 : 5} min={limits.secs[0]} max={limits.secs[1]} show={long_} />
				{:else}<span>Veces{one?.sides ? ' por lado' : ''}</span><Stepper bind:value={() => step.reps ?? 10, (n) => (step.reps = n)} label="Veces" min={limits.reps[0]} max={limits.reps[1]} />{/if}
				{#if !one || one.load}<span>Peso (kg)</span><Stepper bind:value={() => step.kg ?? 0, (n) => (step.kg = n || undefined)} label="Peso" step={(step.kg ?? 0) >= 20 ? 2.5 : 1} max={limits.kg[1]} />{/if}
				<span>Descanso</span><Stepper bind:value={step.rest} label="Descanso" step={15} max={limits.rest[1]} show={long_} />
			</div>
		</div>
	{/if}
	{#snippet ends()}
		<button type="button" class="tool" aria-label="Subir" title="Subir" disabled={draft.steps[0]?.id === open} onclick={() => shiftStep(-1)}><ArrowUp size={18} /></button>
		<button type="button" class="tool" aria-label="Bajar" title="Bajar" disabled={draft.steps.at(-1)?.id === open} onclick={() => shiftStep(1)}><ArrowDown size={18} /></button>
		<Button tone="danger" label="Quitar" onclick={() => { const gone = open; open = undefined; draft.steps = draft.steps.filter((one) => one.id !== gone); }} />
		<Button look="primary" label="Listo" onclick={() => (open = undefined)} />
	{/snippet}
</Modal>

<Modal open={adding} title="Añadir ejercicio" width="28rem" onclose={() => (adding = false)}>
	<div class="form">
		<input class="settings-input" bind:value={sought} placeholder="Buscar" aria-label="Buscar un ejercicio" autocomplete="off" />
		{#each groups as group (group.value)}
			{@const those = found.filter((one) => one.group === group.value)}
			{#if those.length}<section><h3 class="quiet">{group.label}</h3><ul class="grid">{#each those as one (one.id)}<li><button type="button" class="press" onclick={() => add(one.id)}><span class="figure"><Figure move={one.id} still /></span><span>{one.name}</span></button></li>{/each}</ul></section>{/if}
		{/each}
		{#if sought.trim() && !moveNamed(sought)}<Button look="bordered" label="Añadir «{sought.trim()}»" onclick={() => add(sought.trim().slice(0, 60))} />{/if}
	</div>
</Modal>

<style>
	.name {
		width: 100%;
		background: none;
		outline: none;
		border-bottom: 2px solid transparent;

		&:hover {
			border-color: var(--color-line);
		}
		&:focus {
			border-color: var(--color-ink);
		}
	}
	:host .page-title.name {
		font-size: 1.875rem;
	}
	.steps {
		padding: 0.25rem 0.875rem;

		& li + li {
			border-top: 1px solid var(--color-line);
		}
		& .row {
			min-height: 4.75rem;
		}
	}
	.figure {
		--behind: var(--color-card);
		display: grid;
		flex: none;
		place-items: center;
		width: 3.5rem;
		height: 3.5rem;
		color: var(--color-ink);
	}
	.add {
		color: var(--color-ink);
	}
	.foot {
		position: fixed;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 3;
		display: grid;
		justify-content: center;
		grid-template-columns: minmax(0, 24rem);
		padding: 1.25rem 1rem max(1rem, env(safe-area-inset-bottom));
		background: linear-gradient(transparent, var(--paper) 45%);
		pointer-events: none;

		& > * {
			pointer-events: auto;
		}
	}
	.show {
		--behind: var(--sun);
		--figure-load: var(--sun-load);
		height: 11rem;
		padding: 0.75rem;
		border-radius: var(--round-md);
		background-color: var(--sun);
		color: var(--on-sun);
	}
	.how {
		display: grid;
		gap: 0.25rem;
		padding-left: 1.25rem;
		list-style: decimal;
		line-height: 1.375rem;
	}
	.much {
		display: grid;
		grid-template-columns: 1fr 11.5rem;
		align-items: center;
		gap: 0.625rem 0.75rem;
		font-weight: 550;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.25rem;
		margin-top: 0.25rem;

		& button {
			display: grid;
			justify-items: center;
			align-content: start;
			gap: 0.375rem;
			width: 100%;
			height: 100%;
			padding: 0.5rem 0.125rem;
			font-size: 0.8125rem;
			font-weight: 550;
			line-height: 1.0625rem;
			text-align: center;

			&:hover {
				background-color: color-mix(in oklab, var(--color-ink) 6%, transparent);
			}
		}
		& .figure {
			width: 4.25rem;
			height: 4.25rem;
		}
	}
	@media (width >= 48rem) {
		.page {
			padding-bottom: 7rem;
		}
		.foot {
			left: 13rem;
		}
		.stack {
			margin-top: 0.75rem;
		}
	}
</style>
