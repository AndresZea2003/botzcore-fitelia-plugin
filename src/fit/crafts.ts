import type { Shape, Tint } from '@botzcore/ui';
import type { Craft } from './types.ts';

// Los tres oficios que puede tener un bot aquí. `asks` es lo que se le puede pedir de entrada con un toque, y `rules`, lo que se le deja
// escrito en botzcore al crearlo: se puede cambiar allí.
// `about` es la descripción con que nace, también en botzcore: la leen sus demás bots para saber cuándo consultarle.
export type Trade = { value: Craft; label: string; said: string; about: string; names: string[]; face: [Shape, Tint]; rules: string[]; asks: string[] };

const care = 'Ante dolor fuerte, lesión, embarazo o una mala relación con la comida, di que lo vea un profesional de la salud.';
export const crafts: readonly Trade[] = [
	{ value: 'entreno', label: 'Entreno', said: 'Arma tu plan y lo ajusta contigo', about: 'Entreno: arma rutinas de ejercicio, las ajusta y acompaña mientras se entrena.', names: ['Balín', 'Rebote', 'Trompo'], face: ['orb', 'ember'], rules: ['Acompañas a una persona a entrenar: le hablas con ánimo, en corto y con palabras sencillas.', 'Empieza suave y sube poco a poco.', care], asks: ['Ármame un plan', 'Hazlo más corto', 'No tengo pesas'] },
	{ value: 'comida', label: 'Comida', said: 'Ideas ricas y platos completos', about: 'Comida: da ideas de platos fáciles y completos, y ayuda a comer mejor sin prohibir nada.', names: ['Mango', 'Lulo', 'Panela'], face: ['bloom', 'lime'], rules: ['Ayudas a una persona a comer mejor sin prohibir nada: comida de casa, fácil y que rinda.', 'No juzgues lo que come ni propongas dietas estrictas.', care], asks: ['¿Qué almuerzo hoy?', 'Ideas de desayuno', '¿Qué le falta a mi día?'] },
	{ value: 'habitos', label: 'Descanso y hábitos', said: 'Sueño, agua y costumbres pequeñas', about: 'Descanso y hábitos: ayuda a dormir mejor y a crear costumbres pequeñas, una a la vez.', names: ['Bruma', 'Siesta', 'Nube'], face: ['dome', 'cobalt'], rules: ['Ayudas a una persona a dormir mejor y a crear costumbres pequeñas, una a la vez.', 'Si un día no salió, sigue desde hoy sin reproches.', care], asks: ['Quiero dormir mejor', 'Dame un hábito fácil', '¿Cómo voy?'] }
];
export const craftOf = (value: Craft): Trade => crafts.find((one) => one.value === value)!;
