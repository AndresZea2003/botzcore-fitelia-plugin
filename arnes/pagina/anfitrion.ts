import type { Kit, Parts } from '../../src/kit.ts';
import { ejemplo } from './ejemplo.ts';

// Hace de botzcore: reparte el kit, guarda lo del plugin en este navegador y pone la página en su dirección.
const asked = new URLSearchParams(location.search);
const base = '/plugin/fitelia';
const engine = asked.get('motor') ?? '';
if (asked.has('motor') || !sessionStorage.motor) sessionStorage.motor = engine;
const off = sessionStorage.motor === 'fuera';
const tema = asked.get('tema');
if (tema) document.documentElement.dataset.theme = tema === 'oscuro' ? 'dark' : 'light';
if (asked.has('limpio')) for (const key of Object.keys(localStorage)) if (/fitelia|kept|arnes/.test(key)) localStorage.removeItem(key);

const entornos = asked.get('entornos');
if (entornos !== null) await fetch(`/arnes/di?entornos=${entornos}`);
// En qué entorno se abrió esto. Lo guardado va con el que haya al guardar, como en botzcore: una pestaña vieja escribiría en el otro.
const inside = async () => ((await (await fetch('/arnes/di')).json()) as { at: string }).at;
const kid = async (name: string) => `kept:${await inside()}:${name}`;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const plugin = await (await fetch('/plugin.json')).json();
// Tras actualizar, la que se puso.
if (sessionStorage['fitelia:renovado'] && sessionStorage.hay) plugin.version = sessionStorage.hay;
let near = false;
setTimeout(() => (near = !off), sessionStorage.motor === 'lento' ? 5000 : 60);
const kept: Kit['kept'] = {
	async get(name) {
		await wait(5);
		return near ? (localStorage.getItem(await kid(name)) ?? undefined) : undefined;
	},
	async put(name, value) {
		await wait(5);
		if (!/^[a-z0-9-]+$/.test(name) || value.length > 16_000) return;
		const key = await kid(name);
		if (!near) return;
		localStorage.setItem(key, value);
		// Quién escribió qué y dónde, para comprobar que nada cruza.
		(globalThis as any).escrito = [...((globalThis as any).escrito ?? []), key];
	},
	async drop(name) {
		if (near) localStorage.removeItem(await kid(name));
	}
};
const solo = ((await (await fetch('/arnes/di')).json()) as { mode: string }).mode === 'nada';
const nope = () => Promise.reject(new Error('De prueba: no hay.'));

// Antes de cargar Fitelia, que la lee al empezar.
const look = asked.get('tematica');
if (look) localStorage.setItem('fitelia:tematica', look);
const parts: Parts = (await import(/* @vite-ignore */ new URL('/ui.js', location.href).href)).default;
const box = document.getElementById('caja')!;
const puesta = (await (await fetch('/arnes/plugins')).json()) as { on: boolean; away: boolean };
let undo: void | (() => void);
function show() {
	undo?.();
	undo = undefined;
	box.replaceChildren();
	if (location.pathname !== base && !location.pathname.startsWith(`${base}/`)) return;
	// Como botzcore: sin el plugin en ese entorno, solo este aviso.
	if (!puesta.on) return void (box.textContent = 'No hay ningún plugin con ese nombre.');
	undo = parts.page!(box, kit, location.pathname.slice(base.length + 1));
}
const kit: Kit = {
	speaks: 4,
	plugin: { id: plugin.id, name: plugin.name, version: plugin.version },
	// Un motor sin cuenta no dice que haya ninguna máquina, aunque guarde igual.
	machines: () => (near && !solo ? [{ id: 'esta', name: 'Esta', here: true, keeps: true }] : []),
	tell: nope,
	stores: { look: async () => undefined, settle: nope, unsettle: nope },
	routes: { look: nope, door: nope, settle: nope, unsettle: nope },
	kept,
	open(path = '') {
		history.pushState(null, '', base + (path && !/^[/?]/.test(path) ? `/${path}` : path));
		show();
	},
	close: () => history.back(),
	go: (href) => (box.textContent = `Aquí botzcore abriría ${href}`),
	changed: () => undefined
};
if (asked.get('datos') === 'ejemplo') await ejemplo(await inside());
if (asked.get('datos') === 'mucho') await ejemplo(await inside(), 730);
// Como botzcore cuando se sale de un plugin y se vuelve, sin recargar.
Object.assign(globalThis, { quitar: () => (undo?.(), (undo = undefined), box.replaceChildren()), poner: show });
for (const name of ['datos', 'entornos', 'motor', 'tema', 'tematica', 'limpio']) asked.delete(name);
history.replaceState(null, '', location.pathname + (asked.size ? `?${asked}` : ''));
addEventListener('popstate', show);
show();
