<script lang="ts">
	import { Tabs } from '@ark-ui/svelte';
	import { Avatar, AvatarEditor, Button, ConfirmButton, seedOf, Select, SettingsDialog, TextField, type Look } from '@botzcore/ui';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import IdCard from '@lucide/svelte/icons/id-card';
	import Phone from '@lucide/svelte/icons/phone';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Smile from '@lucide/svelte/icons/smile';
	import Trash from '@lucide/svelte/icons/trash-2';
	import UserMinus from '@lucide/svelte/icons/user-minus';
	import { craftOf, crafts } from '../fit/crafts';
	import { agenda } from '../fit/agenda.svelte';
	import { fit } from '../fit/fit.svelte';
	import { profiles } from '../fit/profiles.svelte';
	import type { Bot } from '../fit/types';
	import { home } from '../shell/given.svelte';
	import { heart } from '../shell/heart.svelte';
	import { goto, page } from '../shell/route.svelte';
	import { call } from './call.svelte';
	import Jobs from './Jobs.svelte';
	import Rules from './Rules.svelte';
	import { shell } from './shell.svelte';
	import Solo from './Solo.svelte';
	import VoicePick from './VoicePick.svelte';
	import { untrack } from 'svelte';

	// Lo que un bot es. Su nombre, su descripción, su aspecto y sus reglas son de botzcore, y al cambiarlos aquí cambian allí; en qué ayuda, su voz y lo que
	// hace a su hora son de esta app.
	const bot = $derived(fit.bot(shell.bot?.id));
	// Al cerrarse se sigue viendo el que estaba, y no un diálogo vacío, mientras se va.
	let was = $state.raw<Bot>();
	$effect.pre(() => {
		if (bot) was = bot;
	});
	const one = $derived(bot ?? was);
	const member = $derived(one && fit.member(one.id));

	const sections = { perfil: { name: 'Perfil', icon: IdCard }, aspecto: { name: 'Aspecto', icon: Smile }, reglas: { name: 'Reglas', icon: ScrollText }, tareas: { name: 'Tareas', icon: CalendarClock } };
	type Section = keyof typeof sections;

	let name = $state('');
	const known = $derived(bot?.name);
	$effect.pre(() => {
		if (known) name = known;
	});
	const failed = (error: Error) => shell.tell(error.message);
	const wrong = $derived(!name.trim() ? 'Ponle un nombre.' : heart.bots.some((it) => it.id !== bot?.id && it.name.toLowerCase() === name.trim().toLowerCase()) ? 'Ya hay un bot con ese nombre.' : undefined);
	function rename() {
		if (!bot || wrong) return;
		const next = name.trim().replace(/\s+/g, ' ');
		if (next !== bot.name) void heart.rename(bot.id, next).catch((error: Error) => (failed(error), (name = bot?.name ?? '')));
	}
	// Lo que se va cambiando a mano se guarda en botzcore cuando se deja de tocar, y no a cada letra.
	let waiting: { timer: ReturnType<typeof setTimeout>; now: () => void } | undefined;
	function soon(does: () => Promise<void>) {
		clearTimeout(waiting?.timer);
		const now = () => (clearTimeout(waiting?.timer), (waiting = undefined), void does().catch(failed));
		waiting = { timer: setTimeout(now, 700), now };
	}
	$effect(() => () => waiting?.now());
	let drawn = $state.raw<{ id: string; look: Look }>();
	const look = $derived(one && (drawn?.id === one.id ? drawn.look : one.look));
	function draw(id: string, to: Look) {
		waiting?.now();
		drawn = { id, look: to };
		soon(() => heart.look(id, JSON.stringify(to)));
	}
	// Su descripción: se trae al abrirlo, por si se cambió en botzcore.
	let about = $state<string>();
	$effect(() => {
		const id = shell.bot?.id;
		about = undefined;
		if (id && heart.link === 'open') untrack(() => void profiles.look(id, true).catch(() => undefined));
	});
	function tellAbout(id: string, text: string) {
		about = text;
		soon(() => profiles.keep(id, text));
	}
	const shut = () => (waiting?.now(), (shell.bot = undefined));
	function out(id: string) {
		shut();
		if (call.room === id) call.end();
		if (page.url.searchParams.get('con') === id) void goto('/equipo');
	}
	const erase = (id: string) => (out(id), void fit.erase(id).then(() => shell.tell('Bot borrado de botzcore'), failed));
</script>

<SettingsDialog open={!!bot} first={(shell.bot?.first ?? 'perfil') as Section} {sections} onclose={shut}>
	{#snippet title()}{#if one && look}<Avatar avatar={look} seed={seedOf(one.id)} size={22} still quiet /><span>{one.name}</span>{/if}{/snippet}
	{#snippet list(tab)}{@render tab('perfil')}{#if one?.here}{@render tab('aspecto')}{@render tab('reglas')}{@render tab('tareas')}{/if}{/snippet}
	{#snippet panes()}
		{#if one && member}
			{#key one.id}
				<Tabs.Content value="perfil" class="settings-pane">
					<div class="parts">
						{#if one.here}<TextField label="Nombre" problem={wrong}><input class="settings-input" bind:value={name} maxlength="40" autocomplete="off" spellcheck="false" aria-invalid={!!wrong} onchange={rename} /></TextField>
						{:else}<p class="quiet">{one.name} ya no está en botzcore, así que no puede contestar.</p>{/if}
						<TextField label="En qué ayuda" group><Select bind:value={() => member.craft, (to) => fit.retrain(one.id, to)} options={crafts.map(({ value, label }) => ({ value, label }))} label="En qué ayuda" /></TextField>
						{#if one.here && profiles.able(one.id)}<TextField label="A qué se dedica" hint="Lo leen tus demás bots para saber cuándo consultarle. No pongas aquí datos de tu salud."><textarea class="settings-input" rows="3" maxlength="600" placeholder={craftOf(member.craft).about} value={about ?? profiles.of(one.id)} oninput={(event) => tellAbout(one.id, event.currentTarget.value)}></textarea></TextField>{/if}
						<VoicePick bot={one} />
						{#if one.here}<div class="actions"><Button icon={Phone} label="Llamar" look="bordered" onclick={() => (shut(), void call.start(one.id))} /><Button icon={ExternalLink} label="Verlo en botzcore" look="bordered" onclick={home} /></div>{/if}
						<div class="actions leave">
							<ConfirmButton icon={UserMinus} label="Sacar del equipo" asked={agenda.jobs.some((it) => it.bot === one.id && !it.done && !it.away) ? 'Se quita lo que le programaste aquí. ¿Sacarlo?' : 'Seguirá en botzcore. ¿Sacarlo?'} onconfirm={() => (out(one.id), fit.fire(one.id))} />
							{#if one.here}<ConfirmButton icon={Trash} tone="danger" label="Borrarlo de botzcore" asked="Se borra en todo botzcore. ¿Seguro?" onconfirm={() => erase(one.id)} />{/if}
						</div>
					</div>
				</Tabs.Content>
				<Tabs.Content value="aspecto" class="settings-pane">{#if look}<Solo><AvatarEditor {look} seed={seedOf(one.id)} onchange={(to) => draw(one.id, to)} /></Solo>{/if}</Tabs.Content>
				<Tabs.Content value="reglas" class="settings-pane">
					<p class="settings-description ahead">Lo que {one.name} recuerda siempre, en todo botzcore.</p>
					<Rules rules={one.rules} onkeep={(rules) => soon(() => heart.rule(one.id, rules.join('\n')))} />
				</Tabs.Content>
				<Tabs.Content value="tareas" class="settings-pane"><Jobs bot={one.id} /></Tabs.Content>
			{/key}
		{/if}
	{/snippet}
</SettingsDialog>

<style>
	.parts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
	}
	.ahead {
		margin-bottom: 0.875rem;
	}
	.leave {
		padding-top: 1.25rem;
		border-top: 1px solid var(--color-line);
	}
</style>
