<script lang="ts">
	import type { Snippet } from 'svelte';

	// El día como un amanecer: el sol sale por la izquierda y sube por su arco según lo que se lleva, hasta ponerse al completarlo.
	let { part, label, children }: { part: number; label: string; children?: Snippet } = $props();
	const far = $derived(Math.min(1, Math.max(0, part)));
</script>

<div class="dawn" role="img" aria-label={label}>
	<svg viewBox="0 0 220 122" aria-hidden="true" style:--far={far}>
		<path class="way" d="M16 106A94 94 0 0 1 204 106" />
		<path class="gone" pathLength="1" d="M16 106A94 94 0 0 1 204 106" />
		<g class="sun"><g class="face"><circle cx="16" cy="106" r="13.5" /><path d="M12.5 103.500v4.500M19.500 103.500v4.500" /></g></g>
	</svg>
</div>
<div class="within">{@render children?.()}</div>

<style>
	.dawn {
		grid-area: 1 / 1;
		width: 100%;
		max-width: 21rem;
		justify-self: center;
	}
	svg {
		display: block;
		width: 100%;
		overflow: visible;
		fill: none;
		stroke-linecap: round;
	}
	.way {
		stroke: var(--energy-rest);
		stroke-width: 15;
	}
	.gone {
		stroke: var(--energy);
		stroke-width: 15;
		stroke-dasharray: 1 2;
		stroke-dashoffset: calc(1 - var(--far));
		transition: stroke-dashoffset 900ms var(--ease-fluid);
	}
	.sun {
		transform: rotate(calc(var(--far) * 180deg));
		transform-origin: 110px 106px;
		transition: transform 900ms var(--ease-fluid);
	}
	/* Vaya por donde vaya, el sol mira de frente. */
	.face {
		transform: rotate(calc(var(--far) * -180deg));
		transform-origin: 16px 106px;
		transition: transform 900ms var(--ease-fluid);
	}
	circle {
		fill: var(--energy);
		stroke: var(--color-card);
		stroke-width: 4.5;
	}
	.face path {
		stroke: var(--on-accent);
		stroke-width: 2.6;
	}
	.within {
		position: relative;
		grid-area: 1 / 1;
		display: grid;
		align-self: end;
		justify-items: center;
		text-align: center;
	}
</style>
