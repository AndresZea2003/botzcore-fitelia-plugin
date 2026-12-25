import { dayOf, weekday } from './days.ts';
import type { Job } from './types.ts';

// Cuándo le toca a lo que un bot hace solo. Aquí no hay ningún reloj en la nube: corre mientras la app está abierta, y si a su hora no lo
// estaba, se hace al abrirla si fue hace poco o se cuenta que se saltó.

/** Hasta cuánto después de su hora aún tiene sentido hacerla. */
export const grace = 3 * 3_600_000;

/** La primera vez que toca desde `now`: ese día a esa hora, o el primero de los días de la semana elegidos. */
export function firstOf(time: string, on: { day: string } | { days: number[] }, now = Date.now()): number {
	const [hours, minutes] = time.split(':').map(Number);
	if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return NaN;
	if ('day' in on) return new Date(`${on.day}T${time}`).getTime();
	if (!on.days.length) return NaN;
	const at = new Date(now);
	at.setHours(hours, minutes, 0, 0);
	while (at.getTime() <= now || !on.days.includes(weekday(dayOf(at)))) at.setDate(at.getDate() + 1);
	return at.getTime();
}
/** Lo que hay que hacer con una ahora mismo: nada, hacerla, o darla por saltada. */
export const dueNow = (job: Job, now = Date.now()): 'no' | 'ya' | 'saltada' => (job.done || job.paused || job.at > now ? 'no' : now - job.at > grace ? 'saltada' : 'ya');
/** La siguiente vez, a la misma hora del día. Ninguna, si era de una sola vez. */
export function nextOf(job: Job, now = Date.now()): number | undefined {
	if (!job.days?.length) return;
	const at = new Date(job.at);
	return firstOf(`${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`, { days: job.days }, now);
}
