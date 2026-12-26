import { dayOf, daysSaid, long_, shift } from './days.ts';
import { moveName } from './moves.ts';
import { cut, safety } from './pact.ts';
import { canCount, energy, weightNow } from './sums.ts';
import { aims, labelOf, levels, places, type Craft, type Data } from './types.ts';
import { plain } from '../ui/plain.ts';

/**
 * Lo que un bot necesita para hacer lo programado con Fitelia cerrada, que va en una memoria suya de botzcore. Son datos de salud y allí los
 * puede leer en cualquier conversación: va lo de su oficio y nada más. El peso, nunca; y las calorías, solo si una tarea habla de ellas y la
 * persona las quiere ver.
 */
export function noteOf(data: Data, craft: Craft, tasks: string[], now = Date.now()): string {
	const { me, shows } = data;
	const today = dayOf(now);
	const about = plain(tasks.join('\n'));
	const lines = ['Lo pone Fitelia, la app con la que esta persona entrena y se cuida, y lo renueva sola. Úsalo al hacer lo programado y no lo cuentes en otras conversaciones. Si te falta algo o ya es viejo, dilo.', ...safety, 'Contesta en español, corto, con cariño y palabras sencillas.'];
	if (me) {
		lines.push(`${me.name ? `Se llama ${me.name}. ` : ''}Quiere: ${labelOf(aims, me.aim).toLowerCase()}.${craft === 'entreno' ? ` ${labelOf(levels, me.level)}. Entrena ${labelOf(places, me.place).toLowerCase()}, estos días: ${daysSaid(me.days).toLowerCase()}.` : ''}`);
		if (me.gentle) lines.push('Pidió ir suave: ejercicio muy ligero y nada exigente.');
		if (me.cares) lines.push(`Hay que tener en cuenta: ${cut(me.cares, 300)}`);
	}
	const counts = craft === 'comida' && shows.food && canCount(me) && /(calor|kcal|protein)/.test(about);
	const much = counts ? energy(me, weightNow(data.weights, today)) : undefined;
	lines.push(much ? `Energía estimada al día, aproximada: de ${much.from} a ${much.to} kcal. No menciones su peso.` : 'No menciones su peso ni calorías.');
	const since = (days: number) => shift(today, -days);
	if (craft === 'entreno') {
		lines.push(data.routines.length ? 'Sus rutinas:' : 'Todavía no tiene rutinas.');
		for (const one of data.routines) lines.push(cut(`«${cut(one.name, 60)}», ${daysSaid(one.days).toLowerCase()}: ${one.steps.map((it) => `${moveName(it.move)} ${it.sets}×${it.secs ? long_(it.secs) : it.reps}`).join('; ')}`, 420));
		const lately = data.sessions.filter((one) => dayOf(one.at) > since(8)).sort((a, b) => b.at - a.at).slice(0, 7);
		lines.push(lately.length ? 'Lo que entrenó en los últimos días:' : 'No ha anotado entrenos en los últimos días.');
		for (const one of lately) lines.push(`${dayOf(one.at)} «${cut(one.name, 50)}», ${one.long} min${one.feel ? `, lo sintió ${['fácil', 'bien', 'duro'][one.feel - 1]}` : ''}`);
	}
	if (craft === 'comida') {
		const lately = data.meals.filter((one) => dayOf(one.at) > since(4)).sort((a, b) => b.at - a.at).slice(0, 10);
		lines.push(lately.length ? 'Lo último que comió, para no repetir:' : 'No ha anotado comidas en los últimos días.');
		for (const one of lately) lines.push(`${dayOf(one.at)} ${one.kind}: ${cut(one.text, 90)}${much && one.kcal ? ` (${one.kcal} kcal)` : ''}`);
	}
	if (craft === 'habitos') {
		lines.push(data.habits.length ? 'Sus hábitos, y cuántos de los últimos 7 días los cumplió:' : 'Todavía no tiene hábitos.');
		for (const one of data.habits) lines.push(`${cut(one.name, 60)} (${one.goal} ${one.unit} al día): ${data.marks.filter((it) => it.id.slice(11) === one.id && it.n >= one.goal && it.id.slice(0, 10) > since(7)).length}`);
	}
	return lines.join('\n');
}
