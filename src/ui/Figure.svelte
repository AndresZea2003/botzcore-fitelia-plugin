<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { moveOf, shapeOf, type Pose } from '../fit/moves';

	// El muñeco que hace el ejercicio: va de una postura a la otra y vuelve. Repintarlo cuesta: donde solo acompaña hace unas
	// pocas repeticiones (`reps`) y descansa. A quien pide menos movimiento se le enseñan las dos posturas, una sobre otra.
	let { move, still = false, reps }: { move: string; still?: boolean; reps?: number } = $props();
	const shape = $derived.by(() => {
		const one = moveOf(move);
		return one && shapeOf(one.shape);
	});
	const calm = new MediaQuery('(prefers-reduced-motion: reduce)');
	const quiet = $derived(still || calm.current);
	type P = readonly [number, number];
	const part = (a: P, b: P, far: number): P => [Math.round((a[0] + (b[0] - a[0]) * far) * 100) / 100, Math.round((a[1] + (b[1] - a[1]) * far) * 100) / 100];
	type Way = 'A' | 'B';
	const hand = (of: Pose, way: Way) => `M${of.neck}L${of[`elbow${way}`]}L${of[`hand${way}`]}`;
	const sleeve = (of: Pose, way: Way) => `M${of.neck}L${part(of.neck, of[`elbow${way}`], 0.62)}`;
	const leg = (of: Pose, way: Way) => `M${of.hip}L${of[`knee${way}`]}L${of[`foot${way}`]}`;
	const shorts = (of: Pose, way: Way) => `M${of.hip}L${part(of.hip, of[`knee${way}`], 0.78)}`;
	/** El zapato sale de través del tobillo, hacia delante o hacia el suelo. */
	function shoe(of: Pose, way: Way) {
		const [foot, knee] = [of[`foot${way}`], of[`knee${way}`]];
		const [x, y] = [foot[0] - knee[0], foot[1] - knee[1]];
		const long = Math.hypot(x, y) || 1;
		const [tx, ty] = y * 0.3 - x > -y * 0.3 + x ? [y, -x] : [-y, x];
		return `M${foot}L${part(foot, [foot[0] + (tx / long) * 6.5, foot[1] + (ty / long) * 6.5], 1)}`;
	}
	const back = (of: Pose) => `M${of.neck}Q${of.spine ?? [(of.neck[0] + of.hip[0]) / 2, (of.neck[1] + of.hip[1]) / 2]} ${of.hip}`;
	/** De atrás adelante: lo que tapa va después. */
	const behind: [string, (of: Pose) => string][] = [
		['leg far', (of) => leg(of, 'B')],
		['shorts far', (of) => shorts(of, 'B')],
		['shoe far', (of) => shoe(of, 'B')],
		['arm far', (of) => hand(of, 'B')],
		['sleeve far', (of) => sleeve(of, 'B')],
		['neck', (of) => `M${of.neck}L${of.head}`]
	];
	const front: [string, (of: Pose) => string][] = [
		['leg', (of) => leg(of, 'A')],
		['shoe', (of) => shoe(of, 'A')],
		['shorts', (of) => shorts(of, 'A')],
		['trunk', back]
	];
	const has = (prop: string) => shape?.props?.some((one) => one === prop);
	const time = $derived({ dur: `${shape?.pace ?? 2.6}s`, repeatCount: reps ?? 'indefinite', calcMode: 'spline', keyTimes: '0;0.45;0.55;1', keySplines: '.45 0 .35 1;0 0 1 1;.45 0 .35 1' });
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
		{#if quiet && !still}<g class="ghost">{#each [...behind, ...front] as [kind, d] (kind)}{#if !kind.includes('far')}<path d={d(to)} />{/if}{/each}<path d={hand(to, 'A')} /><circle cx={to.head[0]} cy={to.head[1]} r="7" /></g>{/if}
		{#each behind as [kind, d] (kind)}{@render path(d, from, to, kind)}{/each}
		{#each front as [kind, d] (kind)}{@render path(d, from, to, kind)}{/each}
		<g transform="translate(-1.6 -1.6)">{@render ball('head', 7.8, from, to, 'hair')}</g>
		<g transform="translate(0.9 0.9)">{@render ball('head', 6.9, from, to, 'head')}</g>
		{#if has('barra')}{@render ball('handA', 9.5, from, to, 'plate')}{/if}
		{@render path((of) => hand(of, 'A'), from, to, 'arm')}
		{@render path((of) => sleeve(of, 'A'), from, to, 'sleeve')}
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
	.leg {
		stroke: var(--fig-skin);
		stroke-width: 7;
	}
	.arm {
		stroke: var(--fig-skin);
		stroke-width: 5.6;
	}
	.neck {
		stroke: var(--fig-skin);
		stroke-width: 5.5;
	}
	.shorts {
		stroke: var(--fig-shorts);
		stroke-width: 10;
	}
	.sleeve {
		stroke: color-mix(in oklab, var(--fig-shirt) 88%, #000);
		stroke-width: 8;
	}
	.trunk {
		stroke: var(--fig-shirt);
		stroke-width: 13.5;
	}
	.shoe {
		stroke: var(--fig-shoes);
		stroke-width: 6;
	}
	.leg.far,
	.arm.far {
		stroke: color-mix(in oklab, var(--fig-skin) 80%, #000);
	}
	.shorts.far {
		stroke: color-mix(in oklab, var(--fig-shorts) 78%, #000);
	}
	.sleeve.far {
		stroke: color-mix(in oklab, var(--fig-shirt) 74%, #000);
	}
	.head {
		fill: var(--fig-skin);
	}
	.hair {
		fill: var(--fig-hair);
	}
	:is(.plate, .weight) {
		fill: var(--fig-load);
	}
	.ghost {
		stroke: currentColor;
		stroke-width: 6;
		opacity: 0.14;
	}
	.plain {
		stroke: currentColor;
		stroke-width: 6;
		opacity: 0.55;
	}
</style>
