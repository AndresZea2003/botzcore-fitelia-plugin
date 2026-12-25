<script lang="ts">
	import { Button } from '@botzcore/ui';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	let { open, name }: { open: () => void; name: string } = $props();
</script>

<Button look="primary" icon={ArrowRight} label="Abrir {name}" onclick={open} />
