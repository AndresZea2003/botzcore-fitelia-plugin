<script lang="ts">
	import { Button, Input, Markdown, Notice, Presence, type Attachment } from '@botzcore/ui';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import AudioLines from '@lucide/svelte/icons/audio-lines';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Copy from '@lucide/svelte/icons/copy';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import HeartPulse from '@lucide/svelte/icons/heart-pulse';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Phone from '@lucide/svelte/icons/phone';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Settings from '@lucide/svelte/icons/settings-2';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { tick, untrack } from 'svelte';
	import { craftOf } from '../fit/crafts';
	import { clock, dayOf, daySaid, hour } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { shrink } from '../fit/media';
	import type { Line, Room } from '../fit/types';
	import { given, home } from '../shell/given.svelte';
	import { heart, type Attached } from '../shell/heart.svelte';
	import { at, goto, page } from '../shell/route.svelte';
	import Buddies from './Buddies.svelte';
	import { call } from './call.svelte';
	import Face from './Face.svelte';
	import Faces from './Faces.svelte';
	import Files from './Files.svelte';
	import HoldNote from './HoldNote.svelte';
	import { lending } from './lending';
	import { lens } from './lens';
	import Mentions from './Mentions.svelte';
	import { near } from './near';
	import Options, { type Option } from './Options.svelte';
	import Proposal from './Proposal.svelte';
	import { called, simple, titleOf } from './rooms';
	import { shell } from './shell.svelte';
	import { copy, menuHere } from './talking';

	// Lo que se habla con un bot, o con varios en un grupo: son conversaciones suyas de botzcore, así que contestan ellos. Se les llama, se
	// les mandan fotos y notas de voz, y lo que proponen se decide aquí mismo.
	let { room, watching = false }: { room: Room; /** Si se está viendo al lado la pantalla de uno. */ watching?: boolean } = $props();
	const phone = $derived(shell.phone.current);
	const title = $derived(titleOf(room));
	const bot = $derived(room.name ? undefined : fit.bot(room.id));
	const able = $derived(room.bots.some((id) => fit.bot(id)?.here));
	const calling = $derived(call.room === room.id);
	const lines = $derived(room.said);
	const now = $derived(fit.doingIn(room.id));
	const writing = $derived(fit.writingOf(room.id));
	const trouble = $derived(fit.troubleOf(room.id));
	const far = $derived(heart.link === 'away');
	/** De qué rutina se habla, si se vino desde una. */
	const about = $derived(fit.routineOf(page.url.searchParams.get('rutina')));
	const asks = $derived(bot ? craftOf(bot.craft).asks : ['¿Cómo voy esta semana?', 'Ayúdenme a organizar mañana']);

	let shown = $state(30);
	let thread = $state<HTMLElement>();
	async function earlier() {
		const [high, top] = [thread?.scrollHeight ?? 0, thread?.scrollTop ?? 0];
		shown += 24;
		await tick();
		if (thread) thread.scrollTop = top + thread.scrollHeight - high;
	}
	const days = $derived.by(() => {
		const out: { day: string; runs: Line[][] }[] = [];
		for (const one of lines.slice(-shown)) {
			const day = dayOf(one.at);
			let last = out.at(-1);
			if (last?.day !== day) out.push((last = { day, runs: [] }));
			const run = last.runs.at(-1);
			if (run && run[0].by === one.by) run.push(one);
			else last.runs.push([one]);
		}
		return out;
	});
	$effect(() => {
		void [lines.length, !!now, writing.length, trouble];
		void tick().then(() => thread?.scrollTo({ top: thread.scrollHeight }));
	});
	$effect(() => {
		if (room.unread) fit.looked(room.id);
	});

	/** Qué hacen los bots mientras se les escribe y mientras contestan: lo leen el campo y los que van sentados en él. */
	const presence = new Presence();
	let answering = false;
	$effect(() => {
		const doing = now;
		untrack(() => {
			// Con uno solo, lo que hace se le ve a él; con varios, a cada uno lo suyo (Buddies.svelte).
			if (doing) [presence.at, presence.words] = room.bots.length === 1 ? [doing.mood, doing.words] : [undefined, undefined];
			else if (answering) presence.ended(trouble ? 'failed' : 'complete');
			answering = !!doing;
		});
	});

	let text = $state('');
	let field = $state<HTMLElement | null>(null);
	let caret = $state<number | null>(null);
	let input = $state<Input>();
	let menu = $state<Mentions>();

	// Lo que va con el mensaje: se deja en botzcore mientras se escribe, y sale cuando está.
	type Bringing = Omit<Attachment, 'kept'> & { file: File; sent?: Attached };
	let files = $state.raw<Bringing[]>([]);
	const coming = $derived(files.some((one) => !one.sent && !one.trouble));
	let nth = 0;
	const largest = 25_000_000;
	/** La nota de voz recién grabada, que sale sola en cuanto está en botzcore. Si no llega, se queda en el campo para reintentarla. */
	let going = 0;
	const change = (key: number, what: Partial<Bringing>) => (files = files.map((one) => (one.key === key ? { ...one, ...what } : one)));
	function attach(given: File[]) {
		const taken = given.slice(0, Math.max(0, 10 - files.length));
		for (const file of taken) {
			const key = ++nth;
			const whole = /^(image|video|audio)\//.test(file.type) ? URL.createObjectURL(file) : undefined;
			files = [...files, { key, file, name: file.name, type: file.type, size: file.size, held: 0, whole, ...(file.type.startsWith('image/') && { preview: whole }), ...(file.size > largest && { trouble: 'Pesa más de 25 MB' }) }];
			if (file.size <= largest) void put(key, file);
		}
		return given.length - taken.length;
	}
	async function put(key: number, file: File) {
		change(key, { trouble: undefined, again: undefined, held: 0 });
		try {
			let small = file;
			// Una foto del teléfono pesa veinte veces más de lo que hace falta; un gif o un dibujo, como estén.
			if (/^image\/(jpeg|png|webp|heic|avif)$/.test(file.type)) {
				const { file: got } = await shrink(file, 1600).catch(() => ({ file }));
				small = got instanceof File ? got : new File([got], file.name.replace(/\.\w+$/, '.webp'), { type: got.type });
			}
			const sent = await heart.put(room.bots[0], small, (held) => change(key, { size: small.size, held: Math.min(held, small.size - 1) }));
			change(key, { sent, held: small.size });
			if (key === going) (presence.sent(), send());
		} catch {
			change(key, { trouble: 'No se pudo adjuntar', again: true });
		}
	}
	function note(file: File) {
		going = nth + 1;
		attach([file]);
	}
	const detach = (key: number) => (files = files.filter((one) => one.key !== key));
	const shownFiles = $derived(files.map(({ file: _, sent, ...one }): Attachment => ({ ...one, ...(sent && { kept: { id: sent.id, name: sent.name, type: sent.kind, size: sent.size } }) })));

	function send(words = text) {
		const attached = files.flatMap((one) => one.sent ?? []);
		if ((!words.trim() && !attached.length) || now || coming) return;
		if (calling && call.speaking) call.interrupt();
		const had = files;
		// Un audio solo es algo que se dice: el bot lo oye y deja escrito lo que dice.
		const voice = !words.trim() && attached.length === 1 && attached[0].kind.startsWith('audio/');
		void fit.ask(room.id, words, { ...(about && { routine: about.id }), ...(calling && { spoken: true }), ...(voice && { voice }) }, attached).then((did) => {
			if (did) return;
			if (!text) text = words;
			if (!files.length) files = had;
		});
		text = '';
		files = [];
	}
	/** Lo que pidió el bot al que se le está activando su navegador. */
	let lent = $state<string>();
	async function lend(line: string) {
		lent = line;
		const why = await fit.lend(room.id, line);
		lent = undefined;
		if (why) shell.tell(why);
	}
	/** Con Intro o con el botón, que envía el formulario: mandar lo escrito o, si está en ello, pararlo. */
	const enter = () => (now ? void fit.hush(room.id) : send());

	const options = $derived<Option[][]>([
		[room.name ? { value: 'editar', label: 'Editar grupo', icon: Pencil } : { value: 'ajustes', label: `Ajustes de ${title}`, icon: Settings }, ...(bot ? [{ value: 'programar', label: 'Programar una tarea', icon: CalendarClock }] : [])],
		[...(lines.length ? [{ value: 'vaciar', label: 'Vaciar el chat', icon: Trash, danger: true }] : []), ...(room.name ? [{ value: 'fuera', label: 'Eliminar grupo', icon: Trash, danger: true }] : [])]
	]);
	function onact(value: string) {
		if (value === 'ajustes') shell.bot = { id: room.id };
		if (value === 'editar') shell.group = { id: room.id };
		if (value === 'programar') shell.job = { bot: room.id };
		if (value === 'vaciar') void fit.leave(room.id).then(() => shell.tell('Chat vaciado. botzcore lo guarda 30 días en su papelera'), (error: Error) => shell.tell(error.message));
		if (value === 'fuera') void fit.disband(room.id).then(() => (goto('/equipo'), shell.tell('Grupo eliminado. botzcore guarda lo hablado 30 días en su papelera')), (error: Error) => shell.tell(error.message));
	}

	/** El mensaje sobre el que se abre el menú; sobre el fondo, ninguno: sale el del chat. */
	let over = $state<Line>();
	const point = (event: Event) => {
		const id = (event.target as Element).closest<HTMLElement>('[data-said]')?.dataset.said;
		over = id ? lines.find((one) => one.id === id) : undefined;
	};
	const teachable = $derived(room.bots.filter((id) => fit.bot(id)?.here));
	const lineOptions = $derived<Option[][]>([[{ value: 'copiar', label: 'Copiar', icon: Copy }, ...(over?.by === 'yo' && over.text && !over.care && teachable.length ? [{ value: 'regla', label: room.name ? 'Que todos lo recuerden siempre' : `Que ${title} lo recuerde siempre`, icon: ScrollText }] : [])]]);
	function online(value: string, one: Line) {
		if (value === 'copiar') void copy(called(one.text));
		if (value === 'regla') void Promise.all(teachable.map((id) => fit.teach(id, simple(one.text)))).then(() => shell.tell('Quedó en sus reglas'), (error: Error) => shell.tell(error.message));
	}
</script>

{#snippet face(id: string, size: number)}<Face bot={id} {size} />{/snippet}

<section class="talking" aria-label="Conversación con {title}">
	<header>
		<a {@attach phone ? lens : undefined} class={['back', phone ? 'round' : 'tool']} href={at(watching ? `/equipo?con=${room.id}` : '/equipo')} aria-label="Volver al equipo" onclick={shell.back}><ChevronLeft size={phone ? 24 : 18} strokeWidth={1.75} /></a>
		<button type="button" {@attach phone ? lens : undefined} class={['person', { glass: phone }]} title={room.name ? 'Editar grupo' : `Ajustes de ${title}`} onclick={() => onact(room.name ? 'editar' : 'ajustes')}>
			<Faces {room} size={phone ? 36 : 40} />
			<span><strong class="cut">{title}</strong><span class="quiet cut">{now ? `${room.name ? `${fit.nameOf(now.bot)}: ` : ''}${now.words}…` : room.name ? room.bots.map(fit.nameOf).join(', ') : bot?.does}</span></span>
		</button>
		<div class={['tools', { glass: phone }]} {@attach phone ? lens : undefined}>
			{#if able}
				<button type="button" class={['tool', { on: calling }]} aria-label={calling ? 'Volver a la llamada' : `Llamar a ${title}`} title={calling ? 'Volver a la llamada' : 'Llamar'} onclick={() => void call.start(room.id)}><Phone size={phone ? 20 : 18} strokeWidth={1.75} /></button>
				<a class={['tool', { on: watching }]} href={at(`/equipo?con=${room.id}${watching ? '' : `&ver=${room.bots[0]}`}`)} aria-label={watching ? 'Cerrar la pantalla' : 'Ver su pantalla'} title={watching ? 'Cerrar la pantalla' : 'Ver su pantalla'}><AppWindow size={phone ? 20 : 18} strokeWidth={1.75} /></a>
			{/if}
			<Options label="Opciones del chat" groups={options} {onact}>{#snippet trigger()}<EllipsisVertical size={phone ? 20 : 18} strokeWidth={1.75} />{/snippet}</Options>
		</div>
	</header>

	<div class="wall">
		<Options label={over ? 'Opciones del mensaje' : 'Opciones del chat'} groups={over ? lineOptions : options} onact={(value) => (over ? online(value, over) : onact(value))}>
			{#snippet area(props)}
		<div {...props} class="thread" bind:this={thread} oncontextmenucapture={point} onpointerdowncapture={point}>
			<div class="lines" role="log" aria-label="Mensajes">
				{#if shown < lines.length}{#key shown}<div {@attach near(() => void earlier())}></div>{/key}{/if}
				{#each days as { day, runs } (day)}
					<p class="day">{daySaid(day, fit.today)}</p>
					{#each runs as run (run[0].id)}
						<div class="run">
							{#each run as one, nth (one.id)}
								{#if one.call}
									<p class="day called"><Phone size={13} strokeWidth={2} />Llamada de {clock(one.call)}</p>
								{:else}
									{@const bare = !!one.files?.length && one.text === 'Mira esto.'}
									<div class={['line', { ours: one.by === 'yo' }]}>
										<div class={['bubble', { tail: !nth, framed: one.files?.some((it) => /^(image|video)\//.test(it.kind)) }]} data-said={one.id}>
											{#if room.name && one.by !== 'yo' && !nth}<p class="bot"><Face bot={one.by} size={18} />{fit.nameOf(one.by)}</p>{/if}
											{#if one.job}<p class="auto"><CalendarClock size={14} strokeWidth={2} />Tarea programada</p>{/if}
											{#if one.files}<Files {one} bot={one.by === 'yo' ? room.bots[0] : one.by} />{/if}
											<div class={['words', { rich: one.by !== 'yo', dictated: one.voice }]}>{#if one.by === 'yo'}{bare ? '' : called(one.text)}{:else}<Markdown text={called(one.text)} />{/if}<span class="meta figures">{#if one.spoken}<span role="img" aria-label="Dicho en una llamada" title="Dicho en una llamada"><AudioLines size={13} strokeWidth={2} /></span>{/if}<time datetime={new Date(one.at).toISOString()}>{hour(one.at)}</time></span></div>
											{#if one.pointed}<p class="quiet">Te dejó {one.pointed.length === 1 ? `«${one.pointed[0].name}»` : `${one.pointed.length} archivos`} en botzcore.</p>{/if}
											{#each one.offers as offer (offer.id)}<div class="offered"><Proposal {offer} bare /></div>{/each}
											{#if one.screen && (!now || lent === one.id)}
												<div class="lend">
													<p>{lending(fit.nameOf(one.by))}</p>
													<Button look="primary" icon={AppWindow} label={lent === one.id ? 'Activando…' : 'Activar y continuar'} disabled={!!lent || !fit.bot(one.by)?.here} onclick={() => void lend(one.id)} />
												</div>
											{/if}
											<div class="acts"><button type="button" class="tool" aria-haspopup="menu" aria-label="Opciones del mensaje" title="Opciones del mensaje" onclick={menuHere}><EllipsisVertical size={15} strokeWidth={2} /></button></div>
										</div>
									</div>
									{#if one.care}<div class="care" role="note"><HeartPulse size={22} strokeWidth={1.75} /><div><strong>{one.care.title}</strong><p>{one.care.text}</p></div></div>{/if}
								{/if}
							{/each}
						</div>
					{/each}
				{:else}
					<p class="day none">{room.name ? 'Contestan todos, o solo a quien nombres con @.' : `Dile hola a ${title}. Ya sabe cómo va tu plan.`}</p>
				{/each}
				{#if writing}<div class="run"><div class="line"><div class="bubble tail">{#if room.name && now}<p class="bot"><Face bot={now.bot} size={18} />{fit.nameOf(now.bot)}</p>{/if}<div class="words rich"><Markdown text={called(writing)} growing /></div></div></div></div>
				{:else if now}<p class="day busy" role="status"><Face bot={now.bot} size={22} live />{room.name ? `${fit.nameOf(now.bot)}: ` : ''}{now.words}…</p>{/if}
				{#if trouble && !now}<Notice tone="warn">{trouble}{#snippet actions()}<Button look="bordered" size="small" label="Abrir botzcore" onclick={home} />{/snippet}</Notice>
				{:else if far}<Notice tone="warn">botzcore no contesta ahora, así que {title} no puede responder. Lo demás de {given.name} sigue funcionando.</Notice>
				{:else if !now && able && !lines.at(-1)?.screen}<div class="quick">{#if about}<span class="chip about">{about.name}</span>{/if}{#each asks as one (one)}<button type="button" class="chip" onclick={() => send(one)}>{one}</button>{/each}</div>{/if}
			</div>
		</div>
			{/snippet}
		</Options>
		<form onsubmit={(event) => (event.preventDefault(), enter())}>
			{#if room.name}<Mentions bind:this={menu} bots={fit.bots.filter((one) => room.bots.includes(one.id))} {text} {caret} put={(from, to, written, at) => input?.put(from, to, written, at)} />{/if}
			<!-- El pie y su clase son lo que busca la pintura de los bots (toss/splashes.ts) para seguir las esquinas del campo. -->
			<footer>
				<Buddies {room} {presence} />
				<div class="chat-entry">
					<Input bind:this={input} {presence} bind:text bind:field bind:caret files={shownFiles} onattach={attach} ondetach={detach} onretry={(key) => { const one = files.find((it) => it.key === key); if (one) void put(key, one.file); }} onkey={(event) => menu?.key(event) ?? false} busy={!!now} longest={8000} faces={(id) => fit.bot(id)} {face} onsend={enter} unable={!able ? 'Este bot ya no está en botzcore.' : far ? 'botzcore no contesta ahora.' : coming ? 'Espera a que se adjunte.' : undefined} placeholder={room.name ? 'Escríbele al grupo, o a uno con @…' : `Escríbele a ${title}…`} />
					<HoldNote empty={!text.trim() && !files.length && !now && able && !far} onnote={note} />
				</div>
			</footer>
		</form>
	</div>
</section>

<style>
	.tools {
		display: flex;
		gap: 0.25rem;
	}
	.tools > .on {
		background-color: color-mix(in oklab, var(--color-ink) 9%, transparent);
	}
	form,
	.chat-entry {
		position: relative;
	}
	/* Lo que dice una nota de voz, debajo de ella. */
	.dictated {
		font-size: 0.9375rem;
		opacity: 0.85;
	}
	.rich {
		white-space: normal;
	}
	.auto {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.8125rem;
		opacity: 0.8;
	}
	.offered {
		width: min(24rem, 100%);
		margin-block: 0.5rem 0.25rem;
	}
	/* El ancho lo pone la burbuja: así el aviso no la estira ni se sale de ella. */
	.bubble:has(> .lend) {
		width: min(25.5rem, 100%);
	}
	.lend {
		display: grid;
		gap: 0.75rem;
		margin-block: 0.625rem 0.375rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-line);
		font-size: 0.8125rem;
		line-height: 1.25rem;

		& p {
			color: var(--color-muted);
			text-wrap: pretty;
		}
	}
	/* Las opciones, al lado del mensaje: encima taparían lo que el bot propone. */
	.acts {
		position: absolute;
		top: 0;
		left: calc(100% + 0.25rem);
		opacity: 0;
		transition: opacity 140ms var(--ease-fluid);

		.ours & {
			right: calc(100% + 0.25rem);
			left: auto;
		}
		.line:hover &,
		&:focus-within {
			opacity: 1;
		}
	}
	.quick {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin-top: 0.5rem;

		& .chip {
			background-color: var(--theirs);
			color: var(--color-ink);
		}
		& .about {
			background-color: var(--done);
			color: var(--on-done);
			cursor: default;
		}
	}
	.lines :global(.notice) {
		background-color: var(--theirs);
	}
	.care {
		display: flex;
		gap: 0.75rem;
		justify-self: center;
		width: min(100%, 30rem);
		margin-block: 0.375rem;
		padding: 0.875rem 1rem;
		border-radius: var(--round-md);
		background-color: light-dark(#fff1d6, #3d2f12);
		color: light-dark(#3f2b00, #ffe9bd);
		line-height: 1.375rem;

		& :global(svg) {
			flex: none;
			margin-top: 0.0625rem;
		}
		& strong {
			font-weight: 650;
		}
	}
</style>
