import Team from '@lucide/svelte/icons/bot-message-square';
import Today from '@lucide/svelte/icons/circle-check';
import Dumbbell from '@lucide/svelte/icons/dumbbell';
import Trend from '@lucide/svelte/icons/trending-up';
import Food from '@lucide/svelte/icons/utensils';

export const ways = [
	{ href: '/', name: 'Hoy', icon: Today },
	{ href: '/entreno', name: 'Entreno', icon: Dumbbell },
	{ href: '/comidas', name: 'Comidas', icon: Food },
	{ href: '/progreso', name: 'Progreso', icon: Trend },
	{ href: '/equipo', name: 'Equipo', icon: Team }
] as const;
