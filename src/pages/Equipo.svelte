<script lang="ts">
	import { ago, Avatar, Button, defaultLook, Segments, Select, ToolButton } from '@botzcore/ui';
	import { eased } from '@botzcore/ui/look';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Phone from '@lucide/svelte/icons/phone';
	import Plus from '@lucide/svelte/icons/plus';
	import Users from '@lucide/svelte/icons/users';
	import X from '@lucide/svelte/icons/x';
	import { crafts } from '../fit/crafts';
	import { clock } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { at, goto, page } from '../shell/route.svelte';
	import { call } from '../ui/call.svelte';
	import Drive from '../ui/Drive.svelte';
	import Face from '../ui/Face.svelte';
	import Faces from '../ui/Faces.svelte';
	import { glide } from '../ui/glide.svelte';
	import InkRim from '../ui/InkRim.svelte';
	import Jobs from '../ui/Jobs.svelte';
	import RoomView from '../ui/Room.svelte';
	import { lineOf, titleOf } from '../ui/rooms';
	import { shell } from '../ui/shell.svelte';
	import { slide } from '../ui/slide';
	import Solo from '../ui/Solo.svelte';
	import Soon from '../ui/Soon.svelte';

	// El equipo: los chats con cada bot y con los grupos, las llamadas y lo que los bots hacen solos. Al lado del chat se puede ver la
	// pantalla de uno; donde no caben los dos, se desliza encima.
	let width = $state(0);
	const phone = $derived(shell.phone.current);
	const con = $derived(page.url.searchParams.get('con'));
	/** Donde no caben la lista y un chat a la vez (una tableta de pie): o la una o el otro. */
	const tight = $derived(!phone && width > 0 && width < 724);
	const open = $derived(fit.room(con) ?? (phone || tight ? undefined : fit.rooms[0]));
	/** El chat que se cierra sigue a la vista mientras se desliza: hasta que se va, es el de antes. */
	let last: typeof open;
	const shown = $derived((last = open ?? last));
	const missing = $derived(crafts.filter((one) => !fit.bots.some((bot) => bot.craft === one.value)));
	const seen = $derived(open && fit.bots.find((one) => one.id === page.url.searchParams.get('ver') && open.bots.includes(one.id)));
	/** Lo mismo con la pantalla: mientras se va, la de antes. */
	let before: typeof seen;
	const screen = $derived((before = seen ?? before));
	const beside = $derived(width >= 760);
	const see = (id?: string) => goto(`/equipo?con=${open?.id}${id ? `&ver=${id}` : ''}`);
	/** La pantalla llega desde la derecha, mientras la lista y el chat se van a la izquierda (glide). Nada cambia de tamaño por el camino. */
	const expand = (_: Element) => ({ ...eased(320), css: (_: number, u: number) => `transform: translateX(${u * 100}%)` });
	const split = $derived(!!seen && beside);
	let frame = $state<HTMLElement>();
	/** Lo ancha que es la lista, sabido de antes: preguntarlo al abrir obligaría a colocar la página en ese momento. */
	let listed = $state(0);
	glide(
		() => split,
		() => (phone ? [] : [frame?.querySelector(':scope > .list'), frame?.querySelector(':scope > .open')]),
		() => listed
	);

	let view = $state<'chats' | 'llamadas' | 'tareas'>('chats');
	const calls = $derived(fit.rooms.flatMap((room) => room.said.filter((one) => one.call).map((one) => ({ room, one }))).sort((a, b) => b.one.at - a.one.at).slice(0, 30));
</script>

<div class="inbox" bind:clientWidth={width}>
	<div class={['sheet window', { split }]} bind:this={frame}>
		<div class={['list', { folded: split, away: tight && !!open }]} inert={!!seen || (phone && !!open)} bind:offsetWidth={listed}>
			<header class="head team"><h1 class="page-title">Equipo</h1></header>
			{#if fit.bots.length}<div class="views"><Solo><Segments bind:value={view} options={[{ value: 'chats', label: 'Chats' }, { value: 'llamadas', label: 'Llamadas' }, { value: 'tareas', label: 'Tareas' }]} label="Qué se ve" /></Solo></div>{/if}
			{#if view === 'tareas' && fit.bots.length}<div class="tasks"><Jobs /></div>
			{:else if view === 'llamadas' && fit.bots.length}
				<ul>
					{#each fit.rooms as room (room.id)}
						<li><button type="button" class="hire" disabled={!room.bots.some((id) => fit.bot(id)?.here)} onclick={() => void call.start(room.id)}><Faces {room} size={52} /><span class="what"><span class="name cut">{titleOf(room)}</span><span class="last cut">{room.name ? room.bots.map(fit.nameOf).join(', ') : fit.bot(room.id)?.does}</span></span><Phone size={20} strokeWidth={1.75} /></button></li>
					{/each}
				</ul>
				{#if calls.length}
					<h2 class="part-title was">Las últimas</h2>
					<ul class="past">{#each calls as { room, one } (one.id)}<li><a href={at(`/equipo?con=${room.id}`)}><Faces {room} size={40} /><span class="what"><span class="name cut">{titleOf(room)}</span><span class="last cut">{clock(one.call!)}, {ago(one.at, Date.now())}</span></span></a></li>{/each}</ul>
				{/if}
			{:else}
				<ul>
					{#each fit.rooms as room (room.id)}
						{@const last = room.said.at(-1)}
						{@const now = fit.doingIn(room.id)}
						{@const bot = room.name ? undefined : fit.bot(room.id)}
						<li><a href={at(`/equipo?con=${room.id}`)} class={{ current: open?.id === room.id, unread: room.unread }} aria-current={open?.id === room.id ? 'true' : undefined}>
							<Faces {room} size={52} />
							<span class="what"><span class="top"><span class="name cut">{titleOf(room)}</span>{#if last}<time datetime={new Date(last.at).toISOString()}>{ago(last.at, Date.now()).replace('hace ', '')}</time>{/if}</span><span class="under"><span class="last cut">{bot && !bot.here ? 'Ya no está en botzcore' : now ? `${room.name ? `${fit.nameOf(now.bot)}: ` : ''}${now.words}${now.mood === 'waiting' ? '' : '…'}` : last ? `${(room.name || last.by === 'yo') && !last.call ? `${fit.nameOf(last.by)}: ` : ''}${lineOf(last)}` : (bot?.does ?? room.bots.map(fit.nameOf).join(', '))}</span>{#if room.unread}<span class="many figures">{room.unread}</span>{/if}</span></span>
						</a>{#if now}<InkRim {now} />{/if}</li>
					{/each}
					{#each missing as one (one.value)}
						<li><button type="button" class="hire" onclick={() => (shell.hiring = { craft: one.value })}><span class="ghost"><Avatar avatar={{ ...defaultLook, shape: one.face[0], tint: one.face[1] }} size={52} seed={7} still quiet /></span><span class="what"><span class="name">{one.label}</span><span class="last">{one.said}</span></span><Plus size={22} strokeWidth={2} /></button></li>
					{/each}
				</ul>
				{#if fit.bots.length > 1 || !missing.length}<div class="more">{#if !missing.length}<Button look="bordered" icon={Plus} label="Sumar un bot" onclick={() => (shell.hiring = {})} />{/if}{#if fit.bots.length > 1}<Button look="bordered" icon={Users} label="Nuevo grupo" onclick={() => (shell.group = {})} />{/if}</div>{/if}
			{/if}
		</div>
		{#if open}
			<div class={['open', { narrow: split, alone: tight }]} inert={!!seen && !beside} transition:slide={phone}><Soon wait>{#key shown!.id}<RoomView room={shown!} watching={!!seen} />{/key}</Soon></div>
			{#if seen}
				<div class={['seen', { over: !beside }]} data-wall={beside ? '' : undefined} transition:expand><div class="whole">
					<header>
						{#if !beside}<Button size="small" look="bordered" icon={ChevronLeft} label="Chat" onclick={() => see()} />{/if}
						<Face bot={screen!.id} size={28} live />
						{#if shown!.bots.length > 1}<Select value={screen!.id} options={fit.bots.filter((one) => shown!.bots.includes(one.id)).map((one) => ({ value: one.id, label: `Pantalla de ${one.name}` }))} label="Qué pantalla se ve" onchange={see} />
						{:else}<h2 class="part-title cut">Pantalla de {screen!.name}</h2>{/if}
						<span class="gap"></span>
						{#if beside}<ToolButton label="Cerrar la pantalla" onclick={() => see()}><X size={18} strokeWidth={1.75} /></ToolButton>{/if}
					</header>
					{#key `${shown!.id}/${screen!.id}`}<Drive bot={screen!} room={shown!.id} />{/key}
				</div></div>
			{/if}
		{:else if !phone && !fit.bots.length}<div class="open nobody"><Avatar avatar={{ ...defaultLook, shape: 'orb', tint: 'ember' }} size={120} seed={3} watch playful quiet /><p class="part-title">Suma tu primer bot</p><p class="quiet">Hablas con él y te propone cambios. Tú decides cuáles.</p></div>{/if}
	</div>
</div>

<style>
	.list header.team.team {
		display: flex;
		margin-bottom: 0;
	}
	.views {
		padding: 0 0.875rem 0.625rem;
	}
	.tasks {
		flex: 1;
		min-height: 0;
		padding: 0.25rem 0.875rem 1rem;
		overflow-y: auto;
	}
	.was {
		padding: 0.75rem 1.125rem 0.375rem;
	}
	.list li:has(:global(canvas)) {
		position: relative;
	}
	.hire {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 4.75rem;
		padding: 0.625rem;
		border-radius: var(--round-md);
		text-align: left;
		cursor: pointer;

		&:hover:not(:disabled) {
			background-color: color-mix(in oklab, var(--color-ink) 5%, transparent);
		}
		&:disabled {
			opacity: 0.5;
			cursor: default;
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: -2px;
		}
		& .what {
			flex: 1;
			padding-right: 2rem;
		}
		& > :global(svg) {
			position: absolute;
			right: 1rem;
			flex: none;
			color: var(--color-muted);
		}
	}
	.ghost {
		flex: none;
		opacity: 0.45;
	}
	.more {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
		padding: 0.75rem 0.875rem 1rem;
	}
	.nobody {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 0.5rem;
		text-align: center;

		& .part-title {
			margin-top: 0.75rem;
		}
	}
	/* El chat, estrecho a la izquierda, y la pantalla con todo lo demás. */
	.window {
		--chat: clamp(20rem, 34%, 27rem);
		/** Lo que mide la cabecera de un chat (chat.css). */
		--head: 3.75rem;
		position: relative;

		/* Mientras la pantalla llega, lo que aún no ha cubierto se ve como el fondo del chat, que ya está en su ancho. */
		&.split {
			background: linear-gradient(to right, transparent var(--chat), var(--wall) var(--chat)) 0 var(--head) no-repeat, linear-gradient(var(--surface), var(--surface));
		}
	}
	.open {
		container-type: inline-size;

		&.narrow {
			flex: none;
			width: var(--chat);
		}
	}
	/* La lista se va entera por la izquierda, sin encogerse, y a la vez que llega la pantalla. Se la ve hasta que ha salido. */
	.list {
		/* Lo suyo no sale de ella: en el teléfono está detrás del chat, y sus pestañas asomarían mientras vuela un bot. */
		isolation: isolate;

		&.folded {
			margin-left: calc(-1 * clamp(18rem, 36%, 24rem));
			/* Recortada, y no `visibility`: eso lo heredan las caras de todos los bots, y habría que volver a calcularlas al acabar. */
			clip-path: inset(0 0 0 100%);
			animation: gone 320ms step-end;
		}
	}
	@keyframes gone {
		from {
			clip-path: none;
		}
	}
	/* Fuera de la fila, con su tamaño de siempre: al irse, el chat ya ocupa su sitio por debajo. */
	.seen {
		position: absolute;
		inset: 0 0 0 auto;
		z-index: 2;
		width: calc(100% - var(--chat));
		overflow: hidden;
		background: linear-gradient(var(--surface), var(--surface)) var(--color-page);

		&.over {
			width: 100%;
		}
	}
	.whole {
		display: flex;
		flex-direction: column;
		height: 100%;
		border-left: 1px solid var(--color-line);

		.over & {
			border-left: 0;
		}
		& > header {
			display: flex;
			flex: none;
			align-items: center;
			gap: 0.5rem;
			min-height: 3.75rem;
			padding-inline: 0.875rem 0.625rem;
		}
	}
	.gap {
		flex: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.list.folded {
			animation: none;
		}
	}
	@media (width >= 48rem) {
		/* Con la lista a la vista no hay adónde volver. */
		.open:not(.narrow, .alone) :global(.back) {
			display: none;
		}
		.inbox {
			padding: 0.75rem 0.75rem max(0.75rem, env(safe-area-inset-bottom)) 0.5rem;
		}
	}
	@media (width < 48rem) {
		.views {
			padding: 0.25rem 1rem 0.625rem;
		}
		.tasks {
			flex: none;
			padding: 0.25rem 1rem 1rem;
			overflow: visible;
		}
		.hire {
			gap: 0.875rem;
			padding: 0 1rem;
			border-radius: 0;
		}
		.more {
			padding-inline: 1rem;
		}
		.whole > header {
			padding-top: calc(var(--under) + 0.5rem);
			padding-bottom: 0.5rem;
		}
	}
</style>
