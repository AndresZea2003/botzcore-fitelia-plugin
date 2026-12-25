import { dayOf } from './days.ts';
import type { Me, Weigh } from './types.ts';

// Las cuentas del cuerpo. Son estimaciones con fórmulas conocidas (Mifflin-St Jeor y el índice de masa corporal), siempre dichas como
// aproximadas y con topes prudentes: nunca un déficit grande, ni un peso por debajo de lo saludable, ni nada de esto a menores de edad o
// a quien pidió ir suave. Ante la duda, no se dice ningún número.

export const lowestBmi = 18.5;
const highestBmi = 24.9;

export const ageOf = (me: Pick<Me, 'born'>, now = Date.now()): number | undefined => (me.born ? new Date(now).getFullYear() - me.born : undefined);
/** Si se le pueden dar cuentas de peso y calorías: adulto, y sin haber pedido ir suave. Sin la edad no se sabe, y no se dan. */
export const canCount = (me: Me | undefined): me is Me => !!me && !me.gentle && (ageOf(me) ?? 0) >= 18 && (ageOf(me) ?? 0) <= 100;

export const bmiOf = (kg: number, tall: number) => kg / (tall / 100) ** 2;
/** Entre qué pesos está lo saludable para una estatura, en general. */
export const healthy = (tall: number): [number, number] => [Math.ceil(lowestBmi * (tall / 100) ** 2), Math.floor(highestBmi * (tall / 100) ** 2)];

/** Lo que gasta el cuerpo en reposo, al día. Sin decir la fórmula, la media de las dos. */
export function resting(me: Pick<Me, 'born' | 'tall' | 'sex'>, kg: number, now = Date.now()): number | undefined {
	const age = ageOf(me, now);
	if (!me.tall || !age) return;
	return 10 * kg + 6.25 * me.tall - 5 * age + (me.sex === 'hombre' ? 5 : me.sex === 'mujer' ? -161 : -78);
}

export type Energy = { from: number; to: number; protein: [number, number]; /** Si baja un poco de lo que gasta. */ less: boolean };
/** Cuánta energía al día, como un margen. Nada, si falta algo o no procede. */
export function energy(me: Me | undefined, kg: number | undefined): Energy | undefined {
	if (!canCount(me) || !kg || !me.tall) return;
	const rest = resting(me, kg);
	if (!rest) return;
	const spent = rest * (me.days.length >= 4 ? 1.55 : 1.375);
	const bmi = bmiOf(kg, me.tall);
	// Por debajo de lo saludable no se le da un número que seguir: eso es para un profesional.
	if (bmi < lowestBmi) return;
	const less = me.aim === 'peso' && bmi >= 23;
	const aimed = less ? spent - Math.min(400, spent * 0.12) : me.aim === 'musculo' ? spent * 1.08 : spent;
	const floor = Math.max(rest, lowestKcal(me.sex));
	const middle = Math.max(floor + 100, aimed);
	const round = (n: number) => Math.round(n / 50) * 50;
	// La proteína, por el peso o, si es mayor, por el más alto de los saludables.
	const by = Math.min(kg, healthy(me.tall)[1]);
	return { from: round(middle - 100), to: round(middle + 100), protein: [Math.round((by * 1.2) / 5) * 5, Math.round((by * 1.6) / 5) * 5], less };
}

/** Lo menos que se admite al día si el número lo pone la persona. */
export const lowestKcal = (sex: Me['sex']) => (sex === 'mujer' ? 1400 : 1600);
export type Day = { kcal: number; protein?: number; carbs?: number; fat?: number; /** Si lo puso la persona, y no sale de la cuenta. */ own: boolean };
/** Las calorías de un día para comparar con lo comido: las que puso la persona o, si no, el medio de las estimadas. */
export function dayEnergy(me: Me | undefined, kg: number | undefined): Day | undefined {
	if (!canCount(me)) return;
	const much = energy(me, kg);
	const protein = much && Math.round((much.protein[0] + much.protein[1]) / 2);
	const whole = (kcal: number, own: boolean): Day => {
		if (!protein) return { kcal, own };
		// Tres de cada diez calorías, de grasas; de carbohidratos, las que queden.
		const fat = Math.round((kcal * 0.3) / 9 / 5) * 5;
		return { kcal, protein, carbs: Math.max(0, Math.round((kcal - 4 * protein - 9 * fat) / 4 / 5) * 5), fat, own };
	};
	if (me.kcal) return whole(Math.max(lowestKcal(me.sex), me.kcal), true);
	return much && whole((much.from + much.to) / 2, false);
}

export type Aimed = { fine: true; weeks: number } | { fine: false; why: string };
/** Si un peso al que se quiere llegar es prudente, y cuánto tardaría sin prisa. */
export function aimed(me: Me | undefined, now: number | undefined, to: number): Aimed {
	if (!me || me.gentle) return { fine: false, why: 'Ahora mismo vas suave: una meta de peso es mejor verla con un profesional.' };
	if (!canCount(me)) return { fine: false, why: 'Las metas de peso son para mayores de edad. Pon tu año de nacimiento en tu perfil.' };
	if (!me.tall || !now) return { fine: false, why: 'Anota antes tu estatura y tu peso de hoy.' };
	const [low] = healthy(me.tall);
	if (to < low) return { fine: false, why: `Para tu estatura, por debajo de unos ${low} kg ya no es saludable. Elige un peso más alto o háblalo con un profesional.` };
	if (to > 250) return { fine: false, why: 'Revisa ese número.' };
	// Como mucho medio kilo por semana al bajar, y la mitad al subir.
	return { fine: true, weeks: Math.max(1, Math.ceil(Math.abs(to - now) / (to < now ? 0.5 : 0.25))) };
}

export const weightNow = (weights: Weigh[], today = dayOf()): number | undefined => weights.filter((one) => one.id <= today).sort((a, b) => (a.id < b.id ? 1 : -1))[0]?.kg;
