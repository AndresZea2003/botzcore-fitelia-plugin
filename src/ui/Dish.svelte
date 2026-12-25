<script lang="ts">
	import type { Item, MealKind } from '../fit/types';
	import { foodArt, kindArt, mealArt } from './pictures';

	// Una comida, vista: su alimento principal y, asomado, el que le sigue. Sin anotar, el dibujo de esa comida, apagado.
	let { items, food, kind, empty = false, size = 56 }: { items?: Item[]; food?: string; kind?: MealKind; empty?: boolean; size?: number } = $props();
	const all = $derived(food ? [foodArt(food)] : (items?.length ? mealArt(items) : [foodArt('')]).slice(0, 2));
</script>

<span class={['dish', { empty, two: !empty && all.length > 1 }]} style:--size="{size}px" aria-hidden="true">
	{#if empty && kind}<img src={kindArt[kind]} alt="" />{:else}{#each all as one (one)}<img src={one} alt="" />{/each}{/if}
</span>

<style>
	.dish {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: var(--size);
		height: var(--size);
		border-radius: calc(var(--size) * 0.3);
		background-color: var(--tile);
	}
	img {
		width: 66%;
		height: 66%;
		object-fit: contain;
		user-select: none;
		-webkit-user-drag: none;
	}
	.two img {
		position: absolute;
		top: 11%;
		left: 9%;
		width: 60%;
		height: 60%;

		&:last-child {
			top: auto;
			right: 6%;
			bottom: 7%;
			left: auto;
			width: 44%;
			height: 44%;
		}
	}
	.empty img {
		filter: grayscale(1);
		opacity: 0.4;
	}
</style>
