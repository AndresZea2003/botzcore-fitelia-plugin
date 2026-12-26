import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { inherit } from './scripts/hereda.ts';
import { packed, withoutCode } from './scripts/ligero.ts';

// La parte de página del plugin: un solo módulo (built/ui.js) con todo dentro, también sus estilos, que se pone en una raíz en sombra
// propia (src/ui.ts). De él hace el CLI de botzcore lo que se publica (`bun run pack`, a dist/).

/**
 * Lo que las piezas de botzcore (@botzcore/ui, y Ark UI bajo ellas) abren encima de todo (menús, diálogos, consejos) lo ponen en
 * `document.body`: fuera de la sombra, donde no llegan sus estilos. Aquí se pone dentro, en el sitio que deja src/ui.ts.
 */
const atop: Plugin = {
	name: 'fitelia-encima',
	enforce: 'pre',
	transform: {
		filter: { id: /[\\/]node_modules[\\/](@ark-ui[\\/]svelte[\\/].*[\\/]portal\.svelte|@botzcore[\\/]ui[\\/].*\.(js|svelte))(\?.*)?$/ },
		handler(code) {
			if (/document\??\.body/.test(code)) return code.replace(/globalThis\.document\?\.body|\bdocument\.body/g, '(globalThis.__fiteliaAtop ?? document.body)');
		}
	}
};

/** La librería se reparte entera desde una sola puerta y no dice que se puede partir: sin esto se traería también lo que no se usa. */
const onlyUsed: Plugin = {
	name: 'botzcore-ui-solo-lo-usado',
	transform: {
		filter: { id: /@botzcore[\\/]ui[\\/].*\.(js|svelte)$/ },
		handler: () => ({ moduleSideEffects: false })
	}
};

inherit({ look: 'node_modules/@botzcore/ui', to: 'src/css/heredado.css', host: true, retint: ':is(main, dialog, .mini, .offer, #lateral)' });

export default defineConfig({
	// En modo librería Vite no lo pone, y algunas dependencias lo leen.
	define: { 'process.env.NODE_ENV': JSON.stringify('production') },
	resolve: { dedupe: ['svelte', '@ark-ui/svelte', '@lucide/svelte'] },
	plugins: [
		withoutCode,
		atop,
		onlyUsed,
		// La optimización de Tailwind convierte light-dark() en variables de :root, que no llegan a una raíz en sombra.
		tailwindcss({ optimize: false }),
		svelte({
			compilerOptions: {
				css: 'injected',
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			}
		}),
		// La última: comprime todo lo anterior. SUELTO=1 lo deja sin comprimir, para depurar.
		...(process.env.SUELTO ? [] : [packed(['page', 'tile'])])
	],
	build: {
		target: 'es2023',
		cssTarget: ['chrome131', 'safari18', 'firefox128'],
		outDir: 'built',
		emptyOutDir: true,
		lib: { entry: 'src/ui.ts', formats: ['es'], fileName: () => 'ui.js' },
		rolldownOptions: { output: { codeSplitting: false } }
	}
});
