<script lang="ts">
	import { Avatar, Button, defaultLook, lookOf, Modal, seedOf, Select, shapes, TextField, tints, type Look } from '@botzcore/ui';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Dices from '@lucide/svelte/icons/dices';
	import { untrack } from 'svelte';
	import { crafts, type Trade } from '../fit/crafts';
	import { fit } from '../fit/fit.svelte';
	import { heart } from '../shell/heart.svelte';
	import { goto } from '../shell/route.svelte';
	import { inView } from './inview';
	import { shell } from './shell.svelte';

	// Un bot para el equipo, en dos pasos: en qué ayuda, y quién lo hace, uno nuevo o uno que ya se tenga en botzcore.
	const pick = <T,>(among: readonly T[], but?: T): T => {
		const left = among.filter((one) => one !== but);
		return left[Math.floor(Math.random() * left.length)];
	};
	const faceOf = ({ face: [shape, tint] }: Trade): Look => ({ ...defaultLook, shape, tint });
	let trade = $state.raw<Trade>();
	let had = $state('');
	let look = $state.raw<Look>(defaultLook);
	let name = $state('');
	let busy = $state(false);
	let trouble = $state('');
	const chosen = $derived(fit.others.find((one) => one.id === had));
	// Mientras se crea ya sale en la lista, y ese es él.
	const taken = $derived(!busy && !had && heart.bots.some((one) => one.name.toLowerCase() === name.trim().toLowerCase()));
	const ready = $derived(!busy && heart.link === 'open' && (!!chosen || (!!name.trim() && !taken)));
	const another = () => (look = { ...defaultLook, shape: pick(shapes.filter((one) => one !== 'folder'), look.shape), tint: pick(tints.filter((one) => one !== 'mono'), look.tint) });
	function choose(one: Trade) {
		[trade, look] = [one, faceOf(one)];
		name = one.names.find((it) => !heart.bots.some((bot) => bot.name === it)) ?? '';
	}
	$effect(() => {
		if (!shell.hiring) return;
		untrack(() => {
			[trade, had, busy, trouble] = [undefined, '', false, ''];
			const asked = crafts.find((one) => one.value === shell.hiring?.craft);
			if (asked) choose(asked);
		});
	});
	async function make(event: SubmitEvent) {
		event.preventDefault();
		if (!ready || !trade) return;
		[busy, trouble] = [true, ''];
		try {
			const id = chosen?.id ?? (await fit.hire(name.trim().replace(/\s+/g, ' '), trade.value, look));
			if (chosen) fit.join(chosen.id, chosen.name, trade.value);
			shell.hiring = undefined;
			void goto(`/equipo?con=${id}`);
		} catch (error) {
			[busy, trouble] = [false, (error as Error).message];
		}
	}
</script>

<Modal open={!!shell.hiring} title={trade ? trade.label : '¿En qué quieres ayuda?'} width="26rem" step={trade?.value ?? 'oficio'} onclose={() => (shell.hiring = undefined)}>
	{#if !trade}
		<ul class="rows">
			{#each crafts as one (one.value)}
				<li><button type="button" class="row" onclick={() => choose(one)}><Avatar avatar={faceOf(one)} size={52} seed={7} still quiet /><span class="fill"><strong>{one.label}</strong><span class="quiet">{one.said}</span></span></button></li>
			{/each}
		</ul>
	{:else}
		<form id="nuevo-bot" class="form" onsubmit={make} novalidate>
			<div class="stage">
				<Avatar avatar={chosen ? lookOf(chosen) : look} size={112} seed={chosen ? seedOf(chosen.id) : 11} watch playful soft quiet />
				{#if !chosen}<button type="button" class="tool" aria-label="Otro aspecto" title="Otro aspecto" onclick={another}><Dices size={18} strokeWidth={1.75} /></button>{/if}
			</div>
			{#if fit.others.length}<TextField label="Quién" group><Select bind:value={had} options={[{ value: '', label: 'Uno nuevo' }, ...fit.others.map((one) => ({ value: one.id, label: one.name }))]} label="Quién" /></TextField>{/if}
			{#if !chosen}<TextField label="Nombre" problem={taken ? 'Ya hay un bot con ese nombre.' : undefined}><input class="settings-input" bind:value={name} maxlength="40" autocomplete="off" spellcheck="false" aria-invalid={taken} /></TextField>{/if}
			{#if trouble || heart.link !== 'open'}<p class="late" role="status" {@attach (one) => void (trouble && inView(one))}>{trouble || (heart.link === 'reaching' ? 'Buscando tus bots en botzcore…' : 'botzcore no contesta ahora.')}</p>{/if}
		</form>
	{/if}
	{#snippet ends()}
		{#if trade}
			<Button look="bordered" icon={ChevronLeft} label="Atrás" onclick={() => (trade = undefined)} />
			<Button type="submit" form="nuevo-bot" look="primary" {busy} label={chosen ? `Sumar a ${chosen.name}` : `Crear a ${name.trim() || '…'}`} disabled={!ready} />
		{/if}
	{/snippet}
</Modal>

<style>
	.row {
		min-height: 4.5rem;
	}
	.stage {
		position: relative;
		display: grid;
		place-items: center;
		height: 9rem;

		& .tool {
			position: absolute;
			right: 0;
			bottom: 0;
		}
	}
</style>
