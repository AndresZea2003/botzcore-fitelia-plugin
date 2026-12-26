<script lang="ts">
	import { goto } from '../shell/route.svelte';
	import { Button, Checkbox, Modal, TextField } from '@botzcore/ui';
	import { untrack } from 'svelte';
	import { fit } from '../fit/fit.svelte';
	import { shell } from './shell.svelte';
	import Face from './Face.svelte';

	// Un grupo de bots: cómo se llama y quiénes están. Nuevo, o el que se cambia.
	const open = $derived(!!shell.group);
	const room = $derived(fit.group(shell.group?.id));
	const shut = () => (shell.group = undefined);
	let name = $state('');
	let bots = $state<string[]>([]);
	let field = $state<HTMLInputElement>();
	$effect(() => {
		if (!open) return;
		untrack(() => {
			name = room?.name ?? '';
			bots = [...(room?.bots ?? [])];
		});
	});
	const ready = $derived(!!name.trim() && bots.length > 1);

	function done(event: SubmitEvent) {
		event.preventDefault();
		if (!ready) return;
		const id = fit.gather(name.trim(), bots, room?.id);
		const made = !room;
		shut();
		if (made) void goto(`/equipo?con=${id}`);
	}
</script>

<Modal {open} title={room ? 'Editar grupo' : 'Nuevo grupo'} said={room ? undefined : 'Para que varios bots resuelvan algo juntos, contigo delante.'} width="24rem" onclose={shut} initialFocusEl={() => field ?? null}>
	<form id="grupo" onsubmit={done}>
		<TextField label="De qué va"><input class="settings-input" bind:this={field} bind:value={name} maxlength="48" autocomplete="off" placeholder="Por ejemplo, Mi semana" /></TextField>
		<fieldset>
			<legend>Quiénes están</legend>
			{#if fit.bots.length < 2}<p class="quiet">Hacen falta al menos dos bots en el equipo.</p>{/if}
			{#each fit.bots as bot (bot.id)}
				<Checkbox checked={bots.includes(bot.id)} onchange={(to) => (bots = to ? [...bots, bot.id] : bots.filter((one) => one !== bot.id))}><span class="one"><Face bot={bot.id} size={32} /><span class="who"><strong>{bot.name}</strong><span class="quiet cut">{bot.does}</span></span></span></Checkbox>
			{/each}
		</fieldset>
	</form>
	{#snippet ends()}
		<Button label="Cancelar" onclick={shut} />
		<Button type="submit" form="grupo" look="primary" label={room ? 'Guardar' : 'Crear grupo'} disabled={!ready} />
	{/snippet}
</Modal>

<style>
	form {
		display: grid;
		gap: 1.25rem;
	}
	legend {
		padding-bottom: 0.375rem;
		font-size: 0.875rem;
		font-weight: 500;
	}
	fieldset :global(.checkbox) {
		display: flex;
		gap: 0.75rem;
	}
	fieldset :global(.checkbox-label) {
		flex: 1;
		min-width: 0;
	}
	.one {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3rem;
	}
	.who {
		display: grid;
		flex: 1;
		min-width: 0;
	}
	strong {
		font-size: 0.875rem;
		font-weight: 500;
	}
</style>
