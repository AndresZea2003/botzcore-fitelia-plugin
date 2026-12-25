<script lang="ts">
	import { Button, Modal, TextField } from '@botzcore/ui';
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { untrack } from 'svelte';
	import { dayOf, noon, said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { countOf, foodOf, foodsIn, foodsNamed, mostPortions, unitFor } from '../fit/foods';
	import { kindAt, partsIn } from '../fit/plate';
	import { usual } from '../fit/progress';
	import { canCount } from '../fit/sums';
	import { mealKinds, parts, type Item, type Meal, type MealKind, type Part } from '../fit/types';
	import { shell } from './shell.svelte';
	import Dish from './Dish.svelte';
	import Stepper from './Stepper.svelte';

	// Anotar una comida: se escribe como se dice, y Fitelia reconoce lo que lleva y suma las calorías. Todo se puede corregir.
	const asked = $derived(shell.meal);
	const had = $derived(fit.data.meals.find((one) => one.id === asked?.id));
	const counts = $derived(fit.data.shows.food && canCount(fit.me));

	let kind = $state<MealKind>('desayuno');
	let text = $state('');
	let items = $state<Item[]>([]);
	let has = $state<Part[]>([]);
	/** Lo que se tocó a mano ya no cambia solo al escribir. */
	let mine = $state({ items: false, parts: false });
	/** Un total puesto a mano, en vez del que suman los alimentos. */
	let total = $state<number>();
	let seeking = $state(false);
	let sought = $state('');
	let field = $state<HTMLInputElement>();

	$effect(() => {
		if (!asked) return;
		untrack(() => {
			kind = had?.kind ?? asked.kind ?? kindAt();
			text = had?.text ?? '';
			items = had?.items ? ($state.snapshot(had.items) as Item[]) : had && had.kcal === undefined ? foodsIn(had.text) : [];
			has = had ? [...had.parts] : [];
			total = had?.kcal !== undefined && had.kcal !== countOf(items).kcal ? had.kcal : undefined;
			mine = { items: !!had?.items, parts: !!had };
			[seeking, sought] = [false, ''];
		});
	});
	function wrote() {
		if (!mine.items) items = foodsIn(text);
		if (!mine.parts) has = [...new Set([...partsIn(text), ...items.flatMap((one) => foodOf(one.food)?.parts ?? [])])];
	}
	const sum = $derived(countOf(items));
	const kcal = $derived(total ?? (items.length ? sum.kcal : undefined));
	const found = $derived(foodsNamed(sought));
	const often = $derived(had || text ? [] : usual(fit.data.meals, kind, 4));

	function add(id: string) {
		const food = foodOf(id)!;
		const there = items.find((one) => one.food === id);
		if (there) there.n = Math.min(mostPortions, there.n + 1);
		else items.push({ food: id, n: 1 });
		mine.items = true;
		if (!mine.parts) has = [...new Set([...has, ...food.parts])];
		if (!text.trim()) text = food.name;
		[seeking, sought, total] = [false, '', undefined];
	}
	function keep(meal: Pick<Meal, 'kind' | 'text' | 'parts' | 'kcal' | 'protein' | 'carbs' | 'fat' | 'items'>) {
		const day = asked?.day ?? fit.today;
		// De otro día, a la hora de esa comida; de hoy, ahora.
		const at = had?.at ?? (day === dayOf() ? Date.now() : noon(day) + { desayuno: -4, almuerzo: 0.5, algo: 4, cena: 7 }[meal.kind] * 3_600_000);
		fit.keepMeal({ ...meal, at }, had?.id);
		shell.meal = undefined;
	}
	const again = ({ text, parts, kcal, protein, carbs, fat, items }: Meal) => keep({ kind, text, parts: [...parts], ...(kcal !== undefined && { kcal }), ...(protein !== undefined && { protein }), ...(carbs !== undefined && { carbs }), ...(fat !== undefined && { fat }), ...(items && { items: items.map((one) => ({ ...one })) }) });
	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!text.trim()) return field?.focus();
		// Con las cuentas ocultas, lo que ya estuviera anotado no se toca.
		const rest = had && !items.length ? { ...(had.carbs !== undefined && { carbs: had.carbs }), ...(had.fat !== undefined && { fat: had.fat }) } : {};
		const count = counts ? { ...(kcal !== undefined && { kcal }), ...(items.length && { items: $state.snapshot(items) as Item[] }), ...(items.length ? { protein: sum.protein } : had?.protein !== undefined ? { protein: had.protein } : {}) } : had ? { ...(had.kcal !== undefined && { kcal: had.kcal }), ...(had.protein !== undefined && { protein: had.protein }), ...(had.items && { items: $state.snapshot(had.items) as Item[] }) } : {};
		keep({ kind, text: text.trim(), parts: [...has], ...rest, ...count });
	}
</script>

<Modal open={!!asked} title={had ? 'Cambiar comida' : '¿Qué comiste?'} width="28rem" onclose={() => (shell.meal = undefined)} initialFocusEl={() => (shell.phone.current ? null : (field ?? null))}>
	<form id="comida" class="form" onsubmit={save}>
		<div class="picks kinds" role="radiogroup" aria-label="Cuál">
			{#each mealKinds as one (one.value)}<button type="button" class="pick" role="radio" aria-checked={kind === one.value} onclick={() => (kind = one.value)}>{one.label}</button>{/each}
		</div>
		<input class="settings-input" bind:this={field} bind:value={text} oninput={wrote} maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="Lo que comiste" placeholder="2 arepas con huevo y café con leche" />

		{#if often.length}
			<ul class="rows often" aria-label="Lo de siempre">
				{#each often as one (one.id)}<li><button type="button" class="row" onclick={() => again(one)}><Dish items={one.items} size={40} /><span class="fill cut">{one.text}</span>{#if counts && one.kcal !== undefined}<span class="quiet figures">{said(one.kcal)} kcal</span>{/if}<Plus size={18} strokeWidth={2} /></button></li>{/each}
			</ul>
		{/if}

		{#if counts && (text.trim() || items.length)}
			<section class="count" aria-label="Calorías">
				{#each items as one, at (one.food)}
					{@const food = foodOf(one.food)}
					{#if food}
						<div class="item"><Dish food={one.food} size={44} />
							<span class="fill"><strong class="cut">{food.name}</strong><span class="quiet figures">{said(Math.round((food.kcal * one.n) / 5) * 5)} kcal</span></span>
							<div class="much"><Stepper bind:value={() => one.n, (n) => ((mine.items = true), (total = undefined), n > 0 ? (one.n = n) : items.splice(at, 1))} label="Porciones de {food.name}" unit={unitFor(food.unit, one.n)} step={0.5} max={mostPortions} /></div>
						</div>
					{/if}
				{/each}
				{#if seeking}
					<div class="seek">
						<!-- svelte-ignore a11y_autofocus -->
						<input class="settings-input" bind:value={sought} autofocus autocomplete="off" aria-label="Buscar un alimento" placeholder="Arroz, manzana, queso…" onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (found[0]) add(found[0].id); } }} />
						{#each found as food (food.id)}<button type="button" class="row" onclick={() => add(food.id)}><Dish food={food.id} size={40} /><span class="fill cut">{food.name}</span><span class="quiet figures">{food.unit}, {said(food.kcal)} kcal</span></button>{/each}
						{#if sought.trim() && !found.length}<p class="quiet">No está en la lista. Escribe abajo el total si lo sabes.</p>{/if}
					</div>
				{:else}<Button look="bordered" size="small" icon={Search} label="Añadir alimento" onclick={() => (seeking = true)} />{/if}
				<div class="total">
					<span class="fill"><strong>Total aproximado</strong>{#if total !== undefined && items.length}<button type="button" class="quiet undo-total" onclick={() => (total = undefined)}>Volver a sumar</button>{:else if items.length}<span class="quiet figures">{sum.protein} g de proteína</span>{/if}</span>
					<div class="much"><Stepper bind:value={() => kcal ?? 0, (n) => (total = n || undefined)} label="Calorías en total" unit="kcal" step={10} max={3000} /></div>
				</div>
			</section>
		{/if}

		{#if text.trim()}
			<TextField label="Llevaba" group>
				<div class="picks parts">{#each parts as one (one.value)}<button type="button" class="pick" aria-pressed={has.includes(one.value)} onclick={() => ((mine.parts = true), (has = has.includes(one.value) ? has.filter((it) => it !== one.value) : [...has, one.value]))}>{one.label}</button>{/each}</div>
			</TextField>
		{/if}
	</form>
	{#snippet ends()}
		{#if had}<Button tone="danger" icon={Trash} label="Quitar" onclick={() => (fit.dropMeal(had.id), (shell.meal = undefined))} />{/if}
		<Button type="submit" form="comida" look="primary" label="Guardar" disabled={!text.trim()} />
	{/snippet}
</Modal>

<style>
	.kinds,
	.parts {
		--across: 4;
	}
	.pick {
		padding-inline: 0.125rem;
		font-size: 0.875rem;
	}
	.count {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.625rem;
		justify-items: start;

		& > :is(.item, .total, .seek) {
			width: 100%;
		}
	}
	.item,
	.total {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.fill {
		display: grid;
		flex: 1;
		min-width: 0;
		justify-items: start;
		text-align: left;

		& strong {
			max-width: 100%;
			font-weight: 600;
		}
	}
	.much {
		flex: none;
		width: 10.5rem;
	}
	.total {
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-line);
	}
	.undo-total {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.seek {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.often .quiet {
		flex: none;
	}
	.row {
		min-height: 2.875rem;
	}
</style>
