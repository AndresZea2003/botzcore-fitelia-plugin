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

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const plugin = await (await fetch('/plugin.json')).json();
// Tras actualizar, la que se puso.
if (sessionStorage['fitelia:renovado'] && sessionStorage.hay) plugin.version = sessionStorage.hay;
let near = false;
setTimeout(() => (near = !off), sessionStorage.motor === 'lento' ? 5000 : 60);
const kept: Kit['kept'] = {
	async get(name) {
		await wait(5);
		return near ? (localStorage.getItem(`kept:${name}`) ?? undefined) : undefined;
	},
	async put(name, value) {
		await wait(5);
		if (!/^[a-z0-9-]+$/.test(name) || value.length > 16_000) return;
		if (near) localStorage.setItem(`kept:${name}`, value);
	},
	async drop(name) {
		if (near) localStorage.removeItem(`kept:${name}`);
	}
};
const nope = () => Promise.reject(new Error('De prueba: no hay.'));

// Antes de cargar Fitelia, que la lee al empezar.
const look = asked.get('tematica');
if (look) localStorage.setItem('fitelia:tematica', look);
const parts: Parts = (await import(/* @vite-ignore */ new URL('/ui.js', location.href).href)).default;
const box = document.getElementById('caja')!;
let undo: void | (() => void);
function show() {
	undo?.();
	undo = undefined;
	box.replaceChildren();
	if (location.pathname !== base && !location.pathname.startsWith(`${base}/`)) return;
	undo = parts.page!(box, kit, location.pathname.slice(base.length + 1));
}
const kit: Kit = {
	speaks: 4,
	plugin: { id: plugin.id, name: plugin.name, version: plugin.version },
	machines: () => (near ? [{ id: 'esta', name: 'Esta', here: true, keeps: true }] : []),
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
if (asked.get('datos') === 'ejemplo') await ejemplo();
for (const name of ['datos', 'motor', 'tema', 'tematica', 'limpio']) asked.delete(name);
history.replaceState(null, '', location.pathname + (asked.size ? `?${asked}` : ''));
addEventListener('popstate', show);
show();
