<script lang="ts">
	import { EnvironmentProvider } from '@ark-ui/svelte/environment';
	import { Blank, Button, ConfirmButton } from '@botzcore/ui';
	import { rememberPress, scrollbars } from '@botzcore/ui/look';
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { agenda } from './fit/agenda.svelte';
	import { fit } from './fit/fit.svelte';
	import Comidas from './pages/Comidas.svelte';
	import Entrenar from './pages/Entrenar.svelte';
	import Entreno from './pages/Entreno.svelte';
	import Equipo from './pages/Equipo.svelte';
	import Hoy from './pages/Hoy.svelte';
	import Perfil from './pages/Perfil.svelte';
	import Progreso from './pages/Progreso.svelte';
	import Welcome from './pages/Welcome.svelte';
	import { given } from './shell/given.svelte';
	import { heart } from './shell/heart.svelte';
	import { kept } from './shell/kept.svelte';
	import { move } from './shell/move.svelte';
	import { places } from './shell/places.svelte';
	import { renew } from './shell/renew.svelte';
	import { page } from './shell/route.svelte';
	import { still } from './shell/still';
	import Dock from './ui/Dock.svelte';
	import GoalForm from './ui/GoalForm.svelte';
	import HabitForm from './ui/HabitForm.svelte';
	import MealForm from './ui/MealForm.svelte';
	import BotSettings from './ui/BotSettings.svelte';
	import CallMini from './ui/CallMini.svelte';
	import CallScreen from './ui/CallScreen.svelte';
	import Group from './ui/Group.svelte';
	import JobForm from './ui/JobForm.svelte';
	import Moving from './ui/Moving.svelte';
	import NewBot from './ui/NewBot.svelte';
	import PlaceMenu from './ui/PlaceMenu.svelte';
	import { shell } from './ui/shell.svelte';
	import TabBar from './ui/TabBar.svelte';
	import TopBar from './ui/TopBar.svelte';
	import Undo from './ui/Undo.svelte';
	import WeighForm from './ui/WeighForm.svelte';

	let { host }: { host: HTMLElement } = $props();

	const pages = { '/': Hoy, '/entreno': Entreno, '/entrenar': Entrenar, '/comidas': Comidas, '/progreso': Progreso, '/equipo': Equipo, '/perfil': Perfil };
	const Page = $derived(pages[page.url.pathname as keyof typeof pages] ?? Hoy);
	/** Entrenando no hay nada más en la pantalla. */
	const playing = $derived(page.url.pathname === '/entrenar');

	onMount(() => scrollbars.follow());
	$effect(() => (shell.touch.current ? still() : undefined));

	// Lo guardado y los bots, de botzcore. La máquina que los tiene puede tardar en contestar: se le vuelve a preguntar hasta que lo haga.
	let since = $state(0);
	// botzcore puede quitar Fitelia de la página, cambiar de entorno sin recargarla y volver a ponerla: hasta saber que se sigue en el mismo
	// diario no se enseña nada de lo que ya hubiera aquí.
	let sure = $state(false);
	$effect(() => {
		if (places.gone) untrack(() => move.follow());
	});
	onMount(() => {
		const begun = Date.now();
		let timer: ReturnType<typeof setTimeout> | undefined;
		// Al principio se mira muy seguido, que es lo que se espera al abrir; si tarda, con calma.
		const look = () => {
			clearTimeout(timer);
			since = Date.now() - begun;
			if (sure) {
				if (fit.phase === 'ready' || fit.phase === 'broken') return;
				if (kept.near) void fit.load();
				else if (since > 9000) fit.phase = 'away';
			}
			timer = setTimeout(look, since < 2500 ? 50 : 400);
		};
		void places.begin().then(() => ((sure = true), timer && look()));
		void heart.start();
		look();
		return () => (clearTimeout(timer), (timer = undefined));
	});
	// Si se acaba de poner una versión nueva, se dice; y de vez en cuando se mira si hay otra, con lo que botzcore ya sabe.
	let renewed = $state<string>();
	onMount(() => {
		if (given.kit) renewed = renew.begin(given.kit.plugin.id, given.kit.plugin.version);
		const look = () => document.visibilityState === 'visible' && heart.link === 'open' && void renew.look(false);
		const [first, timer] = [setTimeout(look, 20_000), setInterval(look, 30 * 60_000)];
		return () => (clearTimeout(first), clearInterval(timer));
	});
	$effect(() => {
		if (!renewed || fit.phase !== 'ready') return;
		const now = renewed;
		renewed = undefined;
		untrack(() => shell.tell(`${given.name} ya está en la versión ${now}`));
	});
	const arrived = places.arrived();
	$effect(() => {
		if (sure && arrived && fit.phase === 'ready' && fit.me) untrack(() => shell.tell(`Estás en «${arrived}»`));
	});
	const again = () => (void heart.start(), void fit.load());

	// Lo que cambie se guarda solo; lo que cambie en otro sitio se trae al volver a esta página.
	$effect(() => fit.save());
	$effect(() => {
		const turned = () => (document.visibilityState === 'hidden' ? fit.leaving() : (fit.tick(), void places.check().then(() => fit.sync()).catch(() => undefined)));
		addEventListener('pagehide', fit.leaving);
		document.addEventListener('visibilitychange', turned);
		return () => (fit.leaving(), removeEventListener('pagehide', fit.leaving), document.removeEventListener('visibilitychange', turned));
	});

	// De los bots del equipo se sigue lo que se habla, y lo que proponen se atiende según llega.
	const team = $derived(fit.data.team.map((one) => one.id));
	$effect(() => heart.follow(team));
	// Y lo que tienen programado, que lo lleva botzcore.
	onMount(() => agenda.begin());
	$effect(() => {
		if (fit.phase !== 'ready') return;
		void [heart.bots.map((one) => one.name), [...team.map((id) => fit.talkOf(id)), ...fit.data.groups.flatMap((one) => one.bots.map((id) => fit.talkOf(id, one.id)))].map((talk) => [talk?.read, talk?.ended, talk?.spoken.length]), fit.troubles];
		untrack(() => fit.attend());
	});
	$effect(() => {
		// Con la página detrás de otras, el navegador espacia el reloj: se mira la hora, no las vueltas.
		const timer = setInterval(() => (fit.tick(), void fit.clock()), 15_000);
		return () => clearInterval(timer);
	});
</script>

<svelte:window onpointerdowncapture={rememberPress} onclickcapture={rememberPress} onkeydown={rememberPress} />

<EnvironmentProvider value={() => host.shadowRoot ?? document}>
	{#if places.gone || move.to}<Moving />
	{:else if !sure || fit.phase !== 'ready'}
		<main class="alone">
			{#if sure && places.many && since > 1200}<div class="other"><PlaceMenu look="chip" /></div>{/if}
			{#if fit.phase === 'broken'}
				<Blank title="No se pudo leer lo guardado">
					botzcore lo tiene, pero le falta una parte. Prueba otra vez antes de empezar de cero.
					{#snippet actions()}<Button look="primary" label="Volver a probar" onclick={again} /><ConfirmButton label="Empezar de cero" asked="¿Perder lo guardado?" tone="danger" onconfirm={() => fit.renew()} />{/snippet}
				</Blank>
			{:else if fit.phase === 'away' && since > 1200}
				<Blank title="botzcore no contesta">
					{given.name} guarda lo tuyo en la máquina que tiene tus datos. Enciéndela y aparecerá solo.
					{#snippet actions()}<Button look="primary" label="Volver a probar" onclick={again} />{/snippet}
				</Blank>
			{:else if since > 1200}<p class="quiet" role="status" in:fade={{ duration: 200 }}>Abriendo {given.name}…</p>{/if}
		</main>
	{:else if !fit.me}
		<main class="full"><Welcome /></main>
	{:else}
		{#key fit.data.id}
			{#if !playing}{#if !shell.phone.current}<Dock />{:else}{#if page.url.pathname !== '/equipo' || !shell.deep}<TopBar />{/if}{#if !shell.deep}<TabBar />{/if}{/if}{/if}
			<main class={{ full: playing, placed: !!places.here }}><Page /></main>
			<MealForm />
			<HabitForm />
			<WeighForm />
			<GoalForm />
			<NewBot />
			<Group />
			<JobForm />
			<BotSettings />
		{/key}
		{#if fit.unsaved}<p class="unsaved floating" role="status">{fit.unsaved === 'full' ? 'No cabe más en botzcore: lo último no se guardó' : 'Sin guardar todavía: botzcore no contesta'}</p>{/if}
		<CallMini />
		<CallScreen />
	{/if}
	{#if !places.gone && !move.to}<Undo />{/if}
</EnvironmentProvider>

<style>
	/* La página entera, bajo la barra de botzcore. En el teléfono cada pantalla llega hasta arriba, por debajo de lo que flota. */
	main {
		position: fixed;
		inset: 0;
		z-index: 2;
		/* A los lados, con el teléfono tumbado, queda libre lo que tapa la cámara. */
		padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
	}
	.other {
		position: absolute;
		top: calc(var(--under) + 0.75rem);
		max-width: calc(100% - 2rem);
	}
	.alone {
		display: grid;
		place-items: center;
		padding: 1rem;
	}
	@media (width >= 48rem) {
		main:not(.full) {
			padding-top: var(--under);
		}
		main:not(.alone, .full) {
			padding-left: calc(13.5rem + env(safe-area-inset-left));
		}
	}
	.unsaved {
		position: fixed;
		top: calc(var(--under) + 0.625rem);
		left: 50%;
		z-index: 40;
		max-width: calc(100% - 2rem);
		padding: 0.5rem 0.875rem;
		border-radius: 999px;
		font-size: 0.875rem;
		translate: -50% 0;
	}
</style>
