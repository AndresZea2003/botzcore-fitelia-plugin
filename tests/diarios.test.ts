import { expect, test } from 'bun:test';
import { forget, leave, take } from '../src/fit/drafts.ts';
import { aside, sharing } from '../src/shell/people.ts';

/** Un `localStorage` de mentira. */
function shelf(most = Infinity) {
	const all = new Map<string, string>();
	return {
		all,
		get length() {
			return all.size;
		},
		key: (at: number) => [...all.keys()][at] ?? null,
		getItem: (key: string) => all.get(key) ?? null,
		setItem: (key: string, value: string) => {
			if (value.length > most) throw new Error('No cabe');
			all.set(key, value);
		},
		removeItem: (key: string) => void all.delete(key)
	};
}
const draft = (id: string, more = '') => ({ base: JSON.stringify({ id }), ours: JSON.stringify({ id, more }) });

test('lo que queda sin guardar es de su diario, y de ningún otro', () => {
	const one = shelf();
	leave(one, 'mio', 'a', draft('datos-1', 'uno'));
	leave(one, 'mio', 'b', draft('datos-1', 'dos'));
	expect(take(one, 'mama', 'datos-2')).toEqual([]);
	expect(one.all.size).toBe(2);
	expect(take(one, 'mio', 'datos-1').length).toBe(2);
	expect(one.all.size).toBe(0);
});
test('lo que no dice de qué diario es, solo se toma si los datos son los mismos', () => {
	const one = shelf();
	one.setItem('fitelia:sin-guardar', JSON.stringify(draft('datos-1')));
	leave(one, 'sin-cuenta', 'a', draft('datos-1'));
	expect(take(one, 'mama', 'datos-2')).toEqual([]);
	expect(take(one, 'mama')).toEqual([]);
	expect(one.all.size).toBe(2);
	expect(take(one, 'mio', 'datos-1').length).toBe(2);
	expect(one.all.size).toBe(0);
});
test('de un diario nuevo que nunca se llegó a guardar, no se pierde lo que se dejó', () => {
	const one = shelf();
	leave(one, 'nuevo', 'a', draft('lo-que-sea'));
	expect(take(one, 'nuevo').length).toBe(1);
});
test('si no cabe, se dice; y se puede olvidar', () => {
	expect(leave(shelf(5), 'mio', 'a', draft('x'))).toBe(false);
	const one = shelf();
	expect(leave(one, 'mio', 'a', draft('x'))).toBe(true);
	forget(one, 'mio', 'a');
	expect(one.all.size).toBe(0);
});
test('quién ve cada diario', () => {
	const own = { id: 'a', name: 'Personal', since: 1, principal: true, members: [] as { email: string; name: string; since: number; delegated?: boolean }[] };
	expect(aside(own)).toBe('Solo lo ves tú');
	expect(sharing(own)).toBe('Solo lo ves tú.');
	const [luz, nico] = [{ email: 'luz@ejemplo.test', name: 'Luz', since: 1, delegated: true }, { email: 'nico@ejemplo.test', name: '', since: 1 }];
	expect(aside({ ...own, members: [luz] })).toBe('También lo ve Luz');
	expect(aside({ ...own, members: [luz, nico] })).toBe('También lo ve Luz');
	expect(aside({ ...own, members: [nico] })).toBe('Solo lo ves tú; compartes bots');
	expect(sharing({ ...own, members: [luz, nico] })).toBe('Luz también lo ve y puede cambiarlo. nico@ejemplo.test puede leer los chats de los bots que le permitas.');
	expect(sharing({ ...own, members: [nico] })).toBe('Solo lo ves tú. nico@ejemplo.test puede leer los chats de los bots que le permitas.');
	const joined = { id: 'b', name: 'Casa', owner: 'ana@ejemplo.test', ownerName: 'Ana', since: 1 };
	expect(aside(joined)).toBe('De Ana. Sin acceso completo');
	expect(aside({ ...joined, delegated: true })).toBe('De Ana, que también lo ve');
	expect(sharing({ ...joined, delegated: true })).toContain('lo ven Ana');
});
