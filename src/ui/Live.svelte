<script lang="ts">
	import { Button } from '@botzcore/ui';
	import Power from '@lucide/svelte/icons/power';
	import { untrack } from 'svelte';
	import { heart, type Channel } from '../shell/heart.svelte';
	import { fit } from '../fit/fit.svelte';
	import type { Bot } from '../fit/types';
	import { lending } from './lending';
	import { desktopClipboard } from './screen/desktopClipboard';
	import { desktopInput } from './screen/desktopInput';

	// La pantalla de un bot, en directo. Se mira, y cuando la persona la toma (`take`), lo que haga con el ratón y el teclado pasa a ella
	// y el bot espera. Lo que se dicen es lo de botzcore (app/src/ui/chat/Desktop.svelte).
	let { bot, room, working = false, control = $bindable('view') }: { bot: Bot; /** El chat desde el que se mira. */ room: string; /** Si está con algo: puede encenderla en cualquier momento. */ working?: boolean; control?: 'view' | 'pending' | 'mine' } = $props();

	type Screen = { width: number; height: number; online: boolean; busy: boolean; manual: boolean; paused: boolean; native?: boolean; keys?: boolean; fine?: boolean; clipboard?: boolean; tab?: string; url?: string; copied?: string; escape?: boolean };
	/** Cómo de grande se dibuja lo que abre: el de un computador, que es para el que están hechas estas páginas. */
	const size = { width: 1280, height: 800 };

	// Valores sueltos, y no el bot ni la conexión: esos se renuevan enteros cada poco, y con ellos la pantalla se cerraría y se abriría sin parar.
	const whose = $derived(bot.id);
	const machine = $derived(fit.machineOf(whose, room));
	const way = $derived(heart.wayTo(machine));
	let power = $state<'asking' | 'on' | 'off' | 'none' | 'opening'>('asking');
	let trouble = $state('');
	let picture = $state('');
	let screen = $state.raw<Screen>();
	let channel = $state.raw<Channel>();
	let clipboard = $state.raw<ReturnType<typeof desktopClipboard>>();
	let nth = $state(0);
	let onrefused: ((why?: string) => void) | undefined;

	async function ask(open = false) {
		const id = bot.id;
		if (open) [power, trouble] = ['opening', ''];
		const got = await heart.power(id, machine, open);
		// Mientras se encendía pudo preguntarse otra vez: vale lo que diga el encendido.
		if (id !== bot.id || (!open && power === 'opening')) return;
		if (typeof got === 'string') [power, trouble] = [got, ''];
		else {
			power = 'off';
			trouble = got.why;
		}
	}
	$effect(() => {
		void whose;
		void nth;
		if (way) untrack(() => void ask());
	});
	// Apagada, se vuelve a preguntar de vez en cuando: el bot la enciende cuando le hace falta, y se le puede activar desde el chat.
	$effect(() => {
		if (power !== 'off' && power !== 'none') return;
		const timer = setInterval(() => nth++, working ? 2000 : 8000);
		return () => clearInterval(timer);
	});

	/** Lo último que se vio: se queda mientras se vuelve a conectar, para que un corte no se note. */
	let shown = '';
	function wipe() {
		if (shown) URL.revokeObjectURL(shown);
		shown = picture = '';
		screen = undefined;
	}
	$effect(() => {
		void whose;
		return () => untrack(wipe);
	});
	$effect(() => {
		if (power === 'off' || power === 'none') untrack(wipe);
	});

	$effect(() => {
		if (power !== 'on' || !way) return;
		const [id, on] = [whose, machine];
		return untrack(() => watch(id, on));
	});
	function watch(id: string, on: string | undefined) {
		let over = false;
		const begun = Date.now();
		const line = heart.screen(
			id,
			on,
			(data) => {
				if (over) return;
				if (typeof data === 'string') return told(JSON.parse(data));
				const old = shown;
				picture = shown = URL.createObjectURL(data);
				if (old) setTimeout(() => URL.revokeObjectURL(old), 400);
				// Que se vea esta antes de pedir la siguiente.
				return new Promise<void>((done) => requestAnimationFrame(() => done()));
			},
			() => {
				if (over) return;
				lost();
				// Un corte después de un rato viéndola: se pregunta enseguida cómo está. Si ni llegó a abrirse, se espera.
				if (Date.now() - begun > 3000) [power, nth] = ['asking', nth + 1];
				else power = 'off';
			}
		);
		channel = line;
		return () => {
			over = true;
			if (control !== 'view') line?.send('release');
			line?.close();
			channel = undefined;
			lost();
		};
	}
	const native = $derived(!!screen?.native);
	$effect(() => {
		if (!channel || !native) return;
		const line = channel;
		line.send(JSON.stringify({ op: 'viewport', ...size }));
		return () => line.send(JSON.stringify({ op: 'viewport' }));
	});

	function told(said: Screen & { control?: string; clipboard?: unknown; watchResult?: unknown; webAccess?: unknown; peer?: unknown }) {
		if (said.control === 'granted') {
			if (control !== 'pending') return;
			control = 'mine';
			clipboard = screen?.clipboard || screen?.keys ? desktopClipboard(() => undefined) : undefined;
			return;
		}
		if (said.control) {
			const refused = control === 'pending';
			lost();
			return refused ? onrefused?.() : undefined;
		}
		if (typeof said.clipboard === 'string') return clipboard?.copied(said.clipboard);
		if (said.watchResult || said.webAccess || said.peer !== undefined && typeof said.peer === 'object') return;
		if (typeof said.copied === 'string') clipboard?.copied(said.copied);
		if (said.escape && control === 'mine') release();
		screen = said;
		if (said.online === false) power = 'off';
	}
	function lost() {
		control = 'view';
		clipboard = undefined;
	}

	/** Recién abierta, sin ninguna página: se vería como un rectángulo vacío. */
	const blank = $derived(!!screen?.native && control === 'view' && screen.url === 'about:blank');
	/** Si aún no se le ha dado: no hay nada que tomar. */
	export const lacking = () => power === 'none';
	/** Si ahora se puede tomar: nadie más la tiene, y el bot no está en medio de algo. */
	const ready = () => !!channel && !!screen?.online && !screen.busy && !screen.manual && !screen.paused;
	/** Si está ocupada: el bot la está usando, o la lleva otra persona. */
	export const taken = () => !!screen && (screen.busy || screen.manual || screen.paused);
	/** La toma. Apagada, la enciende antes. */
	export async function take(refused?: (why?: string) => void) {
		control = 'pending';
		// Sin saber cómo está, primero se pregunta. Y sin activar, no se activa por detrás: lo decide la persona, con el aviso delante.
		if (power === 'off' && trouble) await ask();
		if (power === 'none') {
			lost();
			return refused?.(`Activa primero el navegador de ${bot.name}`);
		}
		if (power === 'off' && !trouble) await ask(true);
		for (let tries = 0; tries < 60 && power === 'on' && !ready(); tries++) await new Promise((done) => setTimeout(done, 250));
		if (control !== 'pending') return;
		if (!ready()) {
			lost();
			return refused?.(trouble);
		}
		onrefused = refused;
		channel!.send(screen!.keys ? JSON.stringify({ op: 'take', key: crypto.randomUUID() }) : 'take');
	}
	export function release() {
		if (control !== 'view') channel?.send('release');
		lost();
	}
</script>

<div class={['live', { mine: control === 'mine' }]}>
	{#if picture && screen && !blank}
		<div class="page" style:--wide={screen.width} style:--high={screen.height}>
			<img src={picture} alt="Pantalla de {bot.name}" draggable="false" />
			{#if !channel}<p class="again floating" role="status">Volviendo a conectar…</p>{/if}
			{#if control === 'mine' && channel}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="hand" role="application" aria-label="Pantalla de {bot.name}. La manejas tú; con Escape la devuelves." tabindex="0" use:desktopInput={{ socket: channel, width: screen.width, height: screen.height, release, clipboard, pasteOnly: screen.native, fine: screen.fine, keys: screen.keys }}></div>
			{/if}
		</div>
	{:else}
		<div class="none">
			{#if !heart.watches(machine)}<p class="quiet">Esta versión de botzcore no deja ver la pantalla de un bot. Actualiza botzcore en tu equipo.</p>
			{:else if blank}<p class="quiet">El navegador de {bot.name} está encendido, sin ninguna página abierta.</p>
			{:else if power === 'none'}
				<p>{bot.name} todavía no tiene activado su navegador.</p>
				<p class="quiet">{lending(bot.name)}</p>
				<Button look="primary" icon={Power} label="Activar su navegador" onclick={() => void ask(true)} />
			{:else if power === 'off'}
				<p class="quiet">{trouble || `La pantalla de ${bot.name} está apagada. Se enciende sola cuando tiene algo que hacer.`}</p>
				<Button size="small" look="bordered" icon={Power} label={trouble ? 'Volver a intentarlo' : 'Encenderla'} onclick={() => void ask(!trouble)} />
			{:else}<p class="quiet" role="status">{power === 'opening' ? `Encendiendo la pantalla de ${bot.name}…` : `Conectando con la pantalla de ${bot.name}…`}</p>{/if}
		</div>
	{/if}
</div>

<style>
	.live {
		container-type: size;
		display: grid;
		flex: 1;
		place-items: center;
		min-height: 12rem;
		overflow: hidden;
		background-color: color-mix(in oklab, var(--color-ink) 5%, transparent);

		&.mine {
			box-shadow: inset 0 0 0 2px var(--accent);
		}
	}
	/* Entera, tan grande como quepa. */
	.page {
		position: relative;
		width: min(100cqw, 100cqh * var(--wide) / var(--high));
		aspect-ratio: var(--wide) / var(--high);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		user-select: none;
	}
	/* Solo si tarda: un corte de un instante no se cuenta. */
	.again {
		position: absolute;
		bottom: 0.75rem;
		left: 50%;
		padding: 0.375rem 0.75rem;
		border-radius: 999px;
		font-size: 0.8125rem;
		white-space: nowrap;
		translate: -50% 0;
		animation: tell 200ms 1.5s backwards;
	}
	@keyframes tell {
		from {
			opacity: 0;
		}
	}
	.hand {
		position: absolute;
		inset: 0;
		cursor: default;
		outline: none;
		touch-action: none;
	}
	.none {
		display: grid;
		justify-items: center;
		gap: 0.75rem;
		max-width: 22rem;
		padding: 1.5rem;
		text-align: center;
		text-wrap: pretty;
	}
</style>
