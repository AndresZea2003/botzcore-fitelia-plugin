<script lang="ts">
	import { Menu, Portal } from '@ark-ui/svelte';
	import { Button, Modal, TextField } from '@botzcore/ui';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Notebook from '@lucide/svelte/icons/notebook';
	import Plus from '@lucide/svelte/icons/plus';
	import Users from '@lucide/svelte/icons/users';
	import { given } from '../shell/given.svelte';
	import { move } from '../shell/move.svelte';
	import { aside, isJoined, ownerOf, shared } from '../shell/people';
	import { places, type Joined } from '../shell/places.svelte';
	import { lens } from './lens';
	import { shell } from './shell.svelte';

	/** En la barra del lado; o en el teléfono, flotando arriba, o de título en su pantalla. */
	let { look = 'bar' }: { look?: 'bar' | 'chip' | 'title' } = $props();

	const here = $derived(places.here);
	const all = $derived([...(places.known?.own ?? []), ...(places.known?.joined ?? [])]);
	const own = $derived(places.known?.own.length ?? 0);

	let making = $state(false);
	let name = $state('');
	let tried = $state(false);
	let busy = $state(false);
	let trouble = $state('');
	let field = $state<HTMLInputElement>();
	const wrong = $derived(!name.trim() ? 'Ponle un nombre.' : all.some((one) => one.name.toLowerCase() === name.trim().toLowerCase()) ? 'Ya hay un diario con ese nombre.' : undefined);
	/** Uno al que se está invitado, pero solo a hablar con sus bots. */
	let barred = $state.raw<Joined>();

	async function pick(id: string) {
		if (id === 'nuevo') {
			[name, tried, trouble, making] = ['', false, '', true];
			return;
		}
		const one = places.of(id);
		if (isJoined(one) && !one.delegated) return void (barred = one);
		await move.enter(id).catch((error: Error) => shell.tell(error.message));
	}
	async function make(event: SubmitEvent) {
		event.preventDefault();
		tried = true;
		if (wrong || busy) return;
		// Se mira antes de crearlo: si no se puede pasar a él, no se deja uno a medias.
		if ((trouble = move.wait() ?? '')) return;
		busy = true;
		try {
			const made = await places.make(name.trim());
			making = false;
			// Al pasar se tapa la página, y con ella esto: si no se pudo, se dice fuera.
			await move.enter(made.id, true).catch((error: Error) => shell.tell(`«${made.name}» quedó creado. ${error.message}`));
		} catch (error) {
			trouble = (error as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

{#if here}
	<Menu.Root positioning={{ placement: 'bottom-start', gutter: 6 }} lazyMount unmountOnExit onSelect={({ value }) => void pick(value)}>
		<Menu.Trigger {@attach look === 'chip' ? lens : undefined} class={['place', { bar: 'in-bar', chip: 'glass in-chip', title: 'in-title' }[look]]} aria-label="Diario: {here.name}. Cambiar" title="Cambiar de diario">
			{#if shared(here)}<Users size={17} strokeWidth={2} />{:else}<Notebook size={17} strokeWidth={2} />{/if}
			<span class="place-name">{here.name}</span>
			<ChevronDown size={16} strokeWidth={2} />
		</Menu.Trigger>
		<Portal>
			<Menu.Positioner>
				<Menu.Content class="floating menu-list places-menu" aria-label="Diarios">
					<p class="menu-label">Diarios</p>
					{#each all as one, index (one.id)}
						{#if index === own}<p class="menu-label places-apart">De otras personas</p>{/if}
						<Menu.Item value={one.id} class="menu-item">
							<span class="menu-sign">{#if shared(one)}<Users size={15} strokeWidth={1.75} />{:else}<Notebook size={15} strokeWidth={1.75} />{/if}</span>
							<span class="menu-text places-lines"><Menu.ItemText class="places-name">{one.name}</Menu.ItemText><span class="menu-hint">{aside(one)}</span></span>
							<span class="menu-check" data-state={one.id === here.id ? 'checked' : 'unchecked'}><Check size={16} strokeWidth={2.25} /></span>
						</Menu.Item>
					{/each}
					<hr class="menu-rule" />
					<Menu.Item value="nuevo" class="menu-item"><span class="menu-sign"><Plus size={15} strokeWidth={1.75} /></span><Menu.ItemText class="menu-text">Nuevo diario</Menu.ItemText></Menu.Item>
				</Menu.Content>
			</Menu.Positioner>
		</Portal>
	</Menu.Root>
{/if}

<Modal open={making} title="Nuevo diario" said="Para llevar aparte lo de otra persona, o algo tuyo. Empieza vacío, con sus propios datos y bots." width="25rem" onclose={() => (making = false)} initialFocusEl={() => field ?? null}>
	<form id="nuevo-diario-{look}" class="form" onsubmit={make} novalidate>
		<TextField label="Nombre" problem={(tried && !busy && wrong) || trouble || undefined}><input class="settings-input" bind:this={field} bind:value={name} maxlength="60" autocomplete="off" aria-invalid={tried && !busy && !!wrong} /></TextField>
		<p class="quiet">Solo lo ves tú, hasta que invites a alguien. En botzcore sale como un entorno.</p>
	</form>
	{#snippet ends()}<Button label="Cancelar" onclick={() => (making = false)} /><Button type="submit" form="nuevo-diario-{look}" look="primary" label={busy ? 'Creando…' : 'Crear diario'} {busy} />{/snippet}
</Modal>

<Modal open={!!barred} title={barred ? `«${barred.name}»` : ''} width="24rem" onclose={() => (barred = undefined)}>
	{#if barred}<p>{ownerOf(barred)} te invitó a hablar con sus bots. Para abrir su diario en {given.name} tiene que darte acceso completo en botzcore, en Ajustes → Entornos.</p>{/if}
	{#snippet ends()}<Button look="primary" label="Entendido" onclick={() => (barred = undefined)} />{/snippet}
</Modal>
