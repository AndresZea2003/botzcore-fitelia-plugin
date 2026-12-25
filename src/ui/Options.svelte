<script lang="ts" module>
	import type { Component } from 'svelte';
	export type Option = { value: string; label: string; icon: Component<{ size?: number; strokeWidth?: number }>; danger?: boolean };
</script>

<script lang="ts">
	import { Menu, Portal } from '@ark-ui/svelte';
	import type { Snippet } from 'svelte';

	// Un menú de opciones por grupos: el de un botón (`trigger`), o el del clic derecho o la pulsación larga sobre algo (`area`).
	type Props = {
		label: string;
		groups: Option[][];
		onact: (value: string) => void;
		class?: string;
		trigger?: Snippet;
		area?: Snippet<[props: Record<string, unknown>]>;
	};
	let { label, groups, onact, class: kind = 'tool', trigger, area }: Props = $props();
</script>

<Menu.Root lazyMount unmountOnExit positioning={{ placement: 'bottom-end', gutter: 4 }} onSelect={({ value }) => onact(value)}>
	{#if area}
		<Menu.ContextTrigger>
			{#snippet asChild(props)}{@render area(props() as Record<string, unknown>)}{/snippet}
		</Menu.ContextTrigger>
	{:else}
		<Menu.Trigger class={kind} aria-label={label} title={label}>{@render trigger?.()}</Menu.Trigger>
	{/if}
	<Portal>
		<Menu.Positioner>
			<Menu.Content class="floating menu-list" aria-label={label}>
				{#each groups.filter((one) => one.length) as group, index (index)}
					{#if index}<hr class="menu-rule" />{/if}
					{#each group as one (one.value)}
						<Menu.Item class={one.danger ? 'menu-item danger' : 'menu-item'} value={one.value}>
							<span class="menu-sign"><one.icon size={14} strokeWidth={1.75} /></span>
							<Menu.ItemText class="menu-text">{one.label}</Menu.ItemText>
						</Menu.Item>
					{/each}
				{/each}
			</Menu.Content>
		</Menu.Positioner>
	</Portal>
</Menu.Root>
