// Lo que quedó sin guardar al salir, a mano en este equipo hasta la próxima vez. Va por diario, para que nada de uno acabe en otro, y por
// pestaña, porque al cambiar de diario se cierran todas a la vez y cada una puede tener lo suyo.

/** `base`, lo último guardado, y `ours`, como quedó: los dos, el texto entero. */
export type Draft = { base: string; ours: string };
type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const root = 'fitelia:sin-guardar';
/** Donde quedaba antes de haber varios diarios: es del que tenga esos datos. */
const old = root;
/** De cuando no se sabía en cuál se estaba: igual. */
const unknown = 'sin-cuenta';
const keyOf = (place: string, tab: string) => `${root}:${place}:${tab}`;
const read = (shelf: Shelf, key: string): Draft | undefined => {
	try {
		const said = JSON.parse(shelf.getItem(key) ?? 'null') as Draft | null;
		return typeof said?.base === 'string' && typeof said.ours === 'string' ? said : undefined;
	} catch {
		return undefined;
	}
};
const idOf = (text: string): string | undefined => {
	try {
		return (JSON.parse(text) as { id?: string }).id;
	} catch {
		return undefined;
	}
};

/** Lo deja. Si cupo. */
export function leave(shelf: Shelf, place: string, tab: string, draft: Draft): boolean {
	try {
		shelf.setItem(keyOf(place, tab), JSON.stringify(draft));
		return true;
	} catch {
		return false;
	}
}
export function forget(shelf: Shelf, place: string, tab: string) {
	try {
		shelf.removeItem(keyOf(place, tab));
	} catch {
		// Sin sitio donde guardar tampoco había nada.
	}
}
/**
 * Lo que quedó de un diario, y lo quita de aquí. `id` es el de sus datos: lo que diga otro no es suyo. Sin `id` (nunca se llegó a guardar
 * nada en él), lo que se dejó en ese mismo diario.
 */
export function take(shelf: Shelf, place: string, id?: string): Draft[] {
	const mine: Draft[] = [];
	try {
		const keys = Array.from({ length: shelf.length }, (_, at) => shelf.key(at) ?? '');
		for (const key of keys) {
			const here = key.startsWith(`${root}:${place}:`) && place !== unknown;
			const loose = key === old || key.startsWith(`${root}:${unknown}:`);
			if (!here && !loose) continue;
			const draft = read(shelf, key);
			const same = !!draft && (id ? idOf(draft.ours) === id : here || (loose && place === unknown));
			if (same) mine.push(draft);
			// Lo suelto que no es de este puede ser de otro: se le deja.
			if (same || here || !draft) shelf.removeItem(key);
		}
	} catch {
		// Vale lo guardado.
	}
	return mine;
}
