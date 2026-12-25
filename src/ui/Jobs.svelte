<script lang="ts">
	import { Button } from '@botzcore/ui';
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Pause from '@lucide/svelte/icons/pause';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Play from '@lucide/svelte/icons/play';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { dayOf, daySaid, daysSaid, hour } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import type { Job } from '../fit/types';
	import { given } from '../shell/given.svelte';
	import { goto } from '../shell/route.svelte';
	import Face from './Face.svelte';
	import Options, { type Option } from './Options.svelte';
	import { shell } from './shell.svelte';

	// Lo que los bots hacen solos a su hora: lo de uno, o lo de todos. Lo que contestan queda en su chat.
	let { bot }: { bot?: string } = $props();
	const all = $derived(fit.jobs.filter((one) => !bot || one.bot === bot));
	const when = (at: number) => `${daySaid(dayOf(at), fit.today)}, ${hour(at)}`;
	const state = (one: Job) => (one.paused ? 'En pausa' : one.done ? (one.last ? `Hecha: ${when(one.last)}` : 'No se hizo') : when(one.at));

	/** Si se quedó a medias por no tener su navegador: se le activa en su chat, que es donde lo pide. */
	function stuck(one: Job) {
		const said = fit.room(one.bot)?.said ?? [];
		return !!said.at(-1)?.screen && !!said.findLast((it) => it.by === 'yo')?.job && !!one.last && fit.jobs.every((it) => it.bot !== one.bot || (it.last ?? 0) <= one.last!);
	}
	const optionsOf = (one: Job): Option[][] => [
		[
			{ value: 'ya', label: 'Hacerla ahora', icon: Play },
			{ value: 'editar', label: one.done ? 'Volver a programar' : 'Editar', icon: Pencil },
			...(one.done ? [] : [one.paused ? { value: 'seguir', label: 'Reanudar', icon: Play } : { value: 'parar', label: 'Pausar', icon: Pause }]),
			...(one.last ? [{ value: 'chat', label: 'Ver lo que contestó', icon: MessageCircle }] : [])
		],
		[{ value: 'quitar', label: 'Quitar', icon: Trash, danger: true }]
	];
	function onact(value: string, one: Job) {
		const chat = () => ((shell.bot = undefined), void goto(`/equipo?con=${one.bot}`));
		if (value === 'ya') {
			if (fit.doingOf(one.bot)) return shell.tell(`${fit.nameOf(one.bot)} está ocupado. Inténtalo en un momento`);
			void fit.runJob(one.id);
			chat();
		}
		if (value === 'editar') shell.job = { id: one.id };
		if (value === 'parar' || value === 'seguir') fit.holdJob(one.id, value === 'parar');
		if (value === 'chat') chat();
		if (value === 'quitar') fit.dropJob(one.id);
	}
</script>

<div class="jobs">
	{#if all.length}
		<ul class="rows">
			{#each all as one (one.id)}
				<li class={['row', { off: one.done || one.paused }]}>
					{#if !bot}<Face bot={one.bot} size={40} />{/if}
					<span class="fill"><strong>{one.task}</strong><span class="when">{state(one)}</span>{#if one.days?.length}<span class="quiet">{daysSaid(one.days)}</span>{/if}{#if stuck(one)}<span class="late">Le falta su navegador: actívalo en su chat</span>{/if}{#if one.missed && !one.paused}<span class="late">Se saltó {when(one.missed).toLowerCase()}</span>{/if}</span>
					<Options label="Opciones de «{one.task}»" groups={optionsOf(one)} onact={(value) => onact(value, one)}>{#snippet trigger()}<EllipsisVertical size={18} strokeWidth={1.75} />{/snippet}</Options>
				</li>
			{/each}
		</ul>
	{/if}
	<Button look="bordered" icon={CalendarPlus} label="Programar una tarea" onclick={() => (shell.job = { bot })} />
	<p class="quiet">Solo se hacen con {given.name} abierta. Si estaba cerrada, se hacen al abrirla, hasta tres horas después.</p>
</div>

<style>
	.jobs {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: 0.875rem;
	}
	.rows {
		width: 100%;
	}
	.row {
		padding-block: 0.625rem;
	}
	strong {
		overflow-wrap: anywhere;
	}
	.off :is(strong, .when) {
		color: var(--color-muted);
	}
	.late {
		color: var(--color-problem);
		font-size: 0.875rem;
	}
</style>
