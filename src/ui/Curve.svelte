<script lang="ts">
	import { apart, dateShort, said } from '../fit/days';
	import type { Point } from '../fit/progress';

	// Una línea en el tiempo: cómo va un ejercicio, o el peso. Se pasa el dedo por ella y dice cada día.
	let { points, dots = points, unit, label, about }: { points: Point[]; /** Lo medido, si la línea es su media. */ dots?: Point[]; unit: string; label: string; /** Qué es la cifra, si no es lo medido ese día. */ about?: string } = $props();
	let width = $state(320);
	const high = 132;
	const pad = 9;
	const scale = $derived.by(() => {
		const values = [...points, ...dots].map((one) => one.value);
		const [low, top] = [Math.min(...values), Math.max(...values)];
		const room = Math.max(1, (top - low) * 0.2);
		const long = Math.max(1, apart(points[0].day, points.at(-1)!.day));
		return { x: (day: string) => pad + (apart(points[0].day, day) / long) * (width - 2 * pad), y: (value: number) => high - pad - ((value - low + room) / (top - low + 2 * room)) * (high - 2 * pad) };
	});
	let chosen = $state<number>();
	const at = $derived(Math.min(chosen ?? points.length - 1, points.length - 1));
	function point(event: PointerEvent) {
		const x = event.clientX - (event.currentTarget as Element).getBoundingClientRect().left;
		chosen = points.reduce((best, one, index) => (Math.abs(scale.x(one.day) - x) < Math.abs(scale.x(points[best].day) - x) ? index : best), 0);
	}
	function key(event: KeyboardEvent) {
		const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (!way) return;
		event.preventDefault();
		chosen = Math.min(points.length - 1, Math.max(0, at + way));
	}
</script>

<figure>
	<figcaption><strong class="score">{said(points[at].value)} {unit}</strong><span class="quiet">{about ? `${about}, ` : ''}{dateShort(points[at].day)}</span></figcaption>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div class="plot" bind:clientWidth={width} role="group" aria-label="{label}. {said(points[at].value)} {unit}, {dateShort(points[at].day)}" tabindex="0" onpointermove={point} onpointerdown={point} onpointerleave={() => (chosen = undefined)} onkeydown={key}>
		<svg {width} height={high} aria-hidden="true">
			{#each [0.25, 0.5, 0.75] as part (part)}<line class="grid" x1="0" x2={width} y1={high * part} y2={high * part} />{/each}
			<line class="base" x1="0" x2={width} y1={high - 0.5} y2={high - 0.5} />
			{#if dots !== points}{#each dots as one (one.day)}<circle class="seen" cx={scale.x(one.day)} cy={scale.y(one.value)} r="3" />{/each}{/if}
			<line class="cross" x1={scale.x(points[at].day)} x2={scale.x(points[at].day)} y1="0" y2={high} />
			<polyline points={points.map((one) => `${scale.x(one.day)},${scale.y(one.value)}`).join(' ')} />
			{#if dots === points && points.length <= 20}{#each points as one (one.day)}<circle class="mark" cx={scale.x(one.day)} cy={scale.y(one.value)} r="4" />{/each}{/if}
			<circle class="now" cx={scale.x(points[at].day)} cy={scale.y(points[at].value)} r="5.5" />
		</svg>
	</div>
	<div class="ends quiet" aria-hidden="true"><span>{dateShort(points[0].day)}</span><span>{dateShort(points.at(-1)!.day)}</span></div>
</figure>

<style>
	figcaption {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin-bottom: 0.75rem;

		& strong {
			font-size: 1.75rem;
		}
	}
	.plot {
		border-radius: var(--round-sm);
		touch-action: pan-y;

		&:focus-visible {
			outline: 2px solid var(--color-ink);
			outline-offset: 4px;
		}
	}
	svg {
		display: block;
		overflow: visible;
	}
	.grid {
		stroke: var(--color-line);
	}
	.base {
		stroke: var(--color-line-strong);
	}
	.cross {
		stroke: var(--color-line-strong);
	}
	polyline {
		fill: none;
		stroke: var(--data);
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.seen {
		fill: var(--data);
		opacity: 0.35;
	}
	:is(.mark, .now) {
		fill: var(--data);
		stroke: var(--color-card);
		stroke-width: 2;
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: 0.375rem;
	}
</style>
