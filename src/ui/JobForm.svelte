<script lang="ts">
	import { Button, Modal, Segments, Select, Switch, TextField } from '@botzcore/ui';
	import { untrack } from 'svelte';
	import { agenda } from '../fit/agenda.svelte';
	import { careFor, unsafe } from '../fit/care';
	import { craftOf } from '../fit/crafts';
	import { dayOf, daySaid, daysSaid, hour, shift, weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { firstOf } from '../fit/jobs';
	import { nextAt, oftenSaid } from '../fit/plans';
	import type { Craft } from '../fit/types';
	import { given } from '../shell/given.svelte';
	import { firstWrong, inView } from './inview';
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
	const editing = $derived(agenda.job(shell.job?.id));
	let bot = $state('');
	let task = $state('');
	let often = $state<'una' | 'semana'>('semana');
	let day = $state('');
	let days = $state<number[]>([]);
	let time = $state('');
	let notify = $state(true);
	let tried = $state(false);
	let busy = $state(false);
	let trouble = $state('');
	let field = $state<HTMLTextAreaElement>();
	const here = $derived(fit.bots.filter((one) => one.here));
	const craft = $derived(fit.bot(bot)?.craft);

	$effect(() => {
		const asked = shell.job;
		if (!asked) return;
		untrack(() => {
			bot = editing?.bot ?? here.find((one) => one.id === asked.bot)?.id ?? here[0]?.id ?? '';
			task = editing?.task ?? '';
			often = editing && !editing.days && !editing.minutes ? 'una' : 'semana';
			days = [...(editing?.days ?? [0, 1, 2, 3, 4])];
			const at = editing ? new Date(editing.at) : new Date(new Date().setHours(8, 0, 0, 0));
			time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
			day = editing && editing.at > Date.now() ? dayOf(editing.at) : shift(fit.today, 1);
			notify = editing ? !!editing.notify : true;
			[tried, busy, trouble] = [false, false, ''];
		});
	});
	/** Lo que se repite cada tantas horas solo se arma en botzcore: aquí se le cambia lo demás. */
	const every = $derived(editing?.minutes);
	/** Hasta cuándo, si se le puso en botzcore. Lo que ya se acabó empieza de nuevo sin límite. */
	const until = $derived(often === 'semana' && editing && !editing.done ? editing.until : undefined);
	const first = $derived(every ? nextAt(editing!) : firstOf(time, often === 'una' ? { day } : { days }));
	const wrong = $derived({ task: task.trim() ? undefined : 'Dile qué tiene que hacer.', when: every ? undefined : often === 'semana' && !days.length ? 'Elige al menos un día.' : Number.isNaN(first) ? 'Pon un día y una hora.' : first <= Date.now() ? 'Esa hora ya pasó.' : until && until <= first ? 'Esta tarea se acaba antes. Cámbiale el final en botzcore.' : undefined });
	const care = $derived(careFor(task) ?? (unsafe(task) ? { title: 'Eso puede hacerte daño', text: 'Ayunos, castigos y atajos no los dejes en manos de un bot. Háblalo antes con un médico o un nutricionista.' } : undefined));
	const shut = () => (shell.job = undefined);
	async function done(event: SubmitEvent) {
		event.preventDefault();
		tried = true;
		if (wrong.task || wrong.when) return void firstWrong(event.currentTarget as Element);
		if (!bot || busy) return;
		const [asked, when, who] = [shell.job, first, bot];
		[busy, trouble] = [true, ''];
		try {
			await agenda.plan({ bot, task: task.trim(), at: first, days: often === 'semana' && !every ? [...days].sort((a, b) => a - b) : undefined, ...(every && { minutes: every }), ...(until && { until }), notify }, editing?.id);
			shell.tell(`${fit.nameOf(who)} lo hará: ${daySaid(dayOf(when), fit.today).toLowerCase()}, ${hour(when)}`);
			if (shell.job === asked) shut();
		} catch (wrong) {
			if (shell.job === asked) trouble = (wrong as Error).message;
			else shell.tell((wrong as Error).message);
		} finally {
			if (shell.job === asked || !shell.job) busy = false;
		}
	}
</script>

<Modal open={!!shell.job} title={editing ? 'Cambiar la tarea' : 'Programar una tarea'} width="28rem" onclose={shut}>
	{#if here.length}
		<form id="programar" class="form" onsubmit={done} novalidate>
			{#if here.length > 1}<TextField label="Quién la hace" group><Select bind:value={bot} options={here.map((one) => ({ value: one.id, label: `${one.name}, ${craftOf(one.craft).label.toLowerCase()}` }))} label="Quién la hace" /></TextField>{/if}
			<TextField label="Qué quieres que haga" problem={tried ? wrong.task : undefined}><textarea class="settings-input" bind:this={field} bind:value={task} rows="2" maxlength="2000" placeholder="Dame una idea fácil para el almuerzo"></textarea></TextField>
			{#if !task && craft}<div class="actions ideas">{#each ideas[craft] as idea (idea.label)}<button type="button" class="chip" onclick={() => ([task, time, days, often] = [idea.task, idea.time, [...idea.days], 'semana'])}>{idea.label}</button>{/each}</div>{/if}
			{#if care}<div class="care" role="note"><strong>{care.title}</strong><p>{care.text}</p></div>{/if}
			{#if every}<p class="quiet">{oftenSaid({ minutes: every })}, y eso se cambia en botzcore. La próxima: {daySaid(dayOf(first), fit.today).toLowerCase()}, {hour(first)}</p>
			{:else}
			<Segments bind:value={often} options={[{ value: 'semana', label: 'Cada semana' }, { value: 'una', label: 'Una sola vez' }]} label="Cada cuánto" />
			<TextField label="Cuándo" group problem={tried ? wrong.when : undefined} hint={wrong.when ? undefined : `${often === 'una' ? 'Será' : `${daysSaid(days)}. La primera`}: ${daySaid(dayOf(first), fit.today).toLowerCase()}, ${hour(first)}`}>
				<div class="when">
					{#if often === 'semana'}<div class="week">{#each weekLetters as letter, at (at)}<button type="button" class="pick" aria-label={weekNames[at]} aria-pressed={days.includes(at)} onclick={() => (days = days.includes(at) ? days.filter((one) => one !== at) : [...days, at])}>{letter}</button>{/each}</div>
					{:else}<input class="settings-input" type="date" aria-label="Día" min={fit.today} bind:value={day} />{/if}
					<input class="settings-input" type="time" aria-label="Hora" bind:value={time} />
				</div>
			</TextField>
			{/if}
			{#if agenda.works(bot) !== false}<div class="line"><Switch bind:checked={notify}>Avisarme cuando esté</Switch></div>
			{:else}<p class="quiet">El botzcore de {fit.nameOf(bot)} no puede llevarla: se hará solo con {given.name} abierta.</p>{/if}
			{#if trouble}<p class="trouble" role="alert" {@attach (one) => void inView(one)}>{trouble}</p>{/if}
		</form>
	{:else}<p class="quiet">Primero suma un bot a tu equipo.</p>{/if}
	{#snippet ends()}
		<Button look="bordered" label="Cancelar" onclick={shut} />
		{#if here.length}<Button type="submit" form="programar" look="primary" label={busy ? 'Guardando…' : editing ? 'Guardar' : 'Programar'} disabled={busy} />{/if}
	{/snippet}
</Modal>

<style>
	textarea {
		height: auto;
		padding-block: 0.5rem;
		resize: vertical;
	}
	.care {
		padding: 0.75rem 0.875rem;
		border-radius: var(--round-md);
		background-color: light-dark(#fff1d6, #3d2f12);
		color: light-dark(#3f2b00, #ffe9bd);
		font-size: 0.875rem;
	}
	.trouble {
		color: var(--color-problem);
		font-size: 0.875rem;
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
