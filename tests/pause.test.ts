import { afterEach, expect, test } from 'bun:test';
import { after, pause } from '../src/shell/pause.ts';

// Una pestaña de fondo, donde los temporizadores de la página no llegan nunca: es lo que se nota de Chrome, que los deja en uno por minuto.
const real = globalThis.setTimeout;
afterEach(() => {
	globalThis.setTimeout = real;
	delete (globalThis as { document?: unknown }).document;
});
test('en segundo plano se espera lo que se dijo, y no lo que deja el navegador', async () => {
	Object.assign(globalThis, { document: { hidden: true, addEventListener() {}, removeEventListener() {} }, setTimeout: () => 0 });
	const start = performance.now();
	await pause(80);
	expect(performance.now() - start).toBeGreaterThan(60);
	expect(performance.now() - start).toBeLessThan(5000);
});
test('lo que se deja para luego se puede quitar', async () => {
	const did: string[] = [];
	const off = after(10, () => did.push('no'));
	after(10, () => did.push('sí'));
	off();
	await pause(40);
	expect(did).toEqual(['sí']);
});
