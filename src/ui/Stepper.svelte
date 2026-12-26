<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { said } from '../fit/days';

	// Un número que se sube y se baja con el dedo, o se escribe. Mantenido, sigue.
	type Props = { value: number; label: string; unit?: string; step?: number; min?: number; max?: number; large?: boolean; show?: (n: number) => string };
	let { value = $bindable(), label, unit = '', step = 1, min = 0, max = 999, large = false, show = said }: Props = $props();
	const settle = (n: number) => (value = Math.min(max, Math.max(min, Math.round(n * 100) / 100)));
	/** Sube hasta el siguiente múltiplo del paso: de 22 con paso de 5, a 25. */
	const move = (way: 1 | -1) => settle(way > 0 ? (Math.floor(value / step + 1e-6) + 1) * step : (Math.ceil(value / step - 1e-6) - 1) * step);

	let timer: ReturnType<typeof setTimeout> | undefined;
	let ran = false;
	function hold(way: 1 | -1) {
		ran = false;
		let wait = 420;
		const again = () => {
			ran = true;
			move(way);
			wait = Math.max(60, wait * 0.8);
			timer = setTimeout(again, Math.min(wait, 160));
		};
		timer = setTimeout(again, wait);
	}
	const drop = () => clearTimeout(timer);
	$effect(() => drop);

	let writing = $state<string>();
	function written() {
		const n = Number((writing ?? '').replace(',', '.'));
		if (writing?.trim() && Number.isFinite(n)) settle(n);
		writing = undefined;
	}
</script>

{#snippet button(way: 1 | -1, words: string, Icon: typeof Plus)}
	<button type="button" aria-label="{words} {label}" disabled={way > 0 ? value >= max : value <= min} onpointerdown={() => hold(way)} onpointerup={drop} onpointerleave={drop} onpointercancel={drop} oncontextmenu={(event) => event.preventDefault()} onclick={() => (ran ? (ran = false) : move(way))}><Icon size={large ? 24 : 18} strokeWidth={2} /></button>
{/snippet}

<div class={['stepper', { large }]} role="group" aria-label={label}>
	{@render button(-1, 'Bajar', Minus)}
	<label>
		<input class="score" inputmode="decimal" aria-label={label} value={writing ?? show(value)} onfocus={(event) => ((writing = String(value).replace('.', ',')), event.currentTarget.select())} oninput={(event) => (writing = event.currentTarget.value)} onblur={written} onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()} />
		{#if unit}<span class="unit">{unit}</span>{/if}
	</label>
	{@render button(1, 'Subir', Plus)}
</div>

<style>
	.stepper {
		display: grid;
		grid-template-columns: 2.75rem minmax(0, 1fr) 2.75rem;
		align-items: center;
		border-radius: 999px;
		background-color: color-mix(in oklab, currentColor 8%, transparent);
	}
	button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		cursor: pointer;
		touch-action: manipulation;
		user-select: none;
		-webkit-touch-callout: none;
		transition:
			background-color 160ms var(--ease-fluid),
			scale 160ms var(--ease-fluid);

		@media (hover: hover) {
			&:hover:not(:disabled) {
				background-color: color-mix(in oklab, currentColor 10%, transparent);
			}
		}
		&:active:not(:disabled) {
			scale: 0.9;
			background-color: color-mix(in oklab, currentColor 16%, transparent);
		}
		&:disabled {
			opacity: 0.35;
			cursor: default;
		}
		&:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: -2px;
		}
	}
	label {
		display: grid;
		justify-items: center;
		cursor: text;
	}
	input {
		width: 100%;
		background: none;
		font-size: 1.125rem;
		text-align: center;
		outline: none;
	}
	label:focus-within {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.unit {
		font-size: 0.75rem;
		line-height: 1rem;
		opacity: 0.85;
	}
	.large {
		grid-template-columns: 3.5rem minmax(0, 1fr) 3.5rem;
		min-height: 4.5rem;
		border-radius: 1.5rem;

		& button {
			width: 3.5rem;
			height: 4.5rem;
			border-radius: 1.5rem;
		}
		& input {
			font-size: 2rem;
		}
		& .unit {
			margin-top: 0.125rem;
			font-size: 0.8125rem;
		}
	}
	/* En un teléfono estrecho, dos juntos: la cifra entera importa más que el tamaño del botón. */
	@media (width < 23rem) {
		.large {
			grid-template-columns: 2.5rem minmax(0, 1fr) 2.5rem;

			& button {
				width: 2.5rem;
			}
			& input {
				font-size: 1.375rem;
			}
		}
	}
</style>
