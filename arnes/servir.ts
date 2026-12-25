import { join } from 'node:path';

// El arnés: una página que hace de botzcore lo justo para ver Fitelia, con un motor de mentira. Solo para probar: nada de esto va en el plugin.
//   http://localhost:5195/plugin/fitelia               vacía, como la primera vez
//   …?datos=ejemplo                                    con semanas de datos inventados (se escriben encima de lo que hubiera)
//   …?motor=fuera | callado | lento                    botzcore no contesta, los bots no responden, o tarda en aparecer
//   …?motor=otra | sola | instalando | ocupado         los bots contestan en otra máquina, en otra apagada, o su navegador no se puede encender aún
//   …?tema=claro | oscuro                              …?tematica=botzcore | sol                  …?limpio
// En la consola, `sessionStorage.dicho` es lo que «dice» una nota de voz («nada»: no se oye), `roto` hace que los archivos no lleguen, y `hay` es la
// versión que habría para actualizar («vieja»: un botzcore que no sabe mirarlo).
const root = join(import.meta.dir, '..');
const file = (path: string, type?: string) => new Response(Bun.file(join(root, path)), { headers: { 'cache-control': 'no-store', ...(type && { 'content-type': type }) } });
async function made(path: string) {
	const out = await Bun.build({ entrypoints: [join(root, path)], target: 'browser' });
	return new Response(out.success ? await out.outputs[0].text() : `throw new Error(${JSON.stringify(out.logs.join('\n'))})`, { headers: { 'content-type': 'text/javascript', 'cache-control': 'no-store' } });
}

const server = Bun.serve({
	hostname: '127.0.0.1',
	port: Number(process.env.PUERTO ?? 5195),
	async fetch(request) {
		const { pathname } = new URL(request.url);
		if (pathname === '/client.js') return made('arnes/pagina/motor.ts');
		if (pathname === '/anfitrion.js') return made('arnes/pagina/anfitrion.ts');
		if (pathname === '/ui.js') return file('built/ui.js', 'text/javascript');
		if (pathname === '/plugin.json') return file('plugin.json');
		if (pathname === '/icon.svg') return file('icon.svg');
		if (pathname === '/montserrat.woff2') return file('node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2');
		if (pathname === '/door/account') return Response.json({ email: 'prueba@ejemplo.test', owner: true });
		if (pathname === '/') return Response.redirect('/plugin/fitelia');
		if (pathname === '/plugin/fitelia' || pathname.startsWith('/plugin/fitelia/')) return file('arnes/pagina/index.html', 'text/html; charset=utf-8');
		return new Response('No está', { status: 404 });
	}
});
console.log(`Fitelia, de prueba: ${server.url}plugin/fitelia?datos=ejemplo`);
