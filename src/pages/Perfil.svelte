<script lang="ts">
	import { AccountView, Button, ConfirmButton, Modal, Segments, Select, Switch, TextField } from '@botzcore/ui';
	import { theme } from '@botzcore/ui/look';
	import Check from '@lucide/svelte/icons/check';
	import Download from '@lucide/svelte/icons/download';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { onMount } from 'svelte';
	import { mine } from '../fit/account.svelte';
	import { weekLetters, weekNames } from '../fit/days';
	import { fit } from '../fit/fit.svelte';
	import { active } from '../fit/progress';
	import { aims, labelOf, levels, places } from '../fit/types';
	import { given, home, signIn } from '../shell/given.svelte';
	import { sharing } from '../shell/people';
	import { places as diaries } from '../shell/places.svelte';
	import { renew } from '../shell/renew.svelte';
	import license from '../art/LICENCIA.md?raw';
	import About from '../ui/About.svelte';
	import { aimArt } from '../ui/pictures';
	import Solo from '../ui/Solo.svelte';
	import { looks, wearing } from '../ui/looks.svelte';
	import PlaceMenu from '../ui/PlaceMenu.svelte';

	const me = $derived(fit.me!);
	let credits = $state(false);
	const lively = $derived(active(fit.near, fit.today));
	onMount(() => void mine.load());
	type Mode = 'system' | 'light' | 'dark';
	let mode = $state<Mode>(theme.chosen() ?? 'system');
	const modes = [{ value: 'system' as const, label: 'Automático' }, { value: 'light' as const, label: 'Claro' }, { value: 'dark' as const, label: 'Oscuro' }];
	$effect(() => {
		const follow = () => (mode = theme.chosen() ?? 'system');
		addEventListener(theme.told, follow);
		return () => removeEventListener(theme.told, follow);
	});
	function save() {
		const { proposals: _, team: __, groups: ___, jobs: ____, ...own } = $state.snapshot(fit.data);
		const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(own, null, '\t')], { type: 'application/json' })), download: `fitelia-${fit.today}.json` });
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	}
	const toggle = (day: number) => (me.days = me.days.includes(day) ? me.days.filter((one) => one !== day) : [...me.days, day].sort((a, b) => a - b));
</script>

<div class="scroll"><div class="page below">
	<header class="who">
		<span class="pic"><img src={aimArt[me.aim]} alt="" /></span>
		<h1 class="page-title">{me.name || 'Tu perfil'}</h1>
		<p class="quiet">{labelOf(aims, me.aim)}</p>
		<dl>
			<div><dd class="score">{fit.data.sessions.length}</dd><dt>{fit.data.sessions.length === 1 ? 'entreno' : 'entrenos'}</dt></div>
			<div><dd class="score">{lively}</dd><dt>{lively === 1 ? 'día activo' : 'días activos'} de 30</dt></div>
			<div><dd class="score">{fit.bots.length}</dd><dt>{fit.bots.length === 1 ? 'bot' : 'bots'} en tu equipo</dt></div>
		</dl>
	</header>
	<div class="pair">
		<div class="stack">
			{#if diaries.here}<section class="sheet box form">
				<h2 class="part-title">Diario</h2>
				<div class="actions"><PlaceMenu look="title" /></div>
				<p class="quiet">{sharing(diaries.here)}</p>
			</section>{/if}
			<section class="sheet box form">
				<TextField label="Nombre"><input class="settings-input" bind:value={me.name} maxlength="40" autocomplete="off" /></TextField>
				<TextField label="Lo que buscas" group><Select bind:value={me.aim} options={aims} label="Lo que buscas" /></TextField>
				<TextField label="Dónde entrenas" group><Select bind:value={me.place} options={places} label="Dónde entrenas" /></TextField>
				<TextField label="Tu nivel" group><Select bind:value={me.level} options={levels} label="Tu nivel" /></TextField>
				<TextField label="Días para entrenar" group><div class="week">{#each weekLetters as letter, day (day)}<button type="button" class="pick" aria-label={weekNames[day]} aria-pressed={me.days.includes(day)} onclick={() => toggle(day)}>{letter}</button>{/each}</div></TextField>
			</section>
			<section class="sheet box form">
				<div class="line"><Switch bind:checked={me.gentle}>Ir suave</Switch></div>
				<TextField label="Algo que tus bots deban saber"><textarea class="settings-input" rows="2" maxlength="300" bind:value={me.cares} placeholder="No como lácteos, me molesta una rodilla…"></textarea></TextField>
			</section>
		</div>
		<div class="stack">
			<section class="sheet box"><h2 class="part-title title">Calorías y peso</h2><About bind:me={() => me, (to) => (fit.data.me = to)} bind:shows={fit.data.shows} bind:kg={() => fit.kg, (to) => (to ? fit.weigh(to) : undefined)} /></section>
			<section class="sheet box form">
				<Solo><fieldset><legend class="part-title title">Aspecto</legend>
					<div class="looks">{#each looks as one (one.value)}{@const { page, sun, line, card, accent } = one.shown}
						<label><input type="radio" name="tematica" checked={wearing.worn === one.value} onchange={() => (wearing.worn = one.value)} /><span class="shown" aria-hidden="true" style:--p={page} style:--c={sun} style:--l={line} style:--k={card} style:--a={accent}><i class="sun"><svg viewBox="0 0 60 34"><path d="M6 30A24 24 0 0 1 54 30" /><circle cx="30" cy="6" r="4.5" /></svg></i><i></i><i class="button"></i></span><span class="name">{one.label}{#if wearing.worn === one.value}<Check size={15} strokeWidth={2.5} />{/if}</span></label>
					{/each}</div>
				</fieldset>
				<Segments bind:value={() => mode, (to) => ((mode = to), theme.wear(to === 'system' ? undefined : to))} options={modes} label="Claro u oscuro" /></Solo>
				<div class="line"><Switch bind:checked={wearing.drawn}>Dibujitos en los chats</Switch></div>
				<div class="line"><Switch bind:checked={wearing.clear}>Barra de cristal en el teléfono</Switch></div>
			</section>
			<section class="sheet box form"><h2 class="part-title">Tu cuenta de botzcore</h2>
				{#if mine.email}<AccountView email={mine.email} owner={mine.owner} since={mine.since} stats={[{ label: 'Entrenos hechos', value: fit.data.sessions.length }, { label: 'Bots en tu equipo', value: fit.bots.length }]} passkeys={mine.passkeys} sessions={mine.sessions} stale={mine.stale} problem={mine.problem} declined={mine.declined} onaddpasskey={mine.canAdd ? mine.addPasskey : undefined} onremovepasskey={mine.removePasskey} onclose={mine.close} oncloseothers={mine.closeOthers} onagain={async () => signIn()} /><p class="quiet">Lo que cambies aquí cambia en todo botzcore.</p>
				{:else}<p class="quiet">Entras con tu cuenta de botzcore, y allí se cambia.</p><div class="actions"><Button look="bordered" label="Abrir botzcore" onclick={home} /></div>{/if}
			</section>
			<section class="sheet box form">
				<h2 class="part-title">Versión</h2>
				<p class="quiet" role="status">{#if renew.trouble}{renew.trouble}{:else if renew.newer}Hay una versión nueva, la {renew.newer}. Usas la {renew.version}.{:else if renew.state === 'same'}Usas la {renew.version}, que es la última.{:else}Usas la {renew.version}. Actualizar no borra tus datos.{/if}</p>
				<div class="actions">
					{#if renew.newer}<Button look="primary" icon={RefreshCw} label={renew.state === 'renewing' ? 'Actualizando…' : `Actualizar a la ${renew.newer}`} busy={renew.state === 'renewing'} onclick={() => void renew.wear()} />
					{:else}<Button look="bordered" icon={RefreshCw} label={renew.state === 'looking' ? 'Buscando…' : 'Buscar actualización'} busy={renew.state === 'looking'} onclick={() => void renew.look()} />{/if}
				</div>
			</section>
			<section class="sheet box form">
				<p class="quiet">Tus datos se guardan en tu botzcore. {given.name} da ideas y cuentas aproximadas: no reemplaza a un médico ni a un nutricionista.</p>
				<div class="actions"><Button look="bordered" icon={Download} label="Descargar mis datos" onclick={save} /><ConfirmButton label="Borrar todo" asked="¿Borrarlo para siempre?" tone="danger" onconfirm={() => fit.wipe()} /></div>
				<button type="button" class="quiet credits" onclick={() => (credits = true)}>Dibujos: Fluent Emoji, de Microsoft</button>
			</section>
		</div>
	</div>
</div></div>
<Modal open={credits} title="Licencia de los dibujos" width="32rem" onclose={() => (credits = false)}><p class="license">{license.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)').replace(/([^\n])\n(?!\n)/g, '$1 ')}</p></Modal>

<style>
	.credits {
		justify-self: start;
		min-height: 2.75rem;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.license {
		font-size: 0.875rem;
		line-height: 1.375rem;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	.who {
		display: grid;
		justify-items: center;
		margin-bottom: 1.5rem;
		text-align: center;

		& .pic {
			display: grid;
			place-items: center;
			width: 5.5rem;
			height: 5.5rem;
			margin-bottom: 0.75rem;
			border-radius: 50%;
			background-color: var(--sun-deep);
		}
		& img {
			width: 3.5rem;
		}
		& .quiet {
			font-size: 1rem;
		}
		& dl {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0.75rem;
			width: 100%;
			max-width: 26rem;
			margin-top: 1.125rem;
		}
		& dd {
			font-size: 1.625rem;
		}
		& dt {
			margin-top: 0.25rem;
			color: var(--color-muted);
			font-size: 0.8125rem;
			line-height: 1.0625rem;
			text-wrap: balance;
		}
		& dl div {
			display: flex;
			flex-direction: column;
		}
	}
	.title {
		margin-bottom: 0.875rem;
	}
	.line {
		font-weight: 550;
	}
	textarea {
		height: auto;
		padding-block: 0.5rem;
		resize: vertical;
	}
	.looks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}
	label:has(> .shown) {
		cursor: pointer;

		& input {
			position: absolute;
			opacity: 0;
			pointer-events: none;
		}
	}
	/* La temática en pequeño: su sol, una tarjeta y su botón. */
	.shown {
		display: grid;
		align-content: center;
		gap: 0.375rem;
		height: 7.5rem;
		padding: 0.625rem;
		border-radius: var(--round-md);
		background-color: var(--p);
		box-shadow: 0 0 0 1px var(--color-line-strong);

		& i {
			display: block;
			height: 1rem;
			border-radius: 0.25rem;
			background-color: var(--k);
		}
		& .sun {
			display: grid;
			place-items: center;
			height: 3.25rem;
			background-color: var(--c);
		}
		& svg {
			height: 2.25rem;
			overflow: visible;
			fill: var(--l);
		}
		& path {
			fill: none;
			stroke: var(--l);
			stroke-width: 5;
			stroke-linecap: round;
		}
		& .button {
			border-radius: 999px;
			background-color: var(--a);
		}
	}
	input:checked + .shown {
		box-shadow: 0 0 0 2.5px var(--mark);
	}
	input:focus-visible + .shown {
		outline: 2px solid var(--color-ink);
		outline-offset: 4px;
	}
	.name {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		margin-top: 0.5rem;
		font-weight: 550;
	}
</style>
