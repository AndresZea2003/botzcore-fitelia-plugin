<script lang="ts">
	import { Button, Modal, TextField } from '@botzcore/ui';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { untrack } from 'svelte';
	import { unsafe } from '../fit/care';
	import { weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { shell } from './shell.svelte';
	import Stepper from './Stepper.svelte';

	const had = $derived(fit.data.habits.find((one) => one.id === shell.habit?.id));
	/** Agua y sueño llevan su propio nombre y su medida. */
	const own = $derived(had?.id === 'agua' || had?.id === 'sueno');
	const ideas = ['Estirar', 'Caminar', 'Leer', 'Dormir temprano', 'Meditar', 'Comer fruta'];
	let name = $state('');
	let goal = $state(1);
	let days = $state<number[]>([]);
	$effect(() => {
		if (!shell.habit) return;
		untrack(() => ([name, goal, days] = [had?.name ?? '', had?.goal ?? 1, [...(had?.days ?? [0, 1, 2, 3, 4, 5, 6])]]));
	});
	const wrong = $derived(unsafe(name));
	const ready = $derived(!!name.trim() && !!days.length && !wrong);
	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!ready) return;
		fit.keepHabit({ name: name.trim(), goal, unit: had?.unit ?? (goal > 1 ? 'veces' : 'vez'), days: [...days].sort((a, b) => a - b) }, had?.id);
		shell.habit = undefined;
	}
</script>

<Modal open={!!shell.habit} title={own ? (had?.name ?? '') : had ? 'Cambiar hábito' : 'Nuevo hábito'} width="24rem" onclose={() => (shell.habit = undefined)}>
	<form id="habito" class="form" onsubmit={save}>
		{#if !own}
			<TextField label="Qué quieres hacer" problem={wrong ? 'Eso no es bueno para ti. Prueba con otro.' : undefined}><input class="settings-input" bind:value={name} maxlength="50" autocomplete="off" /></TextField>
			{#if !had && !name}<div class="actions">{#each ideas as one (one)}<button type="button" class="chip" onclick={() => (name = one)}>{one}</button>{/each}</div>{/if}
		{/if}
		<TextField label={had?.id === 'sueno' ? 'Horas por noche' : 'Veces al día'.replace('Veces', had?.id === 'agua' ? 'Vasos' : 'Veces')} group>
			<Stepper bind:value={goal} label="Cuánto" step={had?.id === 'sueno' ? 0.5 : 1} min={had?.id === 'sueno' ? 6 : 1} max={had?.id === 'sueno' ? 10 : had?.id === 'agua' ? 12 : 20} />
		</TextField>
		<TextField label="Días" group>
			<div class="week">{#each weekLetters as letter, day (day)}<button type="button" class="pick" aria-label={weekNames[day]} aria-pressed={days.includes(day)} onclick={() => (days = days.includes(day) ? days.filter((one) => one !== day) : [...days, day])}>{letter}</button>{/each}</div>
		</TextField>
	</form>
	{#snippet ends()}
		{#if had}<Button tone="danger" icon={Trash} label="Quitar" onclick={() => (fit.dropHabit(had.id), (shell.habit = undefined))} />{/if}
		<Button type="submit" form="habito" look="primary" label="Guardar" disabled={!ready} />
	{/snippet}
</Modal>
