<script lang="ts">
	import type { Snippet } from 'svelte';

	// Un sol. Con `many`, sus rayos se reparten entre las cosas del día y cada una enciende los suyos al hacerla; con `part`, se encienden uno
	// tras otro según avanza.
	let { many = 1, done = 0, part, size = 136, children, label }: { many?: number; done?: number; part?: number; size?: number; children?: Snippet; label: string } = $props();
	const each = $derived(Math.max(1, Math.round(28 / Math.max(1, many))));
	const rays = $derived.by(() => {
		if (part !== undefined) return Array.from({ length: 40 }, (_, at) => ({ turn: at * 9, lit: at < Math.round(part * 40) }));
		const things = Math.max(1, many);
		// Entre lo de una cosa y lo de la siguiente queda medio rayo más de aire.
		const step = 360 / (things * (each + 0.5));
		return Array.from({ length: things * each }, (_, at) => ({ turn: at * step + Math.floor(at / each) * step * 0.5 + step * 0.75, lit: Math.floor(at / each) < done }));
	});
</script>

<div class="rays" style:width="min({size}px, 100cqmin)" style:height="min({size}px, 100cqmin)" role="img" aria-label={label}>
	<svg viewBox="0 0 100 100" aria-hidden="true">
		<circle cx="50" cy="50" r="36.5" />
		{#each rays as { turn, lit }, at (at)}<g transform="rotate({turn} 50 50)"><path class={{ lit }} d="M50 9.5V2" /></g>{/each}
	</svg>
	<div>{@render children?.()}</div>
</div>

<style>
	.rays {
		position: relative;
		display: grid;
		place-items: center;
	}
	svg {
		position: absolute;
		inset: 0;
	}
	circle {
		fill: var(--sun-disc);
	}
	path {
		stroke: var(--ring-rest);
		stroke-width: 3.2;
		stroke-linecap: round;
		transform: scaleY(0.35);
		transform-origin: 50px 9.5px;
		transition:
			stroke 320ms var(--ease-fluid),
			transform 420ms var(--ease-spring);
	}
	.lit {
		stroke: var(--ring);
		transform: none;
	}
	div > div {
		position: relative;
		display: grid;
		place-items: center;
	}
</style>
