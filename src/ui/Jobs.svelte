<script lang="ts">
	import { Button, Markdown, Modal } from '@botzcore/ui';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Pause from '@lucide/svelte/icons/pause';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Play from '@lucide/svelte/icons/play';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { agenda } from '../fit/agenda.svelte';
	import { dayOf, daySaid, hour } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { plainly } from '../fit/pact';
	import { oftenSaid } from '../fit/plans';
	import type { Job } from '../fit/types';
	import { given } from '../shell/given.svelte';
	import { goto } from '../shell/route.svelte';
	import Face from './Face.svelte';
	import Options, { type Option } from './Options.svelte';
	import { shell } from './shell.svelte';

	// Lo que los bots hacen solos a su hora: lo de uno, o lo de todos. Son las tareas de la agenda de botzcore, vengan de aquí o de allí.
	let { bot }: { bot?: string } = $props();
	const all = $derived(agenda.jobs.filter((one) => !bot || one.bot === bot));
	const when = (at: number) => `${daySaid(dayOf(at), fit.today)}, ${hour(at)}`;
	const stateOf = (one: Job) => (one.doing ? 'Haciéndola ahora' : one.paused ? 'En pausa' : one.done ? (one.last ? `Hecha: ${when(one.last)}` : 'No se hizo') : when(one.at));

	/** Si se quedó a medias por no tener su navegador: se le activa en su chat, que es donde lo pide. */
	function stuck(one: Job) {
		const said = fit.room(one.bot)?.said ?? [];
		return !!said.at(-1)?.screen && !!said.findLast((it) => it.by === 'yo')?.job && !!one.last && agenda.jobs.every((it) => it.bot !== one.bot || (it.last ?? 0) <= one.last!);
	}
	const optionsOf = (one: Job): Option[][] => [
		[
			...(one.doing ? [] : [{ value: 'ya', label: 'Hacerla ahora', icon: Play }]),
			...(one.unfit ? [{ value: 'permitir', label: one.desktop ? 'Seguir sin su navegador' : 'Seguir con su navegador', icon: CalendarCheck }] : []),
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
			void agenda.now(one);
			chat();
		}
		if (value === 'editar') shell.job = { id: one.id };
		if (value === 'parar' || value === 'seguir') wait(one, agenda.hold(one.id, value === 'parar'));
		if (value === 'permitir') wait(one, agenda.allow(one.id));
		if (value === 'quitar') wait(one, agenda.drop(one.id));
		// Lo callado y lo de otra conversación no están en su chat de aquí.
		if (value === 'chat' && !one.away && !one.held) chat();
		else if (value === 'chat') wait(one, agenda.result(one).then((text) => (told = { bot: one.bot, text: plainly(text) })));
	}
	/** Las que están cambiando en botzcore, que tarda un momento. */
	let changing = $state.raw<string[]>([]);
	let told = $state.raw<{ bot: string; text: string }>();
	function wait(one: Job, doing: Promise<unknown>) {
		changing = [...changing, one.id];
		doing.catch((wrong: Error) => shell.tell(wrong.message)).finally(() => (changing = changing.filter((it) => it !== one.id)));
	}

	const asked = $derived((bot ? [bot] : fit.data.team.map((one) => one.id)).filter((id) => fit.bot(id)?.here));
	/** De quiénes las lleva Fitelia, porque su botzcore no puede. */
	const without = $derived(asked.filter((id) => agenda.works(id) === false));
	const within = $derived(asked.some((id) => agenda.works(id)));
	const alone = $derived(`se hacen solo con ${given.name} abierta. Si estaba cerrada, al abrirla, hasta tres horas después.`);
</script>

<div class="jobs">
	{#if all.length}
		<ul class="rows">
			{#each all as one (one.id)}
				<li class={['row', { off: one.done || one.paused }]} aria-busy={changing.includes(one.id)}>
					{#if !bot}<Face bot={one.bot} size={40} />{/if}
					<span class="fill"><strong>{one.task}</strong><span class="when">{stateOf(one)}</span>{#if oftenSaid(one)}<span class="quiet">{oftenSaid(one)}{one.until && !one.done ? `, hasta ${daySaid(dayOf(one.until), fit.today).toLowerCase()}` : ''}</span>{/if}{#if one.away}<span class="quiet">De otro chat de botzcore: contesta allí</span>{/if}{#if one.held}<span class="quiet">Ya la hizo. Te la cuenta cuando acabe tu horario de silencio</span>{/if}{#if one.unfit}<span class="late">{one.desktop ? 'Ya no tiene su navegador' : 'Ahora tiene navegador'}: dile en opciones si sigue</span>{:else if one.trouble && !one.paused}<span class="late">{one.trouble}</span>{/if}{#if stuck(one)}<span class="late">Le falta su navegador: actívalo en su chat</span>{/if}{#if one.missed && !one.paused}<span class="late">Se saltó {when(one.missed).toLowerCase()}</span>{/if}</span>
					<Options label="Opciones de «{one.task}»" groups={optionsOf(one)} onact={(value) => onact(value, one)}>{#snippet trigger()}<EllipsisVertical size={18} strokeWidth={1.75} />{/snippet}</Options>
				</li>
			{/each}
		</ul>
	{/if}
	<Button look="bordered" icon={CalendarPlus} label="Programar una tarea" onclick={() => (shell.job = { bot })} />
	{#if within}<p class="quiet">Son las mismas que ves en botzcore. {agenda.theirs ? 'Como este diario es de otra persona, se hacen mientras tengas botzcore abierto.' : `Se hacen aunque cierres ${given.name}, si está encendido el equipo que guarda tus datos.`}</p>{/if}
	{#if without.length}<p class="quiet">{within ? `Las de ${without.map(fit.nameOf).join(' y ')} no las puede llevar botzcore:` : 'Este botzcore no puede llevarlas:'} {alone}</p>{/if}
</div>

<Modal open={!!told} title="Lo que contestó {told ? fit.nameOf(told.bot) : ''}" width="28rem" onclose={() => (told = undefined)}>
	<div class="told"><Markdown text={told?.text ?? ''} /></div>
</Modal>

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
	.row {
		transition: opacity 160ms;

		&[aria-busy='true'] {
			opacity: 0.5;
			pointer-events: none;
		}
	}
	.told {
		overflow-wrap: anywhere;
	}
	.late {
		color: var(--color-problem);
		font-size: 0.875rem;
	}
</style>
