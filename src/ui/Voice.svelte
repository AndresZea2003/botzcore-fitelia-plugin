<script lang="ts" module>
	/** Lo que suena ahora: al empezar otro, se calla. */
	let sounding: (() => void) | undefined;
</script>

<script lang="ts">
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import { onDestroy } from 'svelte';
	import { clock } from '../fit/days';
	import Face from './Face.svelte';

	// Una nota de voz: se oye, y se adelanta tocando sus barras.
	let { audio, who }: { audio: { src: string; seconds: number; waves: number[] }; who: string } = $props();

	const rates = [1, 1.5, 2];
	let rate = $state(1);
	let playing = $state(false);
	let at = $state(0);
	let player = $state<HTMLAudioElement>();
	let frame = 0;

	function follow() {
		frame = requestAnimationFrame(() => {
			if (!playing) return;
			at = player?.currentTime ?? 0;
			follow();
		});
	}
	function stop(ended = false) {
		cancelAnimationFrame(frame);
		playing = false;
		player?.pause();
		if (ended) at = 0;
		if (sounding === halt) sounding = undefined;
	}
	const halt = () => stop();
	function play() {
		sounding?.();
		sounding = halt;
		playing = true;
		if (player) player.playbackRate = rate;
		void player?.play().catch(halt);
		follow();
	}
	function seek(to: number) {
		at = Math.min(audio.seconds - 0.05, Math.max(0, to));
		if (player) player.currentTime = at;
	}
	function faster() {
		rate = rates[(rates.indexOf(rate) + 1) % rates.length];
		if (player) player.playbackRate = rate;
	}
	onDestroy(halt);
</script>

<audio bind:this={player} src={audio.src} preload="metadata" onended={() => stop(true)}></audio>
<div class="voice">
	<button type="button" class="play" aria-label={playing ? 'Pausar la nota de voz' : 'Oír la nota de voz'} onclick={() => (playing ? stop() : play())}>
		{#if playing}<Pause size={20} fill="currentColor" strokeWidth={0} />{:else}<Play size={20} fill="currentColor" strokeWidth={0} />{/if}
	</button>
	<div class="track">
		<div class="bars" style:--share={at / audio.seconds} aria-hidden="true">
			{#each audio.waves as wave, index (index)}<i class:gone={(index + 0.5) / audio.waves.length <= at / audio.seconds} style:height="{Math.max(12, wave * 100)}%"></i>{/each}
		</div>
		<input type="range" min="0" max={audio.seconds} step="0.1" value={at} aria-label="Momento de la nota de voz" aria-valuetext={clock(at)} oninput={(event) => seek(event.currentTarget.valueAsNumber)} />
		<span class="figures long">{clock(playing || at ? at : audio.seconds)}</span>
	</div>
	{#if playing || at}<button type="button" class="rate figures" aria-label="Velocidad: {rate} veces" onclick={faster}>{rate.toLocaleString('es')}×</button>
	{:else}<Face bot={who} size={36} />{/if}
</div>

<style>
	.voice {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: min(17.5rem, 68cqi);
		max-width: 100%;
		padding: 0.25rem 0.125rem 0.125rem 0;
	}
	.play {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		cursor: pointer;

		&:hover {
			background-color: color-mix(in oklab, currentColor 9%, transparent);
		}
	}
	:is(.play, .rate):focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 1px;
	}
	.track {
		position: relative;
		flex: 1;
		min-width: 0;
		padding-bottom: 0.9375rem;
	}
	.bars {
		display: flex;
		align-items: center;
		gap: 1.5px;
		height: 1.625rem;

		& i {
			flex: 1;
			min-width: 1px;
			border-radius: 1px;
			background-color: currentColor;
			opacity: 0.32;
		}
		& i.gone {
			opacity: 1;
		}
	}
	/* Lo que se toca es el deslizador, que no se ve: se ven las barras. */
	input {
		position: absolute;
		inset: 0 0 auto;
		height: 1.625rem;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.bars:has(+ input:focus-visible) {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	.long {
		position: absolute;
		bottom: 0;
		left: 0;
		font-size: 0.6875rem;
		line-height: 0.875rem;
		opacity: 0.75;
	}
	.rate {
		flex: none;
		width: 2.25rem;
		height: 1.5rem;
		border-radius: 999px;
		background-color: color-mix(in oklab, currentColor 14%, transparent);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
	}
</style>
