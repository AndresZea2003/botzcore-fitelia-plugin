<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { moveOf, shapeOf, type Pose } from '../fit/moves';

	// El muñeco que hace el ejercicio: va de una postura a la otra y vuelve. Lo anima el propio SVG, sin gastar nada en la página. A quien
	// pide menos movimiento se le enseñan las dos posturas, una sobre otra.
	let { move, still = false }: { move: string; still?: boolean } = $props();
	const shape = $derived.by(() => {
		const one = moveOf(move);
		return one && shapeOf(one.shape);
	});
	const calm = new MediaQuery('(prefers-reduced-motion: reduce)');
	const quiet = $derived(still || calm.current);
	const [hand, leg] = [
		(of: Pose, way: 'A' | 'B') => `M${of.neck}L${of[`elbow${way}`]}L${of[`hand${way}`]}`,
		(of: Pose, way: 'A' | 'B') => `M${of.hip}L${of[`knee${way}`]}L${of[`foot${way}`]}`
	];
	const back = (of: Pose) => `M${of.neck}Q${of.spine ?? [(of.neck[0] + of.hip[0]) / 2, (of.neck[1] + of.hip[1]) / 2]} ${of.hip}`;
	const limbs = [
		{ far: true, d: (of: Pose) => leg(of, 'B') },
		{ far: true, d: (of: Pose) => hand(of, 'B') },
		{ d: back, trunk: true },
		{ d: (of: Pose) => leg(of, 'A') }
	];
	const has = (prop: string) => shape?.props?.some((one) => one === prop);
	const time = $derived({ dur: `${shape?.pace ?? 2.6}s`, repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;0.45;0.55;1', keySplines: '.45 0 .35 1;0 0 1 1;.45 0 .35 1' });
	const there = (from: string | number, to: string | number) => `${from};${to};${to};${from}`;
</script>

{#snippet path(d: (of: Pose) => string, from: Pose, to: Pose, kind = '')}
	<path class={kind} d={d(from)}>{#if !quiet}<animate attributeName="d" values={there(d(from), d(to))} {...time} />{/if}</path>
{/snippet}
{#snippet ball(of: 'head' | 'handA', r: number, from: Pose, to: Pose, kind: string)}
	<circle class={kind} cx={from[of][0]} cy={from[of][1]} {r}>
		{#if !quiet}<animate attributeName="cx" values={there(from[of][0], to[of][0])} {...time} /><animate attributeName="cy" values={there(from[of][1], to[of][1])} {...time} />{/if}
	</circle>
{/snippet}

{#if shape}
	{@const { from, to } = shape}
	<svg viewBox="-2 -8 104 106" aria-hidden="true">
		<path class="floor" d="M2 95.5H98" />
		<g class="prop">
			{#if has('banco')}<path d="M22 74H60M28 74V94M54 74V94" transform={shape.from.hip[1] > 70 ? 'translate(4 6)' : ''} />{/if}
			{#if has('silla')}<path d={from.handA[1] > 55 && from.hip[1] < 70 && from.footA[0] > 60 ? 'M10 65H38M14 65V94M34 65V94' : 'M20 80H44M23 80V94M41 80V94M22 80L18 52'} />{/if}
			{#if has('escalon')}<path d="M50 81H78V94H50Z" />{/if}
			{#if has('pared')}<path d="M26 8V94" />{/if}
			{#if has('arriba')}<path d="M34 8H74" />{/if}
			{#if has('mesa')}<path d="M8 67H32M12 67V94M28 67V94" />{/if}
		</g>
		{#if quiet && !still}<g class="ghost">{#each limbs as one, at (at)}<path d={one.d(to)} />{/each}<path d={hand(to, 'A')} /><circle cx={to.head[0]} cy={to.head[1]} r="7" /></g>{/if}
		{#each limbs as one, at (at)}{@render path(one.d, from, to, one.far ? 'limb far' : one.trunk ? 'limb trunk' : 'limb')}{/each}
		{@render ball('head', 7.5, from, to, 'head')}
		{#if has('barra')}{@render ball('handA', 9, from, to, 'plate')}{/if}
		{@render path((of) => hand(of, 'A'), from, to, 'limb')}
		{#if has('mancuerna')}{@render ball('handA', 5.5, from, to, 'weight')}{/if}
	</svg>
{:else}
	<!-- Un ejercicio escrito a mano: no hay cómo dibujarlo. -->
	<svg viewBox="0 0 104 106" aria-hidden="true"><path class="floor" d="M2 95.5H98" /><path class="plain" d="M30 60H74M30 46V74M74 46V74M22 52V68M82 52V68" /></svg>
{/if}

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.floor {
		stroke: currentColor;
		stroke-width: 1.5;
		opacity: 0.35;
	}
	.prop {
		stroke: currentColor;
		stroke-width: 3;
		opacity: 0.4;
	}
	.limb {
		stroke: currentColor;
		stroke-width: 7;
	}
	.trunk {
		stroke-width: 10;
	}
	.far {
		stroke: color-mix(in oklab, currentColor 55%, var(--behind, var(--color-card)));
	}
	.head {
		fill: currentColor;
	}
	:is(.plate, .weight) {
		fill: var(--figure-load, var(--accent));
	}
	.ghost {
		stroke: currentColor;
		stroke-width: 6;
		opacity: 0.18;
	}
	.plain {
		stroke: currentColor;
		stroke-width: 6;
		opacity: 0.55;
	}
</style>
