import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

// Lo que hace que la app llegue antes. botzcore la manda entera cada vez que se abre, sin comprimir y en letras (un tercio más de lo
// que pesa), así que lo que se nota al abrirla es su peso. La misma pieza vale para las tres apps: no sabe nada de ninguna.

/** Los que saben leer código de programar, que la librería trae todos y aquí nadie escribe: sin ellos se ve igual, sin colores. */
const codes = /^@codemirror\/(lang-(html|css|javascript|php|python|sql|yaml)|legacy-modes\/mode\/\w+)$/;
const none = '\0sin-lenguaje:';
export const withoutCode: Plugin = {
	name: 'ligero-sin-lenguajes',
	enforce: 'pre',
	resolveId: (id, by = '') => (codes.test(id) ? `${none}${by.includes('lang-markdown') ? 'dentro:' : ''}${id}` : undefined),
	load(id) {
		if (!id.startsWith(none)) return;
		// `lang-markdown` pide el de HTML al empezar, para el que haya entre lo escrito: con uno que no lee nada, lo deja como texto.
		const of = id.includes('dentro:') ? `() => ({ language: {}, support: [] })` : `() => ({})`;
		return `const of = ${of}; export { of as html, of as css, of as javascript, of as php, of as python, of as sql, of as yaml }; export const yamlFrontmatter = ({ content }) => content, htmlCompletionSource = () => null, shell = undefined, powerShell = undefined;`;
	}
};

/**
 * El módulo entero, comprimido dentro de otro que solo lo abre. Entrega las mismas partes (`parts`), que se dibujan en cuanto está
 * abierto; si para entonces ya no hacen falta, no se dibujan.
 */
export const packed = (parts: string[]): Plugin => ({
	name: 'ligero-comprimido',
	enforce: 'post',
	generateBundle: {
		order: 'post',
		handler(_, bundle) {
			for (const one of Object.values(bundle)) {
				if (one.type !== 'chunk' || !one.isEntry) continue;
				const inside = gzipSync(one.code, { level: 9 }).toString('base64');
				one.code = `let all;
const open = () => (all ??= (async () => {
	// En una lista y no suelto: al empaquetar, botzcore copiaría el texto entero en cada sitio donde se usa.
	const [said] = [${JSON.stringify(inside)}, 0].filter(Boolean);
	// De golpe donde el navegador sabe: letra a letra es más de un tercio de lo que tarda en abrirse.
	const bytes = Uint8Array.fromBase64?.(said) ?? Uint8Array.from(atob(said), (letter) => letter.charCodeAt(0));
	const code = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
	const at = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
	try { return (await import(/* @vite-ignore */ at)).default; } finally { URL.revokeObjectURL(at); }
})());
const part = (name) => (into, kit, path) => {
	let gone = false, undo;
	open().then((parts) => { if (!gone) undo = parts[name](into, kit, path); }).catch((wrong) => {
		all = undefined;
		console.error(wrong);
		if (gone) return;
		const said = document.createElement('p');
		said.textContent = 'No se pudo abrir. Vuelve a cargar la página.';
		said.style.cssText = 'padding:3rem 1rem;text-align:center;font-size:.875rem';
		into.append(said);
		undo = () => said.remove();
	});
	return () => { gone = true; undo?.(); };
};
export default { ${parts.map((name) => `${name}: part(${JSON.stringify(name)})`).join(', ')} };
`;
			}
		}
	}
});
