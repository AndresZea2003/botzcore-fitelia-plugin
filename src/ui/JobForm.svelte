<script lang="ts">
	import { Button, Modal, Segments, Select, TextField } from '@botzcore/ui';
	import { untrack } from 'svelte';
	import { craftOf } from '../fit/crafts';
	import { dayOf, daySaid, daysSaid, hour, shift, weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { firstOf } from '../fit/jobs';
	import type { Craft } from '../fit/types';
	import { shell } from './shell.svelte';

	// Algo que un bot hará solo: qué, y a qué hora. Nuevo, o el que se cambia.
	const ideas: Record<Craft, { label: string; task: string; time: string; days: number[] }[]> = {
		entreno: [
			{ label: 'Resumen de la semana', task: 'Cuéntame cómo me fue entrenando esta semana y qué sigue.', time: '18:00', days: [6] },
			{ label: 'Lo de hoy', task: 'Recuérdame qué me toca entrenar hoy.', time: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }
		],
		comida: [
			{ label: 'Idea para el almuerzo', task: 'Dame una idea fácil para el almuerzo de hoy.', time: '10:00', days: [0, 1, 2, 3, 4] },
			{ label: 'Mercado de la semana', task: 'Ayúdame con una lista de mercado sencilla para la semana.', time: '09:00', days: [5] }
		],
		habitos: [
			{ label: 'Ir a dormir', task: 'Ayúdame a cerrar el día y a prepararme para dormir.', time: '21:30', days: [0, 1, 2, 3, 4, 5, 6] },
			{ label: 'Mis hábitos', task: 'Dime cómo van mis hábitos y elige uno para hoy.', time: '08:00', days: [0] }
		]
	};
	const editing = $derived(fit.job(shell.job?.id));
	let bot = $state('');
	let task = $state('');
	let often = $state<'una' | 'semana'>('semana');
	let day = $state('');
	let days = $state<number[]>([]);
	let time = $state('');
	let tried = $state(false);
	let field = $state<HTMLTextAreaElement>();
	const here = $derived(fit.bots.filter((one) => one.here));
	const craft = $derived(fit.bot(bot)?.craft);

	$effect(() => {
		const asked = shell.job;
		if (!asked) return;
		untrack(() => {
			bot = editing?.bot ?? here.find((one) => one.id === asked.bot)?.id ?? here[0]?.id ?? '';
			task = editing?.task ?? '';
			often = editing && !editing.days ? 'una' : 'semana';
			days = [...(editing?.days ?? [0, 1, 2, 3, 4])];
			const at = editing ? new Date(editing.at) : new Date(new Date().setHours(8, 0, 0, 0));
			time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
			day = editing && editing.at > Date.now() ? dayOf(editing.at) : shift(fit.today, 1);
			tried = false;
		});
	});
	const first = $derived(firstOf(time, often === 'una' ? { day } : { days }));
	const wrong = $derived({ task: task.trim() ? undefined : 'Dile qué tiene que hacer.', when: often === 'semana' && !days.length ? 'Elige al menos un día.' : Number.isNaN(first) ? 'Pon un día y una hora.' : first <= Date.now() ? 'Esa hora ya pasó.' : undefined });
	const shut = () => (shell.job = undefined);
	function done(event: SubmitEvent) {
		event.preventDefault();
		tried = true;
		if (wrong.task || wrong.when || !bot) return;
		fit.keepJob({ bot, task: task.trim(), at: first, days: often === 'semana' ? [...days].sort((a, b) => a - b) : undefined }, editing?.id);
		shell.tell(`${fit.nameOf(bot)} lo hará: ${daySaid(dayOf(first), fit.today).toLowerCase()}, ${hour(first)}`);
		shut();
	}
</script>

<Modal open={!!shell.job} title={editing ? 'Cambiar la tarea' : 'Programar una tarea'} width="28rem" onclose={shut}>
	{#if here.length}
		<form id="programar" class="form" onsubmit={done} novalidate>
			{#if here.length > 1}<TextField label="Quién la hace" group><Select bind:value={bot} options={here.map((one) => ({ value: one.id, label: `${one.name}, ${craftOf(one.craft).label.toLowerCase()}` }))} label="Quién la hace" /></TextField>{/if}
			<TextField label="Qué quieres que haga" problem={tried ? wrong.task : undefined}><textarea class="settings-input" bind:this={field} bind:value={task} rows="2" maxlength="600" placeholder="Dame una idea fácil para el almuerzo"></textarea></TextField>
			{#if !task && craft}<div class="actions ideas">{#each ideas[craft] as idea (idea.label)}<button type="button" class="chip" onclick={() => ([task, time, days, often] = [idea.task, idea.time, [...idea.days], 'semana'])}>{idea.label}</button>{/each}</div>{/if}
			<Segments bind:value={often} options={[{ value: 'semana', label: 'Cada semana' }, { value: 'una', label: 'Una sola vez' }]} label="Cada cuánto" />
			<TextField label="Cuándo" group problem={tried ? wrong.when : undefined} hint={wrong.when ? undefined : `${often === 'una' ? 'Será' : `${daysSaid(days)}. La primera`}: ${daySaid(dayOf(first), fit.today).toLowerCase()}, ${hour(first)}`}>
				<div class="when">
					{#if often === 'semana'}<div class="week">{#each weekLetters as letter, at (at)}<button type="button" class="pick" aria-label={weekNames[at]} aria-pressed={days.includes(at)} onclick={() => (days = days.includes(at) ? days.filter((one) => one !== at) : [...days, at])}>{letter}</button>{/each}</div>
					{:else}<input class="settings-input" type="date" aria-label="Día" min={fit.today} bind:value={day} />{/if}
					<input class="settings-input" type="time" aria-label="Hora" bind:value={time} />
				</div>
			</TextField>
		</form>
	{:else}<p class="quiet">Primero suma un bot a tu equipo.</p>{/if}
	{#snippet ends()}
		<Button look="bordered" label="Cancelar" onclick={shut} />
		{#if here.length}<Button type="submit" form="programar" look="primary" label={editing ? 'Guardar' : 'Programar'} />{/if}
	{/snippet}
</Modal>

<style>
	textarea {
		height: auto;
		padding-block: 0.5rem;
		resize: vertical;
	}
	.ideas {
		margin-top: -0.5rem;
	}
	.when {
		display: grid;
		width: 100%;
		gap: 0.5rem;
	}
</style>
