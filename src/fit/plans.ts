import { dayOf, daysSaid, weekday } from './days.ts';
import { firstOf } from './jobs.ts';
import { cut } from './pact.ts';
import type { Job } from './types.ts';

/**
 * Si lo que contestó botzcore al pedirle las tareas de un bot se arregla solo. Lo demás dice que ahí no las puede llevar, y las lleva
 * Fitelia: `missing` es lo que contesta siempre a una app que no se abre desde botzcore.com, aunque tenga agenda. Se le sigue preguntando.
 */
export const passes = (why: string): boolean => ['away', 'offline', 'stale', 'busy', 'updating', 'broken', 'passless', 'moving', 'pending', 'unasked', 'preparing'].includes(why);

// Lo programado, entre como se cuenta aquí y como lo lleva la agenda de botzcore, que es quien lo guarda y lo hace a su hora. Allí, cada
// semana es un solo día: «de lunes a viernes» son cinco trabajos iguales, que aquí se ven y se cambian como una sola tarea.

/** Un trabajo de la agenda de botzcore, en lo que se lee aquí (engine/protocol/AgendaEntry.ts). */
export type Plan = { task: string; rhythm: string; at: number; zone: string; minutes: number; until: number | null; signal: string | null; contains: string; notify: boolean; bypass: boolean; grace: number };
export type Entry = {
	id: string;
	session: string;
	/** Se hace en el escritorio del bot, con su navegador. */
	desktop: boolean;
	plan: Plan;
	phase: 'active' | 'paused' | 'running' | 'done' | 'expired' | 'failed' | 'cancelled';
	recipient?: string;
	due: number | null;
	checked: number | null;
	status: string;
	/** El mensaje que dejó la última vez, en su conversación. */
	message: string | null;
	version: string;
	/** Ya la hizo, pero se calla hasta que acabe el silencio de avisos. */
	collected: boolean;
	saved?: boolean;
};
export type View = { desktop: boolean; entries: Entry[] };
/** Lo que se decide de una tarea. `at` es la primera vez: con `days`, a esa hora esos días; con `minutes`, cada tanto; sin nada, una vez. */
export type What = Pick<Job, 'task' | 'at' | 'days' | 'minutes' | 'until' | 'notify'>;

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const timeOf = (at: number) => new Date(at).toTimeString().slice(0, 5);

/** Los trabajos de botzcore que hacen falta para una tarea. */
export function plansOf(what: What, now = Date.now()): Plan[] {
	const plan = (rhythm: string, at: number, minutes = 0): Plan => ({ task: what.task.trim().slice(0, 2000), rhythm, at, zone: zone(), minutes, until: rhythm === 'once' ? null : (what.until ?? null), signal: null, contains: '', notify: !!what.notify, bypass: false, grace: 180 });
	if (what.minutes) return [plan('interval', what.at, Math.max(15, what.minutes))];
	if (!what.days?.length) return [plan('once', what.at)];
	if (new Set(what.days).size === 7) return [plan('daily', what.at)];
	return [...new Set(what.days)].sort((a, b) => a - b).map((day) => plan('weekly', firstOf(timeOf(what.at), { days: [day] }, now)));
}
/** La próxima vez que toca después de ahora, para algo que se repite. Lo de una vez, cuando sea. */
export function nextAt(what: What & { start?: number }, now = Date.now()): number {
	const from = what.start ?? what.at;
	if (what.minutes) return from > now ? from : from + (Math.floor((now - from) / (what.minutes * 60_000)) + 1) * what.minutes * 60_000;
	return what.days?.length ? firstOf(timeOf(from), { days: what.days }, now) : from;
}
/** Qué trabajo de los que hay se queda con cada plan: el del mismo día, si lo hay, o uno de los que sobran. Sin ninguno, es nuevo. */
export function matched(plans: Plan[], had: Entry[]): { plan: Plan; over?: Entry }[] {
	const left = [...had];
	const take = (fits: (one: Entry) => boolean) => {
		const at = left.findIndex(fits);
		return at < 0 ? undefined : left.splice(at, 1)[0];
	};
	const day = (plan: Plan) => `${plan.rhythm}${plan.rhythm === 'weekly' ? weekday(dayOf(plan.at)) : ''}`;
	const out = plans.map((plan): { plan: Plan; over?: Entry } => ({ plan, over: take((one) => day(one.plan) === day(plan)) }));
	for (const one of out) one.over ??= take(() => true);
	return out.map(({ plan, over }) => ({ plan: over ? { ...plan, grace: over.plan.grace, bypass: over.plan.bypass && plan.notify } : plan, ...(over && { over }) }));
}

const over = ['done', 'expired', 'failed', 'cancelled'];
export const isOver = (one: Entry) => over.includes(one.phase);
/** Las que se enseñan aquí. Lo que vigila, sigue una charla o le escribe a otro bot se lleva en botzcore. */
export const shown = (one: Entry) => !one.recipient && one.phase !== 'cancelled' && ['once', 'daily', 'weekly', 'interval'].includes(one.plan.rhythm);

/** Qué fue mal la última vez, dicho para la persona. Nada, si todo sigue su curso. */
export function troubleOf(status: string): string | undefined {
	const said: [RegExp, string][] = [
		[/margen/i, 'La última vez se saltó: el equipo que guarda tus datos estaba apagado.'],
		[/interrumpi/i, 'La última vez se cortó a la mitad.'],
		[/sesión autorizada/i, 'Espera a que tengas botzcore abierto para hacerla.'],
		[/inicia sesi/i, 'No pudo: el proveedor de este bot no tiene la sesión iniciada. Hazlo en los ajustes de botzcore.'],
		[/^falta/i, 'No pudo: a este bot le falta con qué responder. Míralo en los ajustes de botzcore.'],
		[/no respondi/i, 'La última vez no contestó a tiempo.'],
		[/no pude confirmar/i, 'No se sabe si terminó. Mira qué hizo antes de repetirla.'],
		[/ahora tiene un escritorio|ya no hay autorizaci/i, 'Se paró porque cambió el permiso de su navegador.'],
		[/venci/i, 'Se acabó el plazo antes de terminarla.'],
		[/no se pudo|no admite|ya no existe/i, 'La última vez no pudo hacerla.']
	];
	return said.find(([is]) => is.test(status))?.[1];
}

/** Las tareas de un bot, como las cuenta botzcore. `chat` es su conversación de Fitelia: lo de otras se contesta allí, y se dice. */
export function jobsOf(bot: string, view: View, chat?: string): Job[] {
	const groups = new Map<string, Entry[]>();
	for (const one of view.entries.filter(shown)) {
		const { plan } = one;
		// Las de cada semana con el mismo encargo, a la misma hora y en el mismo sitio son una sola, de varios días.
		const id = plan.rhythm === 'weekly' ? JSON.stringify([plan.task, timeOf(plan.at), one.session, plan.until, plan.notify, one.desktop, one.phase === 'paused' || isOver(one) ? one.phase : '']) : one.id;
		groups.set(id, [...(groups.get(id) ?? []), one]);
	}
	return [...groups.values()].map((entries): Job => {
		const { plan, phase, desktop, session } = entries[0];
		const doing = entries.some((one) => one.phase === 'running');
		// Mientras se hace, lo que dice botzcore es hasta cuándo se le espera.
		const next = entries.flatMap((one) => (one.phase === 'active' && one.due ? [one.due] : []));
		const latest = entries.filter((one) => one.checked).sort((a, b) => b.checked! - a.checked!)[0];
		const trouble = entries.map((one) => troubleOf(one.status)).find(Boolean);
		return {
			id: entries.map((one) => one.id).sort()[0],
			bot,
			task: plan.task,
			at: next.length ? Math.min(...next) : plan.at,
			start: plan.at,
			...(plan.rhythm === 'daily' && { days: [0, 1, 2, 3, 4, 5, 6] }),
			...(plan.rhythm === 'weekly' && { days: [...new Set(entries.map((one) => weekday(dayOf(one.plan.at))))].sort((a, b) => a - b) }),
			...(plan.rhythm === 'interval' && { minutes: plan.minutes }),
			...(plan.until && { until: plan.until }),
			...(plan.notify && { notify: true }),
			...(phase === 'paused' && { paused: true }),
			...(isOver(entries[0]) && { done: true }),
			...(doing && { doing: true }),
			...(latest && (latest.message || latest.saved) && { last: latest.checked! }),
			...(trouble && { trouble }),
			...(entries.some((one) => one.collected) && { held: true }),
			...(desktop && { desktop: true }),
			// Con navegador y sin él son permisos distintos: lo programado de una manera no se hace de la otra.
			...(desktop !== view.desktop && !isOver(entries[0]) && { unfit: true }),
			...(session !== chat && { away: true }),
			entries: entries.map((one) => one.id)
		};
	});
}
/** Cada cuánto, dicho. */
export const oftenSaid = (one: Pick<Job, 'days' | 'minutes'>): string => (one.minutes ? `Cada ${one.minutes === 60 ? 'hora' : one.minutes % 60 ? `${one.minutes} minutos` : one.minutes === 1440 ? '24 horas' : `${one.minutes / 60} horas`}` : one.days?.length ? daysSaid(one.days) : '');

/** Con qué empieza la memoria que Fitelia le deja a un bot con tareas: así se la reconoce, para renovarla y para quitarla. */
export const noteMark = 'Fitelia, para tus tareas programadas';
export const isNote = (text: string) => text.startsWith(noteMark);
/** Lo que cabe en una memoria de botzcore, con holgura. */
export const noted = (text: string, day = dayOf()): string => cut(`${noteMark}. Al día: ${day}.\n${text}`, 3900);
