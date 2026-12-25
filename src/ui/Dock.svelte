<script lang="ts">
	import UserRound from '@lucide/svelte/icons/user-round';
	import { fit } from '../fit/fit.svelte';
	import { given } from '../shell/given.svelte';
	import { at, page } from '../shell/route.svelte';
	import Face from './Face.svelte';
	import PlaceMenu from './PlaceMenu.svelte';
	import { ways } from './ways';

	// En la pantalla grande, las secciones a un lado, siempre a la vista.
	const many = $derived(fit.unread);
</script>

{#snippet way(href: string, name: string, Icon: (typeof ways)[number]['icon'], n = 0)}
	{@const current = page.url.pathname === href}
	<a href={at(href)} class={['way', { current }]} aria-current={current ? 'page' : undefined}>
		<Icon size={19} strokeWidth={1.75} /><span class="fill">{name}</span>{#if n}<span class="many figures">{n}</span>{/if}
	</a>
{/snippet}

<aside class="dock" aria-label={given.name}>
	<h2 class="score">{given.name}</h2>
	<PlaceMenu />
	<nav aria-label="Secciones">{#each ways as one (one.href)}{@render way(one.href, one.name, one.icon, one.href === '/equipo' ? many : 0)}{/each}
		{#if fit.bots.length}<ul aria-label="Tus bots">{#each fit.bots.slice(0, 6) as one (one.id)}<li><a class="way bot" href={at(`/equipo?con=${one.id}`)}><Face bot={one.id} size={28} /><span class="fill">{one.name}</span></a></li>{/each}</ul>{/if}
	</nav>
	{@render way('/perfil', fit.me?.name || 'Perfil', UserRound)}
</aside>

<style>
	.dock {
		position: fixed;
		top: calc(var(--under) + 0.75rem);
		bottom: max(0.75rem, env(safe-area-inset-bottom));
		left: calc(0.75rem + env(safe-area-inset-left));
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		width: 12.5rem;
		padding: 0.75rem 0.5rem 0.5rem;
		border-radius: var(--radius);
		background-color: var(--surface);
		box-shadow: inset 0 0 0 1px var(--color-line);
	}
	h2 {
		padding: 0.375rem 0.75rem 0.75rem;
		font-size: 1.625rem;
	}
	/* Con poca altura (un teléfono tumbado) se desliza, y el perfil sigue a la vista. */
	nav {
		display: grid;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		align-content: start;
		gap: 0.25rem;
	}
	ul {
		display: grid;
		gap: 0.125rem;
		margin-top: 0.75rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-line);
	}
	.way.bot {
		gap: 0.625rem;
		padding-left: 0.5rem;
	}
	.way {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 2.75rem;
		padding-inline: 0.75rem;
		border-radius: var(--round-md);
		color: var(--color-muted);
		font-size: 0.9375rem;
		font-weight: 550;
		outline-offset: -2px;
		transition:
			background-color 180ms var(--ease-fluid),
			color 180ms var(--ease-fluid);

		&:not(.current):hover {
			background-color: color-mix(in oklab, var(--color-ink) 8%, transparent);
			color: var(--color-ink);
		}
		&.current {
			background-color: var(--color-line);
			color: var(--color-ink);
			font-weight: 650;
		}
		&:focus-visible {
			outline: 2px solid var(--color-ink);
		}
	}
	.fill {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.many {
		display: grid;
		place-items: center;
		min-width: 1.25rem;
		height: 1.25rem;
		padding-inline: 0.3125rem;
		border-radius: 999px;
		background-color: var(--accent);
		color: var(--on-accent);
		font-size: 0.6875rem;
		font-weight: 700;
	}
</style>
