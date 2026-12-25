<script lang="ts">
	import { Button, Modal, TextField } from '@botzcore/ui';
	import { unsafe } from '../fit/care';
	import { shift } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { heavyGoal } from '../fit/pact';
	import { shell } from './shell.svelte';

	let text = $state('');
	let until = $state('');
	$effect(() => {
		if (shell.goal) [text, until] = ['', ''];
	});
	const ideas = ['Hacer 10 flexiones seguidas', 'Caminar 5 km', 'Entrenar 12 veces este mes'];
	/** Las mismas reglas que se le ponen a un bot: nada de metas de peso que no convienen. */
	const wrong = $derived(unsafe(text) ? 'Eso no es bueno para ti. Prueba con otra.' : heavyGoal(text, fit.data) ? 'Una meta de peso así es mejor verla con un profesional de la salud.' : undefined);
	const ready = $derived(!!text.trim() && !wrong);
	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!ready) return;
		fit.addGoal({ text: text.trim(), ...(until && { until }) });
		shell.goal = false;
	}
</script>

<Modal open={shell.goal} title="Nueva meta" width="24rem" onclose={() => (shell.goal = false)}>
	<form id="meta" class="form" onsubmit={save}>
		<TextField label="Qué quieres lograr" problem={wrong}><input class="settings-input" bind:value={text} maxlength="120" autocomplete="off" /></TextField>
		{#if !text}<div class="actions">{#each ideas as one (one)}<button type="button" class="chip" onclick={() => (text = one)}>{one}</button>{/each}</div>{/if}
		<TextField label="Para cuándo (si quieres)"><input class="settings-input" type="date" bind:value={until} min={shift(fit.today, 1)} /></TextField>
	</form>
	{#snippet ends()}<Button type="submit" form="meta" look="primary" label="Guardar" disabled={!ready} />{/snippet}
</Modal>
