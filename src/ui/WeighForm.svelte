<script lang="ts">
	import { Button, Modal } from '@botzcore/ui';
	import { untrack } from 'svelte';
	import { fit } from '../fit/fit.svelte';
	import { shell } from './shell.svelte';
	import Stepper from './Stepper.svelte';

	let kg = $state(65);
	$effect(() => {
		if (shell.weighing) untrack(() => (kg = fit.kg ?? 65));
	});
	const today = $derived(fit.data.weights.some((one) => one.id === fit.today));
</script>

<Modal open={shell.weighing} title="Tu peso hoy" width="22rem" onclose={() => (shell.weighing = false)}>
	<Stepper bind:value={kg} label="Peso" unit="kg" step={0.1} min={30} max={300} large />
	{#snippet ends()}
		{#if today}<Button look="bordered" label="Quitar el de hoy" onclick={() => (fit.dropWeight(fit.today), (shell.weighing = false))} />{/if}
		<Button look="primary" label="Guardar" onclick={() => (fit.weigh(kg), (shell.weighing = false))} />
	{/snippet}
</Modal>
