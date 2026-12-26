<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import { Avatar, defaultLook, Switch } from '@botzcore/ui';
	import { fly } from 'svelte/transition';
	import { eased } from '@botzcore/ui/look';
	import { crafts } from '../fit/crafts';
	import { weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { aims, levels, places, type Aim, type Level, type Me, type Place, type Shows } from '../fit/types';
	import About from '../ui/About.svelte';
	import PlaceMenu from '../ui/PlaceMenu.svelte';
	import Ring from '../ui/Ring.svelte';
	import { aimArt, levelArt, placeArt } from '../ui/pictures';
	import { given } from '../shell/given.svelte';
	import { shared, sharing } from '../shell/people';
	import { places as diaries } from '../shell/places.svelte';

	// La bienvenida: cuatro pasos cortos, y se sale con un plan para hoy.
	let step = $state(0);
	let me = $state<Me>({ name: '', aim: 'moverme', level: 'empiezo', place: 'casa', days: [0, 2, 4], sex: '', gentle: false, cares: '', since: 0 });
	let shows = $state<Shows>({ food: true, weight: true });
	let kg = $state<number>();
	let aim = $state<Aim>();
	let place = $state<Place>();
	let level = $state<Level>();
	const titles = ['¿Qué quieres lograr?', '¿Dónde y cómo entrenas?', '¿Qué días puedes?', '¿Llevamos tus calorías?'];
	/** Quien necesita ir suave no pasa por las calorías ni el peso: no se le llevan. */
	const steps = $derived(me.gentle ? 3 : 4);
	const ready = $derived([!!aim, !!place && !!level, true, true][step]);
	const guide = $derived(crafts[Math.min(step, 3) % 3]);
	const toggle = (day: number) => (me.days = me.days.includes(day) ? me.days.filter((one) => one !== day) : me.days.length < 6 ? [...me.days, day].sort((a, b) => a - b) : me.days);
	let scroller = $state<HTMLElement>();
	/** Cada paso se empieza a leer por arriba. */
	function move(by: number) {
		step += by;
		scroller?.scrollTo({ top: 0 });
	}
	function next() {
		if (!ready) return;
		if (step < steps - 1) return move(1);
		fit.begin({ ...($state.snapshot(me) as Me), aim: aim!, place: place!, level: level!, name: me.name.trim(), since: Date.now() }, me.gentle ? { food: false, weight: false } : ($state.snapshot(shows) as Shows));
		if (kg && !me.gentle) fit.weigh(kg);
	}
</script>

<div class="scroll" bind:this={scroller}>
	<div class="welcome">
		{#if !step && diaries.many}<div class="where"><PlaceMenu look="chip" />{#if diaries.here && shared(diaries.here)}<p class="quiet">{sharing(diaries.here)}</p>{/if}</div>{/if}
		<header>
			{#if step}<button type="button" class="tool" aria-label="Atrás" onclick={() => move(-1)}><ChevronLeft size={24} strokeWidth={1.75} /></button>{/if}
			<ol aria-label="Paso {step + 1} de {steps}">{#each titles.slice(0, steps) as one, at (one)}<li class={{ on: at <= step }}></li>{/each}</ol>
		</header>
		<div class="sun-top"><Ring many={steps} done={step + Number(ready)} size={136} label="Paso {step + 1} de {steps}"><Avatar avatar={{ ...defaultLook, shape: guide.face[0], tint: guide.face[1] }} size={80} seed={step + 3} mood={ready ? 'happy' : 'listening'} watch playful quiet /></Ring></div>
		{#key step}
			<section in:fly={{ x: 24, ...eased(260) }}>
				<h1 class="page-title">{titles[step]}</h1>
				{#if step === 0}
					<div class="picks" style:--across="1" role="radiogroup" aria-label={titles[0]}>{#each aims as one (one.value)}<button type="button" class="pick" role="radio" aria-checked={aim === one.value} onclick={() => (aim = one.value)}><img src={aimArt[one.value]} alt="" />{one.label}</button>{/each}</div>
					<input class="settings-input" bind:value={me.name} maxlength="40" placeholder="Tu nombre, si quieres" aria-label="Tu nombre" autocomplete="off" />
				{:else if step === 1}
					<div class="picks tall" style:--across="3" role="radiogroup" aria-label="Dónde">{#each places as one (one.value)}<button type="button" class="pick" role="radio" aria-checked={place === one.value} onclick={() => (place = one.value)}><img src={placeArt[one.value]} alt="" />{one.label.replace(/^En (el )?/, '').replace(/^./, (it) => it.toUpperCase())}</button>{/each}</div>
					<div class="picks" style:--across="1" role="radiogroup" aria-label="Cuánto">{#each levels as one (one.value)}<button type="button" class="pick" role="radio" aria-checked={level === one.value} onclick={() => (level = one.value)}><img src={levelArt[one.value]} alt="" />{one.label}</button>{/each}</div>
				{:else if step === 2}
					<div class="week">{#each weekLetters as letter, day (day)}<button type="button" class="pick" aria-label={weekNames[day]} aria-pressed={me.days.includes(day)} onclick={() => toggle(day)}>{letter}</button>{/each}</div>
					<div class="gentle"><Switch bind:checked={me.gentle}>Necesito ir suave</Switch><p class="quiet">Por embarazo, una lesión, una condición médica o mi relación con la comida.</p></div>
					{#if me.gentle}<p class="quiet">Tu plan será muy ligero, sin calorías ni peso. Antes de empezar, cuéntaselo a tu médico.</p>{/if}
				{:else}<About bind:me bind:shows bind:kg />{/if}
			</section>
		{/key}
		<footer>
			<button type="button" class="big" disabled={!ready} onclick={next}>{step < steps - 1 ? 'Seguir' : 'Empezar'}</button>
			{#if !step}<p class="quiet">{given.name} no reemplaza a un médico ni a un nutricionista.</p>{:else if step === 3}<p class="quiet">Puedes dejarlo en blanco y cambiarlo después.</p>{/if}
		</footer>
	</div>
</div>

<style>
	.welcome {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 27rem;
		min-height: 100%;
		margin-inline: auto;
		padding: calc(var(--under) + 0.75rem) 1.25rem max(1rem, env(safe-area-inset-bottom));
	}
	.where {
		display: grid;
		justify-items: center;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		text-align: center;
		text-wrap: balance;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 2.75rem;

		& .tool {
			width: 2.75rem;
			height: 2.75rem;
			margin-left: -0.75rem;
		}
		& ol {
			display: grid;
			flex: 1;
			grid-auto-columns: 1fr;
			grid-auto-flow: column;
			gap: 0.375rem;
		}
		& li {
			height: 0.375rem;
			border-radius: 999px;
			background-color: var(--data-rest);
			transition: background-color 260ms var(--ease-fluid);
		}
		& .on {
			background-color: var(--done);
		}
	}
	.sun-top {
		display: grid;
		flex: none;
		place-items: center;
		height: 10rem;
		margin-block: 0.5rem 1.25rem;
		border-radius: var(--radius);
		background-color: var(--sun);
		color: var(--on-sun);
	}
	section {
		display: grid;
		flex: 1;
		align-content: start;
		gap: 1rem;
	}
	:host .welcome h1.page-title {
		font-size: 1.75rem;
		line-height: 2rem;
	}
	.pick img {
		width: 2.25rem;
		height: 2.25rem;
	}
	.picks:has(img) .pick {
		justify-content: flex-start;
		gap: 0.875rem;
		min-height: 3.5rem;
		padding-inline: 1rem;
		font-size: 1.0625rem;
		font-weight: 600;
	}
	.picks.tall .pick {
		display: grid;
		justify-content: center;
		justify-items: center;
		gap: 0.375rem;
		padding: 0.875rem 0.25rem;

		& img {
			width: 2.75rem;
			height: 2.75rem;
		}
	}
	.gentle {
		display: grid;
		gap: 0.375rem;
		font-weight: 550;

		& .quiet {
			font-weight: 400;
		}
	}
	footer {
		display: grid;
		gap: 0.625rem;
		padding-top: 1.25rem;
		text-align: center;
	}
	@media (width >= 48rem) {
		.welcome {
			justify-content: center;
			padding-top: calc(var(--under) + 1.5rem);
			padding-bottom: 1.5rem;
		}
		section {
			flex: none;
			min-height: 19rem;
		}
	}
</style>
