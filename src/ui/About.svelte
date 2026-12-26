<script lang="ts">
	import { Switch, TextInput } from '@botzcore/ui';
	import { said } from '../fit/days';
	import { ageOf, dayEnergy, lowestKcal } from '../fit/sums';
	import type { Me, Shows } from '../fit/types';
	import Stepper from './Stepper.svelte';

	// Los datos con los que se calculan las calorías, y qué se quiere ver. Lo mismo en la bienvenida y en el perfil.
	let { me = $bindable(), shows = $bindable(), kg = $bindable() }: { me: Me; shows: Shows; kg?: number } = $props();
	const year = new Date().getFullYear();
	const age = $derived(ageOf(me));
	const young = $derived(age !== undefined && age < 18);
	const goal = $derived(dayEnergy(me, kg));
	const sexes = [
		{ value: 'mujer', label: 'Mujer' },
		{ value: 'hombre', label: 'Hombre' },
		{ value: '', label: 'Prefiero no decir' }
	] as const;
	function number(event: Event, [low, high]: [number, number]): number | undefined {
		const input = event.currentTarget as HTMLInputElement;
		const n = Number(input.value.replace(',', '.'));
		if (Number.isFinite(n) && n >= low && n <= high) return n;
		input.value = '';
	}
</script>

<div class="form">
	{#if !me.gentle}<div><div class="line"><Switch bind:checked={shows.food}>Llevar mis calorías</Switch></div><div class="line"><Switch bind:checked={shows.weight}>Llevar mi peso</Switch></div></div>{/if}
	{#if !me.gentle && (shows.food || shows.weight)}
		<div class="three">
			<TextInput label="Naciste en" class="figures" inputmode="numeric" maxlength={4} placeholder="1995" value={String(me.born ?? '')} onchange={(event) => (me.born = number(event, [year - 100, year - 12]))} />
			<TextInput label="Estatura (cm)" class="figures" inputmode="numeric" maxlength={3} placeholder="165" value={String(me.tall ?? '')} onchange={(event) => (me.tall = number(event, [120, 230]))} />
			<TextInput label="Peso (kg)" class="figures" inputmode="decimal" maxlength={5} placeholder="65" value={String(kg ?? '').replace('.', ',')} onchange={(event) => (kg = number(event, [30, 300]))} />
		</div>
		<div class="picks" style:--across="3" role="radiogroup" aria-label="Para el cálculo">{#each sexes as one (one.value)}<button type="button" class="pick" role="radio" aria-checked={me.sex === one.value} onclick={() => (me.sex = one.value)}>{one.label}</button>{/each}</div>
	{/if}
	{#if me.gentle}<p class="quiet">Con «Ir suave» no se llevan calorías ni peso.</p>
	{:else if young}<p class="quiet">Hasta los 18 no se muestran calorías ni peso.</p>
	{:else if shows.food && goal}
		<div class="goal"><span><strong>Al día, unas</strong><span class="quiet">{goal.own ? 'Tu número' : 'Estimado con tus datos'}</span></span><Stepper bind:value={() => goal.kcal, (n) => (me.kcal = n)} label="Calorías al día" unit="kcal" step={50} min={lowestKcal(me.sex)} max={5000} /></div>
		{#if goal.own}<button type="button" class="quiet back" onclick={() => (me.kcal = undefined)}>Volver a la estimación</button>{/if}
	{:else if shows.food && age === undefined}<p class="quiet">Hace falta tu año de nacimiento.</p>
	{:else if shows.food && me.tall && kg}<p class="quiet">Con estos datos no damos un número: es mejor que lo vea un profesional de la salud.</p>{/if}
</div>

<style>
	.line {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: 1rem;
		font-weight: 550;
	}
	.three {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;

		& :global(input) {
			text-align: center;
		}
	}
	.pick {
		padding-inline: 0.25rem;
		font-size: 0.875rem;
	}
	.goal {
		display: grid;
		grid-template-columns: 1fr 11rem;
		align-items: center;
		gap: 0.75rem;

		& > span {
			display: grid;
		}
		& strong {
			font-weight: 650;
		}
	}
	.back {
		justify-self: start;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
</style>
