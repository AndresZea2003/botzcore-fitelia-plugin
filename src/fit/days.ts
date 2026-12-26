// Los días, como se dicen aquí: la semana empieza el lunes, y un día se escribe «AAAA-MM-DD», en la hora de la persona.

const pad = (one: number) => String(one).padStart(2, '0');
export const dayOf = (at: number | Date = Date.now()): string => {
	const day = new Date(at);
	return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
};
/** El mediodía de un día: así ni el cambio de hora lo mueve al de al lado. */
export const noon = (day: string): number => {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(y, m - 1, d, 12).getTime();
};
/** De cuándo a cuándo va un día, sin llegar al siguiente. */
export const spanOf = (day: string): [number, number] => {
	const [y, m, d] = day.split('-').map(Number);
	return [new Date(y, m - 1, d).getTime(), new Date(y, m - 1, d + 1).getTime()];
};
export const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayOf(noon(value)) === value;
export const shift = (day: string, many: number): string => {
	const at = new Date(noon(day));
	at.setDate(at.getDate() + many);
	return dayOf(at);
};
/** 0 es lunes. */
export const weekday = (day: string): number => (new Date(noon(day)).getDay() + 6) % 7;
export const monday = (day: string): string => shift(day, -weekday(day));
export const apart = (from: string, to: string): number => Math.round((noon(to) - noon(from)) / 86_400_000);

export const weekNames = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const weekLetters = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
/** «Lunes, miércoles y viernes». */
export function daysSaid(days: number[]): string {
	const all = [...new Set(days)].sort((a, b) => a - b);
	if (!all.length) return 'Sin día fijo';
	if (all.length === 7) return 'Todos los días';
	const names = all.map((one) => weekNames[one]);
	const said = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
	return said[0].toUpperCase() + said.slice(1);
}
const long = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
const short = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' });
export const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export function daySaid(day: string, today = dayOf()): string {
	const far = apart(day, today);
	return far === 0 ? 'Hoy' : far === 1 ? 'Ayer' : far === -1 ? 'Mañana' : upper(long.format(noon(day)));
}
export const dateLong = (day: string) => upper(long.format(noon(day)));
export const dateShort = (day: string) => short.format(noon(day)).replace('.', '');
const time = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' });
export const hour = (at: number) => time.format(at);

const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
export const said = (n: number) => number.format(n);
export const clock = (secs: number) => `${Math.floor(Math.max(0, secs) / 60)}:${pad(Math.max(0, Math.ceil(secs)) % 60)}`;
/** Lo que dura o se repite algo: «10 veces», «45 s», «10 min». */
export const long_ = (secs: number) => (secs >= 120 && secs % 60 === 0 ? `${secs / 60} min` : `${secs} s`);
export const many = (n: number, one: string, more: string) => `${said(n)} ${n === 1 ? one : more}`;
