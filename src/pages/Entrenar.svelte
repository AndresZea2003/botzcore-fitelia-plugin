<script lang="ts">
	import { Avatar, Button, Modal, seedOf } from '@botzcore/ui';
	import Check from '@lucide/svelte/icons/check';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Info from '@lucide/svelte/icons/info';
	import Phone from '@lucide/svelte/icons/phone';
	import X from '@lucide/svelte/icons/x';
	import { clock, dateShort, dayOf, long_, many, said } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { moveName, moveOf } from '../fit/moves';
	import { lastOf, limits } from '../fit/plan';
	import { run } from '../fit/run.svelte';
	import type { Feel, Set as Done } from '../fit/types';
	import { goto } from '../shell/route.svelte';
	import { call } from '../ui/call.svelte';
	import Figure from '../ui/Figure.svelte';
	import Ring from '../ui/Ring.svelte';
	import { shell } from '../ui/shell.svelte';
	import Stepper from '../ui/Stepper.svelte';

	// Entrenando: un ejercicio a la vez, a pantalla completa, con botones que se aciertan sin mirar.
	const now = $derived(run.now);
	const step = $derived(run.step);
	const move = $derived(step && moveOf(step.move));
	const sets = $derived(step ? run.setsOf(step.id) : []);
	const count = $derived(now?.count);
	const last = $derived(step && now ? lastOf(fit.data.sessions, step.move, now.at) : undefined);
	const coach = $derived(fit.coach('entreno'));
	let ending = $state(false);
	let how = $state(false);
	let hurts = $state(false);
	let leaving = $state(false);
	let feel = $state<Feel>();
	let more = $state(true);
	const over = $derived(ending || (run.complete && !count));
	/** «3 × 10 con 20 kg» si fueron iguales; si no, una por una. */
	function setsSaid(all: Done[]) {
		const each = all.map((one) => (one.secs ? long_(one.secs) : String(one.reps ?? '')));
		const kgs = all.map((one) => (one.kg ? said(one.kg) : ''));
		const same = (list: string[]) => list.every((one) => one === list[0]);
		if (same(each) && same(kgs)) return `${all.length} × ${each[0]}${kgs[0] ? ` con ${kgs[0]} kg` : ''}`;
		return all.map((_, at) => each[at] + (kgs[at] ? `×${kgs[at]} kg` : '')).join(' · ');
	}
	const next = $derived(feel ? run.onward(feel) : []);
	const total = $derived(now ? Object.values(now.done).reduce((sum, one) => sum + one.length, 0) : 0);

	$effect(() => {
		if (!now) void goto('/entreno');
	});
	// La pantalla no se apaga mientras se entrena, donde el navegador deja.
	$effect(() => {
		let lock: { release(): Promise<void> } | undefined;
		let gone = false;
		const hold = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				const got = await (navigator as unknown as { wakeLock?: { request(kind: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen');
				if (gone) void got?.release();
				else lock = got;
			} catch {
				// No deja: se apagará como siempre, y la cuenta sigue bien.
			}
		};
		void hold();
		document.addEventListener('visibilitychange', hold);
		return () => ((gone = true), void lock?.release().catch(() => undefined), document.removeEventListener('visibilitychange', hold));
	});

	// Deslizar a un lado u otro cambia de ejercicio.
	let from: { x: number; y: number } | undefined;
	const down = (event: PointerEvent) => (from = event.pointerType === 'mouse' ? undefined : { x: event.clientX, y: event.clientY });
	function up(event: PointerEvent) {
		if (!from || !now) return;
		const [x, y] = [event.clientX - from.x, event.clientY - from.y];
		from = undefined;
		if (Math.abs(x) > 56 && Math.abs(x) > Math.abs(y) * 1.6) run.go(now.index + (x < 0 ? 1 : -1));
	}
	function finish() {
		const some = run.some;
		run.finish(feel, more && !!next.length);
		void goto('/');
		if (some) shell.tell('Entreno guardado');
	}
	function drop() {
		leaving = false;
		run.drop();
	}
	function skip() {
		hurts = false;
		if (!now || !step) return;
		// Se deja como estaba y se sigue con otro: lo hecho queda.
		const rest = now.steps.findIndex((one, at) => at !== now.index && !run.full(one));
		run.stop();
		if (rest >= 0) run.go(rest);
		else ending = true;
	}
</script>

{#if now && step}
	<!-- La llamada, pequeña y sin mover de donde sale, tiene su hueco: no tapa el ejercicio. -->
	<div class={['play', { called: call.room && !call.big && !call.spot && shell.phone.current }]}>
		<header>
			<button type="button" class="way" aria-label="Salir" onclick={() => (run.some ? (leaving = true) : (run.drop(), goto('/entreno')))}><X size={24} strokeWidth={2} /></button>
			<ol aria-label="Ejercicios">{#each now.steps as one, at (one.id)}<li class={{ done: run.full(one), here: at === now.index && !over }}><button type="button" aria-label="{moveName(one.move)}{run.full(one) ? ', hecho' : ''}" aria-current={at === now.index ? 'step' : undefined} onclick={() => ((ending = false), run.go(at))}><i style:scale="{run.setsOf(one.id).length / one.sets} 1"></i></button></li>{/each}</ol>
			<button type="button" class="way" aria-label="Terminar" onclick={() => (ending = true)}><Check size={24} strokeWidth={2.25} /></button>
		</header>

		{#if over}
			<div class="end">
				<div class="big-face">{#if coach}<Avatar avatar={coach.look} seed={seedOf(coach.id)} size={132} mood={feel ? 'happy' : 'proposing'} watch playful quiet />{:else}<Ring many={now.steps.length} done={now.steps.filter(run.full).length} size={132} label="{now.steps.filter(run.full).length} de {now.steps.length} ejercicios"><Check size={56} strokeWidth={2.5} /></Ring>{/if}</div>
				<h1 class="score">{run.complete ? '¡Todo hecho!' : run.some ? 'Hasta aquí por hoy' : 'Sin series hechas'}</h1>
				<p>{many(total, 'serie', 'series')}, {Math.max(1, Math.round((Date.now() - now.at) / 60000))} min</p>
				{#if run.some}
					<h2 id="feel">¿Cómo lo sentiste?</h2>
					<div class="feel" role="radiogroup" aria-labelledby="feel">{#each ['Fácil', 'Bien', 'Duro'] as one, at (one)}<button type="button" role="radio" aria-checked={feel === at + 1} onclick={() => (feel = (at + 1) as Feel)}>{one}</button>{/each}</div>
					{#if next.length}
						<button type="button" class="next" role="switch" aria-checked={more} onclick={() => (more = !more)}><span class="check">{#if more}<Check size={18} strokeWidth={3} />{/if}</span><span><strong>La próxima, un poco más</strong>{#each next as one (one.step.id)}<span class="figures">{moveName(one.step.move)}: {[one.change.kg && `${said(one.change.kg)} kg`, one.change.reps && many(one.change.reps, 'vez', 'veces'), one.change.secs && long_(one.change.secs)].filter(Boolean).join(', ')}</span>{/each}</span></button>
					{/if}
				{/if}
			</div>
			<div class="does">
				{#if !run.complete}<button type="button" class="big soft" onclick={() => (ending = false)}>Seguir entrenando</button>{/if}
				<button type="button" class="big" onclick={finish}>{run.some ? 'Guardar' : 'Salir'}</button>
			</div>
		{:else}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div class="stage" onpointerdown={down} onpointerup={up} onpointercancel={() => (from = undefined)}>
				{#if count}
					<Ring part={run.part} size={250} label={count.kind === 'descanso' ? 'Descanso' : 'Tiempo'}><span class="time"><strong class="score" role="timer">{clock(run.left)}</strong><span>{count.kind === 'descanso' ? 'Descansa' : 'Aguanta'}</span></span></Ring>
				{:else}<div class="figure"><Figure move={step.move} /></div>{/if}
				{#if coach && !call.room}<button type="button" class="ring-up" aria-label="Llamar a {coach.name}" title="Llamar a {coach.name}" onclick={() => void call.start(coach.id)}><Avatar avatar={coach.look} seed={seedOf(coach.id)} size={44} still quiet /><span><Phone size={14} strokeWidth={2.5} /></span></button>{/if}
				<button type="button" class="side prev" aria-label="Ejercicio anterior" disabled={!now.index} onclick={() => run.go(now.index - 1)}><ChevronLeft size={28} /></button>
				<button type="button" class="side" aria-label="Ejercicio siguiente" disabled={now.index === now.steps.length - 1} onclick={() => run.go(now.index + 1)}><ChevronRight size={28} /></button>
			</div>
			<div class="what">
				<h1 class="score">{moveName(step.move)}{#if move}<button type="button" aria-label="Cómo se hace" onclick={() => (how = true)}><Info size={22} strokeWidth={2} /></button>{/if}</h1>
				<p class="figures">{#if count?.kind === 'descanso'}Sigue la serie {Math.min(sets.length + 1, step.sets)} de {step.sets}{:else if last}La última vez: {setsSaid(last.sets)}{:else}{move?.sides ? 'Cada lado' : 'Primera vez'}{/if}</p>
				<ol class="sets" aria-label="Series: {sets.length} de {step.sets}">{#each { length: Math.max(step.sets, sets.length) }, at (at)}<li class={{ done: at < sets.length, now: at === sets.length }}>{#if at < sets.length}<Check size={18} strokeWidth={3} />{:else}{at + 1}{/if}</li>{/each}</ol>
			</div>
			<div class="does">
				{#if count}
					<div class="time-ways"><button type="button" class="big soft" onclick={() => run.more(-15)}>−15 s</button><button type="button" class="big soft" onclick={() => run.more(15)}>+15 s</button></div>
					<button type="button" class="big" onclick={() => (count.kind === 'tiempo' ? run.hit(Math.max(1, Math.round((Date.now() - count.from) / 1000))) : run.stop())}>{count.kind === 'tiempo' ? 'Serie hecha' : 'Seguir'}</button>
				{:else if step.secs}
					<Stepper bind:value={() => step.secs ?? 30, (secs) => run.set({ secs })} label="Tiempo" step={step.secs >= 120 ? 60 : 5} min={limits.secs[0]} max={limits.secs[1]} show={long_} large />
					<button type="button" class="big" onclick={() => run.time()}>Empezar</button>
				{:else}
					<div class={['much', { two: !move || move.load }]}>
						<Stepper bind:value={() => step.reps ?? 10, (reps) => run.set({ reps })} label="Veces" unit={move?.sides ? 'por lado' : 'veces'} min={1} max={99} large />
						{#if !move || move.load}<Stepper bind:value={() => step.kg ?? 0, (kg) => run.set({ kg: kg || undefined })} label="Peso" unit="kg" step={(step.kg ?? 0) >= 20 ? 2.5 : 1} max={limits.kg[1]} large />{/if}
					</div>
					<button type="button" class="big" onclick={() => run.hit()}>Serie hecha</button>
				{/if}
				<div class="small"><button type="button" onclick={() => (hurts = true)}>Me duele algo</button>{#if sets.length}<button type="button" onclick={() => run.miss()}>Quitar la última serie</button>{/if}</div>
			</div>
		{/if}
	</div>

	<Modal open={how} title={moveName(step.move)} width="24rem" onclose={() => (how = false)}>
		<ol class="how">{#each move?.how ?? [] as it (it)}<li>{it}</li>{/each}</ol>
	</Modal>
	<Modal open={hurts} title="Para un momento" width="24rem" onclose={() => (hurts = false)}>
		<p class="calm">Si es dolor y no cansancio, deja este ejercicio. Si es fuerte, en el pecho, o te falta el aire o te mareas, no sigas: llama al 123 o ve a urgencias.</p>
		{#snippet ends()}<Button look="bordered" label="Terminar aquí" onclick={() => ((hurts = false), run.stop(), (ending = true))} /><Button look="primary" label="Pasar al siguiente" onclick={skip} />{/snippet}
	</Modal>
	<Modal open={leaving} title="¿Salir del entreno?" width="22rem" onclose={() => (leaving = false)}>
		<p class="calm">Puedes seguir luego donde lo dejaste.</p>
		{#snippet ends()}<Button tone="danger" label="Borrarlo" onclick={drop} /><Button look="primary" label="Dejarlo en pausa" onclick={() => ((leaving = false), run.stop(), goto('/'))} />{/snippet}
	</Modal>
{/if}

<style>
	.play {
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: calc(var(--under) + 0.5rem) 1rem max(1rem, env(safe-area-inset-bottom));
		background-color: var(--color-page);
		color: var(--color-ink);
		overflow-y: auto;
		user-select: none;
	}
	header {
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		max-width: 34rem;
		margin-inline: auto;

		& ol {
			display: flex;
			flex: 1;
			gap: 0.3125rem;
		}
		& li {
			flex: 1;
		}
		& li button {
			display: grid;
			width: 100%;
			height: 2.75rem;
			align-items: center;
			cursor: pointer;

			&::before,
			& i {
				content: '';
				grid-area: 1 / 1;
				height: 0.4375rem;
				border-radius: 999px;
				background-color: var(--ring-rest);
			}
			& i {
				background-color: var(--done);
				transform-origin: left;
				transition: scale 320ms var(--ease-fluid);
			}
		}
		& .here button::before {
			box-shadow: 0 0 0 2px var(--color-page), 0 0 0 3.5px var(--on-sun);
		}
	}
	.way,
	.side {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		cursor: pointer;

		&:hover:not(:disabled) {
			background-color: color-mix(in oklab, var(--on-sun) 14%, transparent);
		}
		&:disabled {
			opacity: 0.3;
			cursor: default;
		}
	}
	:is(.way, .side, li button, .feel button, .next, .small button, h1 button):focus-visible {
		outline: 3px solid var(--on-sun);
		outline-offset: 1px;
	}
	.stage {
		position: relative;
		display: grid;
		flex: 1 1 14rem;
		place-items: center;
		width: 100%;
		max-width: 34rem;
		margin-inline: auto;
		min-height: 9rem;
		container-type: size;
		touch-action: pan-y;
	}
	.figure {
		width: min(100cqmin, 22rem);
		height: min(100cqmin, 22rem);
		padding: min(2.25rem, 10cqmin);
		border-radius: 50%;
		background-color: var(--sun-disc);
	}
	.play.called .stage {
		margin-top: 5.25rem;
	}
	/* El entrenador, a un toque: se habla con él sin dejar de entrenar. */
	.ring-up {
		position: absolute;
		top: 0.5rem;
		right: 0;
		display: grid;
		place-items: center;
		width: 3.25rem;
		height: 3.25rem;
		border-radius: 50%;
		cursor: pointer;

		& span {
			position: absolute;
			right: -0.125rem;
			bottom: -0.125rem;
			display: grid;
			place-items: center;
			width: 1.5rem;
			height: 1.5rem;
			border-radius: 50%;
			background-color: var(--on-sun);
			color: var(--sun);
		}
		&:focus-visible {
			outline: 3px solid var(--on-sun);
			outline-offset: 1px;
		}
	}
	.side {
		position: absolute;
		top: calc(50% - 1.375rem);
		right: -0.25rem;

		&.prev {
			right: auto;
			left: -0.25rem;
		}
	}
	.time {
		display: grid;
		justify-items: center;
		gap: 0.5rem;

		& strong {
			font-size: 4.25rem;
		}
		& span {
			font-size: 1.125rem;
			font-weight: 600;
		}
	}
	.what {
		flex: none;
		padding-block: 0.75rem 1rem;
		text-align: center;

		& p {
			min-height: 1.5rem;
			margin-top: 0.25rem;
			color: var(--on-sun-quiet);
		}
	}
	h1 {
		font-size: 1.875rem;
		line-height: 2.125rem;
		text-wrap: balance;

		& button {
			display: inline-grid;
			place-items: center;
			width: 2.25rem;
			height: 2.25rem;
			margin: -0.25rem -1rem -0.25rem 0.125rem;
			border-radius: 50%;
			vertical-align: middle;
			cursor: pointer;
			opacity: 0.85;
		}
	}
	.sets {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 0.75rem;

		& li {
			display: grid;
			place-items: center;
			width: 2.375rem;
			height: 2.375rem;
			border: 2px solid var(--ring-rest);
			border-radius: 50%;
			font-weight: 700;
		}
		& .now {
			border-color: var(--on-sun);
		}
		& .done {
			border-color: var(--done);
			background-color: var(--done);
			color: var(--on-done);
		}
	}
	.does {
		display: grid;
		flex: none;
		gap: 0.75rem;
		width: 100%;
		max-width: 26rem;
		margin-inline: auto;
	}
	.much.two,
	.time-ways {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.625rem;
	}
	.much.two {
		--narrow: 1;

		& :global(.stepper.large) {
			grid-template-columns: 2.75rem minmax(0, 1fr) 2.75rem;
		}
		& :global(.stepper.large button) {
			width: 2.75rem;
		}
	}
	.does :global(.stepper) {
		background-color: var(--color-card);
		box-shadow: inset 0 0 0 1px var(--color-line);
	}
	.soft {
		background-color: var(--color-card);
		box-shadow: inset 0 0 0 1px var(--color-line);
		color: var(--color-ink);
	}
	.small {
		display: flex;
		justify-content: center;
		gap: 1.5rem;

		& button {
			min-height: 2.75rem;
			font-size: 0.9375rem;
			font-weight: 550;
			text-decoration: underline;
			text-decoration-color: var(--sun-line);
			text-underline-offset: 0.25em;
			cursor: pointer;
		}
	}
	.end {
		display: grid;
		flex: 1;
		align-content: center;
		justify-items: center;
		width: 100%;
		max-width: 26rem;
		margin-inline: auto;
		padding-block: 1rem;
		text-align: center;

		& h1 {
			margin-top: 1.25rem;
		}
		& > p {
			margin-top: 0.25rem;
			color: var(--on-sun-quiet);
		}
		& h2 {
			margin-top: 1.75rem;
			font-size: 1.125rem;
			font-weight: 650;
		}
	}
	.feel {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
		width: 100%;
		margin-top: 0.75rem;

		& button {
			min-height: 3.5rem;
			border-radius: 1.25rem;
			background-color: var(--color-card);
			box-shadow: inset 0 0 0 1px var(--color-line);
			font-size: 1.0625rem;
			font-weight: 650;
			cursor: pointer;

			&[aria-checked='true'] {
				background-color: var(--picked);
				box-shadow: none;
				color: var(--on-picked);
			}
		}
	}
	.next {
		display: flex;
		gap: 0.75rem;
		width: 100%;
		margin-top: 0.75rem;
		padding: 0.875rem 1rem;
		border-radius: 1.25rem;
		background-color: var(--sun-deep);
		text-align: left;
		cursor: pointer;

		& > span:last-child {
			display: grid;
		}
		& .figures {
			color: var(--on-sun-quiet);
			font-size: 0.9375rem;
		}
		& .check {
			display: grid;
			flex: none;
			place-items: center;
			width: 1.625rem;
			height: 1.625rem;
			border: 2px solid var(--on-sun);
			border-radius: 0.5rem;
		}
	}
	.how {
		display: grid;
		gap: 0.625rem;
		padding-left: 1.375rem;
		list-style: decimal;
		font-size: 1.0625rem;
		line-height: 1.5rem;
	}
	.calm {
		line-height: 1.5rem;
	}
</style>
