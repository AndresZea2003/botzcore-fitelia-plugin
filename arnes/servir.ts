import { join } from 'node:path';

// El arnés: una página que hace de botzcore lo justo para ver Fitelia, con un motor de mentira. Solo para probar: nada de esto va en el plugin.
//   http://localhost:5195/plugin/fitelia               vacía, como la primera vez
//   …?datos=ejemplo                                    con semanas de datos inventados (se escriben encima de lo que hubiera)
//   …?datos=mucho                                      con dos años de datos inventados, para ver si algo se pone lento
//   …?motor=fuera | callado | lento                    botzcore no contesta, los bots no responden, o tarda en aparecer
//   …?motor=otra | sola | instalando | ocupado         los bots contestan en otra máquina, en otra apagada, o su navegador no se puede encender aún
//   …?tema=claro | oscuro                              …?tematica=botzcore | sol                  …?limpio
//   …?entornos=varios | uno | nada                    propios, compartidos y ajenos (por defecto); solo el de siempre; o un botzcore que no los lleva
// Cada entorno guarda aparte lo suyo, como en botzcore, y en cuál se está es de todas las pestañas. «Taller» no tiene Fitelia puesta, la máquina de «Finca» no
// contesta, en «Casa de Ana» hay acceso completo y en «Equipo de Leo» no. /arnes/di?no=in hace que falle el cambio, y ?no= lo deja como estaba.
// `sessionStorage.agenda`: sin | missing | elsewhere | denied | falla | silencio | tarde, para cuando botzcore no puede llevar lo programado (arnes/pagina/motor.ts).
// `idioma` es el del motor (30: uno que no sabe volver a intentar), y `linea`, en la consola, corta y vuelve a abrir la línea, trae solo lo último, quita un
// mensaje o escribe en el borrador desde «otro aparato».
// En la consola, `sessionStorage.dicho` es lo que «dice» una nota de voz («nada»: no se oye), `roto` hace que los archivos no lleguen, y `hay` es la
// versión que habría para actualizar («vieja»: un botzcore que no sabe mirarlo).
const root = join(import.meta.dir, '..');
const file = (path: string, type?: string) => new Response(Bun.file(join(root, path)), { headers: { 'cache-control': 'no-store', ...(type && { 'content-type': type }) } });
async function made(path: string) {
	const out = await Bun.build({ entrypoints: [join(root, path)], target: 'browser' });
	return new Response(out.success ? await out.outputs[0].text() : `throw new Error(${JSON.stringify(out.logs.join('\n'))})`, { headers: { 'content-type': 'text/javascript', 'cache-control': 'no-store' } });
}

type Uno = { id: string; name: string; since: number; engine?: string; principal?: boolean; members?: unknown[]; owner?: string; ownerName?: string; delegated?: boolean };
let [own, joined, at, mode, no, on]: [Uno[], Uno[], string, string, string, Set<string>] = [[], [], 'e-personal', 'varios', '', new Set()];
/** Los entornos, como estaban. Inventados: nadie de aquí existe. */
function anew(which: string) {
	[mode, no, at, on] = [which, '', 'e-personal', new Set(['e-personal', 'e-mama', 'e-finca', 'e-ana'])];
	own = [{ id: 'e-personal', name: 'Personal', engine: '', since: 1, principal: true, members: [] }];
	joined = [];
	if (which !== 'varios') return;
	own.push(
		{ id: 'e-mama', name: 'Mamá', engine: 'esta', since: 2, principal: false, members: [{ email: 'luz@ejemplo.test', name: 'Luz', since: 2, delegated: true }, { email: 'nico@ejemplo.test', name: 'Nico', since: 3 }] },
		{ id: 'e-taller', name: 'Taller', engine: 'esta', since: 3, principal: false, members: [] },
		{ id: 'e-finca', name: 'Finca', engine: 'otra', since: 4, principal: false, members: [] }
	);
	joined.push({ id: 'e-ana', name: 'Casa de Ana', owner: 'ana@ejemplo.test', ownerName: 'Ana', since: 5, delegated: true }, { id: 'e-leo', name: 'Equipo de Leo', owner: 'leo@ejemplo.test', ownerName: 'Leo', since: 6 });
}
anew('varios');
const stands = () => Response.json({ account: 'prueba@ejemplo.test', in: at, own, joined, invitations: [] });
const refuse = (status = 503) => Response.json({ message: 'De prueba: no se pudo.' }, { status });
async function door(request: Request, pathname: string, asked: URLSearchParams): Promise<Response | undefined> {
	const said = request.method === 'POST' ? ((await request.json().catch(() => ({}))) as Record<string, string>) : {};
	if (pathname === '/arnes/di') {
		if (asked.has('entornos')) anew(asked.get('entornos') || 'varios');
		if (asked.has('no')) no = asked.get('no') ?? '';
		if (asked.has('en')) at = asked.get('en')!;
		return Response.json({ at, mode, on: [...on], own, joined });
	}
	if (mode === 'nada' && pathname.startsWith('/door/')) return pathname === '/door/account' ? undefined : new Response('No está', { status: 404 });
	if (pathname === '/door/engines') return Response.json([{ id: 'esta', own: true, data: true, line: true }]);
	if (pathname === '/door/in') {
		if (no === 'in') return refuse();
		if (![...own, ...joined].some((one) => one.id === said.environment)) return refuse(404);
		at = said.environment;
		return new Response(null, { status: 204 });
	}
	if (pathname === '/door/environments' && request.method === 'POST') {
		if (no === 'crear') return refuse();
		if (said.engine !== 'esta') return refuse(400);
		own.push({ id: crypto.randomUUID(), name: said.name, engine: 'esta', since: Date.now(), principal: false, members: [] });
		return stands();
	}
	if (pathname === '/door/environments') return stands();
	if (pathname === '/arnes/plugins') {
		if (said.pon) on.add(at);
		return Response.json({ at, on: on.has(at), away: at === 'e-finca', denied: at === 'e-leo' });
	}
}

const server = Bun.serve({
	hostname: '127.0.0.1',
	port: Number(process.env.PUERTO ?? 5195),
	async fetch(request) {
		const { pathname, searchParams } = new URL(request.url);
		const answered = await door(request, pathname, searchParams);
		if (answered) return answered;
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
