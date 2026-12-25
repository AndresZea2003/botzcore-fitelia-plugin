import { mentionPartsOf } from '@botzcore/ui';
import { fit } from '../fit/fit.svelte';
import { clock } from '../fit/days';
import type { Line, Room } from '../fit/types';

/** Cómo se llama una conversación del equipo: el grupo, por su nombre; la de un bot, por el de él. */
export const titleOf = (room: Room) => room.name ?? fit.nameOf(room.id);
/** A quien se nombra, con su @ y el nombre que tiene ahora. */
export const called = (text: string) => mentionPartsOf(text).map((one) => (one.mention ? `@${fit.bot(one.mention.ref)?.name ?? one.mention.name}` : one.text)).join('');
/** Lo dicho, sin los signos con que se le da forma, para una línea suelta o una regla. */
export const simple = (text: string) => called(text).replace(/```[\s\S]*?(```|$)/g, ' ').replace(/^\s*(#{1,6}|[-*>]|\d+\.)\s+/gm, '').replace(/(\*\*|__|`)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
/** Lo dicho, para decirlo en voz alta: sin dibujos ni enlaces, y cada renglón, una frase. */
export const spoken = (text: string) => simple(text).replace(/https?:\/\/\S+/g, ' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}*_~|]/gu, '').replace(/([^\s.!?…:;,])[ \t]*\n+/g, '$1. ').replace(/\s+/g, ' ').trim();
/** Un mensaje del equipo en una línea. */
export function lineOf(one: Line): string {
	if (one.call) return `Llamada de ${clock(one.call)}`;
	const [file] = one.files ?? [];
	const sent = file && (file.kind.startsWith('image/') ? 'Foto' : file.kind.startsWith('audio/') ? 'Nota de voz' : file.kind.startsWith('video/') ? 'Video' : file.name);
	const words = simple(one.text).replace(/\s+/g, ' ');
	return (sent && (!words || words === 'Mira esto.') ? sent : words) || 'Archivo';
}
