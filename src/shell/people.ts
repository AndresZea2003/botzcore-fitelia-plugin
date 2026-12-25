import type { Joined, Own } from './places.svelte.ts';

// Quién ve cada diario, en palabras. Son datos de salud: se dice donde se elige y donde se está. Lo ven quien lo creó y quienes tienen
// acceso completo; a los demás invitados botzcore solo les deja hablar con los bots que les permitan, y leer esos chats.

const nameOf = (one: { name: string; email: string }) => one.name.trim() || one.email;
const list = (names: string[]) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} y ${names.length - 2} personas más` : names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : (names[0] ?? ''));
export const ownerOf = (one: Joined) => one.ownerName.trim() || one.owner;
export const isJoined = (one?: Own | Joined): one is Joined => !!one && 'owner' in one;
export const shared = (one?: Own | Joined) => !!one && (isJoined(one) || !!one.members.length);

/** En una línea, para la lista. */
export function aside(one: Own | Joined): string {
	if (isJoined(one)) return one.delegated ? `De ${ownerOf(one)}, que también lo ve` : `De ${ownerOf(one)}. Sin acceso completo`;
	const full = one.members.filter((it) => it.delegated);
	if (full.length) return full.length > 1 ? `También lo ven ${full.length} personas` : `También lo ve ${nameOf(full[0])}`;
	return one.members.length ? 'Solo lo ves tú; compartes bots' : 'Solo lo ves tú';
}
/** Entero, para donde se está. */
export function sharing(one: Own | Joined): string {
	if (isJoined(one)) return `Es de ${ownerOf(one)}. Lo que anotes aquí lo ven ${ownerOf(one)} y quienes tengan acceso completo.`;
	const [full, some] = [true, false].map((full) => one.members.filter((it) => !!it.delegated === full).map(nameOf));
	return [
		full.length ? `${list(full)} también ${full.length > 1 ? 'lo ven y pueden' : 'lo ve y puede'} cambiarlo.` : `Solo lo ves tú.`,
		some.length > 1 ? `${list(some)} pueden leer los chats de los bots que les permitas.` : some.length && `${some[0]} puede leer los chats de los bots que le permitas.`
	].filter(Boolean).join(' ');
}
