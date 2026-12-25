import type { Place, Step } from './types.ts';
import { plain } from '../ui/plain.ts';

// Los ejercicios que Fitelia sabe enseñar: cómo se hacen, dicho en tres pasos, y un muñeco que los hace (ui/Figure.svelte), que va de una
// postura a otra. Cada postura son sus articulaciones en un cuadro de 100 por 100, visto de lado; el suelo está en 92.

type P = [number, number];
/** cabeza, cuello, cadera, rodilla y pie de delante, rodilla y pie de detrás, codo y mano de delante, codo y mano de detrás. `spine` curva la espalda. */
export type Pose = { head: P; neck: P; hip: P; kneeA: P; footA: P; kneeB: P; footB: P; elbowA: P; handA: P; elbowB: P; handB: P; spine?: P };
export type Prop = 'barra' | 'mancuerna' | 'banco' | 'escalon' | 'pared' | 'silla' | 'arriba' | 'mesa';
export type Shape = { from: Pose; to: Pose; props?: Prop[]; /** Cuánto dura ir y volver, en segundos. */ pace?: number };

const pose = (head: P, neck: P, hip: P, kneeA: P, footA: P, elbowA: P, handA: P, more: Partial<Pose> = {}): Pose => ({ head, neck, hip, kneeA, footA, kneeB: kneeA, footB: footA, elbowA, handA, elbowB: elbowA, handB: handA, ...more });
const stand = pose([50, 17], [50, 28], [50, 54], [51, 73], [51, 92], [50, 42], [52, 55]);

const shapes = {
	sentadilla: { from: { ...stand, elbowA: [60, 36], handA: [72, 36], elbowB: [60, 36], handB: [72, 36] }, to: pose([54, 37], [48, 47], [36, 70], [58, 74], [51, 92], [61, 50], [74, 49]) },
	silla: { from: { ...stand, elbowA: [60, 36], handA: [72, 36], elbowB: [60, 36], handB: [72, 36] }, to: pose([48, 40], [44, 50], [35, 73], [55, 74], [52, 92], [56, 54], [68, 52]), props: ['silla'] },
	goblet: { from: { ...stand, elbowA: [55, 42], handA: [60, 33], elbowB: [55, 42], handB: [60, 33] }, to: pose([52, 37], [47, 47], [36, 71], [58, 74], [51, 92], [54, 61], [59, 52]), props: ['mancuerna'] },
	zancada: { from: { ...stand, elbowA: [43, 42], handA: [51, 53], elbowB: [43, 42], handB: [51, 53] }, to: pose([49, 29], [49, 40], [49, 66], [67, 71], [67, 92], [42, 54], [50, 64], { kneeB: [43, 85], footB: [25, 88] }) },
	bisagra: { from: { ...stand, elbowA: [51, 42], handA: [54, 56], elbowB: [51, 42], handB: [54, 56] }, to: pose([71, 38], [61, 43], [37, 56], [48, 74], [50, 92], [60, 57], [59, 71]), props: ['barra'] },
	puente: { from: pose([15, 85], [25, 87], [50, 88], [66, 70], [69, 92], [36, 90], [48, 91]), to: pose([15, 85], [25, 87], [48, 70], [66, 66], [69, 92], [36, 90], [48, 91]) },
	flexion: { from: pose([20, 50], [29, 56], [56, 67], [74, 78], [91, 90], [30, 73], [29, 90]), to: pose([19, 74], [28, 79], [56, 82], [74, 86], [91, 90], [42, 76], [29, 90]) },
	inclinada: { from: pose([28, 30], [35, 38], [57, 60], [71, 74], [85, 91], [32, 50], [27, 64]), to: pose([21, 44], [28, 51], [53, 66], [69, 78], [85, 91], [41, 54], [27, 64]), props: ['mesa'] },
	pecho: { from: pose([21, 61], [31, 64], [56, 64], [72, 66], [72, 92], [40, 74], [36, 58]), to: pose([21, 61], [31, 64], [56, 64], [72, 66], [72, 92], [34, 51], [34, 38]), props: ['banco', 'mancuerna'], pace: 3 },
	remo: { from: pose([71, 38], [61, 43], [37, 56], [48, 74], [50, 92], [61, 57], [61, 71]), to: pose([71, 38], [61, 43], [37, 56], [48, 74], [50, 92], [45, 45], [53, 56]), props: ['mancuerna'] },
	jalon: { from: pose([51, 40], [50, 50], [48, 74], [67, 75], [67, 92], [55, 36], [56, 22]), to: pose([51, 40], [50, 50], [47, 74], [67, 75], [67, 92], [47, 62], [58, 51]), props: ['banco', 'barra'] },
	dominada: { from: pose([54, 28], [50, 37], [50, 62], [48, 79], [38, 90], [53, 23], [54, 9]), to: pose([55, 9], [50, 19], [49, 44], [48, 62], [37, 73], [60, 22], [54, 9]), props: ['arriba'] },
	hombros: { from: { ...stand, elbowA: [55, 42], handA: [59, 30], elbowB: [55, 42], handB: [59, 30] }, to: { ...stand, elbowA: [53, 14], handA: [52, 2], elbowB: [53, 14], handB: [52, 2], head: [47, 17] }, props: ['mancuerna'] },
	brazo: { from: { ...stand, elbowA: [50, 42], handA: [53, 55], elbowB: [50, 42], handB: [53, 55] }, to: { ...stand, elbowA: [51, 42], handA: [60, 31], elbowB: [51, 42], handB: [60, 31] }, props: ['mancuerna'] },
	fondos: { from: pose([42, 26], [42, 36], [44, 60], [62, 72], [76, 92], [35, 47], [32, 62]), to: pose([42, 38], [42, 48], [44, 73], [62, 75], [76, 92], [27, 50], [32, 62]), props: ['silla'] },
	plancha: { from: pose([20, 63], [29, 67], [56, 72], [74, 81], [91, 90], [31, 89], [18, 90]), to: pose([20, 64], [29, 68], [56, 74], [74, 82], [91, 90], [31, 89], [18, 90]), pace: 4 },
	bicho: { from: pose([18, 84], [28, 87], [54, 87], [56, 68], [73, 68], [30, 74], [31, 61]), to: pose([18, 84], [28, 87], [54, 87], [71, 81], [88, 83], [19, 75], [7, 73], { kneeB: [56, 68], footB: [73, 68], elbowB: [30, 74], handB: [31, 61] }), pace: 3.4 },
	perro: { from: pose([23, 57], [33, 62], [62, 62], [63, 90], [82, 91], [34, 76], [34, 91]), to: pose([23, 57], [33, 62], [62, 62], [79, 60], [96, 57], [20, 59], [7, 55], { kneeB: [63, 90], footB: [82, 91], elbowB: [34, 76], handB: [34, 91] }), pace: 3.4 },
	abdomen: { from: pose([15, 85], [25, 87], [53, 88], [66, 70], [72, 92], [38, 82], [50, 78]), to: pose([25, 68], [31, 77], [53, 88], [66, 70], [72, 92], [46, 74], [59, 69]) },
	gato: { from: pose([24, 54], [33, 62], [63, 62], [63, 90], [82, 91], [34, 76], [34, 91], { spine: [48, 74] }), to: pose([25, 74], [33, 64], [63, 64], [63, 90], [82, 91], [34, 77], [34, 91], { spine: [48, 42] }), pace: 4.4 },
	cadera: { from: pose([46, 28], [46, 39], [46, 65], [65, 68], [65, 92], [41, 53], [48, 63], { kneeB: [40, 90], footB: [20, 91] }), to: pose([53, 30], [53, 41], [53, 67], [71, 70], [65, 92], [48, 55], [55, 65], { kneeB: [40, 90], footB: [20, 91] }), pace: 4.4 },
	doblarse: { from: pose([38, 36], [38, 46], [36, 74], [58, 72], [82, 88], [48, 54], [58, 60]), to: pose([60, 50], [52, 56], [36, 76], [58, 74], [82, 88], [62, 66], [76, 74]), pace: 4.4 },
	caminar: { from: pose([51, 17], [50, 28], [50, 54], [60, 71], [66, 91], [41, 40], [40, 53], { kneeB: [44, 73], footB: [32, 89], elbowB: [57, 41], handB: [66, 49] }), to: pose([51, 17], [50, 28], [50, 54], [44, 73], [32, 89], [57, 41], [66, 49], { kneeB: [60, 71], footB: [66, 91], elbowB: [41, 40], handB: [40, 53] }), pace: 1.5 },
	rodillas: { from: pose([51, 16], [50, 27], [50, 53], [65, 52], [63, 70], [41, 39], [48, 50], { kneeB: [50, 73], footB: [49, 92], elbowB: [58, 38], handB: [66, 28] }), to: pose([51, 16], [50, 27], [50, 53], [50, 73], [49, 92], [58, 38], [66, 28], { kneeB: [65, 52], footB: [63, 70], elbowB: [41, 39], handB: [48, 50] }), pace: 1.1 },
	salto: { from: pose([50, 17], [50, 28], [50, 54], [48, 73], [47, 92], [43, 41], [42, 54], { kneeB: [52, 73], footB: [53, 92], elbowB: [57, 41], handB: [58, 54] }), to: pose([50, 13], [50, 24], [50, 50], [38, 68], [32, 87], [38, 15], [41, 3], { kneeB: [62, 68], footB: [68, 87], elbowB: [62, 15], handB: [59, 3] }), pace: 1.3 },
	escalon: { from: pose([47, 22], [45, 33], [43, 58], [59, 62], [61, 78], [39, 46], [45, 57], { kneeB: [42, 75], footB: [38, 92] }), to: pose([60, 3], [60, 14], [60, 40], [61, 59], [61, 78], [55, 27], [61, 39], { kneeB: [66, 55], footB: [56, 70] }), props: ['escalon'] },
	talones: { from: { ...stand, elbowA: [57, 40], handA: [67, 38], elbowB: [57, 40], handB: [67, 38] }, to: pose([50, 11], [50, 22], [50, 48], [51, 67], [48, 86], [57, 34], [67, 33], {}), pace: 2 },
	pared: { from: pose([35, 32], [35, 42], [35, 69], [55, 70], [55, 92], [42, 55], [51, 66]), to: pose([35, 33], [35, 43], [35, 70], [55, 71], [55, 92], [42, 56], [51, 67]), props: ['pared'], pace: 4 },
	prensa: { from: pose([18, 41], [24, 51], [37, 71], [42, 48], [60, 45], [32, 65], [42, 71]), to: pose([18, 41], [24, 51], [37, 71], [55, 58], [73, 47], [32, 65], [42, 71]) },
	respirar: { from: pose([50, 34], [50, 45], [50, 72], [68, 82], [50, 89], [57, 60], [64, 74], { kneeB: [32, 82], footB: [50, 89], elbowB: [43, 60], handB: [36, 74] }), to: pose([50, 31], [50, 42], [50, 72], [68, 82], [50, 89], [58, 58], [64, 73], { kneeB: [32, 82], footB: [50, 89], elbowB: [42, 58], handB: [36, 73] }), pace: 8 }
} satisfies Record<string, Shape>;
export type ShapeName = keyof typeof shapes;
export const shapeOf = (name: ShapeName): Shape => shapes[name] as Shape;

export type Group = 'piernas' | 'empuje' | 'espalda' | 'centro' | 'corazon' | 'movilidad';
export const groups: { value: Group; label: string }[] = [
	{ value: 'piernas', label: 'Piernas' },
	{ value: 'empuje', label: 'Pecho y hombros' },
	{ value: 'espalda', label: 'Espalda y brazos' },
	{ value: 'centro', label: 'Abdomen' },
	{ value: 'corazon', label: 'Corazón' },
	{ value: 'movilidad', label: 'Movilidad' }
];
export type Move = {
	id: string;
	name: string;
	group: Group;
	places: Place[];
	shape: ShapeName;
	/** Se cuenta por tiempo y no por veces. */
	timed?: boolean;
	/** Se hace con peso. */
	load?: boolean;
	/** Las veces son de cada lado. */
	sides?: boolean;
	how: string[];
	/** Otros nombres con que se le dice. */
	also?: string[];
};
const any: Place[] = ['casa', 'parque', 'gimnasio'];
const home: Place[] = ['casa', 'gimnasio'];
const gym: Place[] = ['gimnasio'];

export const moves: readonly Move[] = [
	{ id: 'sentadilla', name: 'Sentadilla', group: 'piernas', places: any, shape: 'sentadilla', how: ['Pies al ancho de los hombros.', 'Baja como si te sentaras, con la espalda recta.', 'Empuja el piso para subir.'], also: ['sentadillas', 'squat'] },
	{ id: 'sentarse', name: 'Sentarse y pararse', group: 'piernas', places: any, shape: 'silla', how: ['Párate delante de una silla firme.', 'Siéntate despacio, sin dejarte caer.', 'Párate sin usar las manos si puedes.'], also: ['sentadilla en silla', 'sentadilla a silla'] },
	{ id: 'goblet', name: 'Sentadilla con peso', group: 'piernas', places: home, shape: 'goblet', load: true, how: ['Sujeta el peso pegado al pecho.', 'Baja con el pecho alto.', 'Sube empujando con todo el pie.'], also: ['sentadilla goblet', 'sentadilla con mancuerna'] },
	{ id: 'zancada', name: 'Zancada atrás', group: 'piernas', places: any, shape: 'zancada', sides: true, how: ['Da un paso largo hacia atrás.', 'Baja hasta que las dos rodillas se doblen.', 'Vuelve empujando con el pie de delante.'], also: ['zancadas', 'desplante', 'desplantes', 'lunge', 'estocada'] },
	{ id: 'escalon', name: 'Subir al escalón', group: 'piernas', places: any, shape: 'escalon', sides: true, how: ['Pon todo el pie sobre un escalón firme.', 'Sube sin impulsarte con el de abajo.', 'Baja despacio.'], also: ['step up', 'subida al banco', 'subidas al banco'] },
	{ id: 'puente', name: 'Puente de glúteo', group: 'piernas', places: home, shape: 'puente', how: ['Boca arriba, rodillas dobladas.', 'Sube la cadera apretando los glúteos.', 'Aguanta un segundo y baja lento.'], also: ['puente', 'elevacion de cadera', 'hip thrust', 'puente de gluteos'] },
	{ id: 'talones', name: 'Subir talones', group: 'piernas', places: any, shape: 'talones', how: ['Apóyate en una pared si lo necesitas.', 'Sube los talones todo lo que puedas.', 'Baja despacio.'], also: ['elevacion de talones', 'pantorrillas', 'gemelos'] },
	{ id: 'pared', name: 'Silla en la pared', group: 'piernas', places: any, shape: 'pared', timed: true, how: ['Apoya la espalda en la pared.', 'Baja hasta quedar como sentado.', 'Aguanta respirando.'], also: ['sentadilla isometrica', 'wall sit'] },
	{ id: 'muerto', name: 'Peso muerto', group: 'piernas', places: gym, shape: 'bisagra', load: true, how: ['Barra cerca de las piernas, rodillas sueltas.', 'Lleva la cadera atrás con la espalda recta.', 'Sube apretando los glúteos.'], also: ['peso muerto rumano', 'deadlift'] },
	{ id: 'prensa', name: 'Prensa de pierna', group: 'piernas', places: gym, shape: 'prensa', load: true, how: ['Pies al ancho de la cadera en la plataforma.', 'Baja sin despegar la espalda del asiento.', 'Empuja sin trabar las rodillas.'], also: ['prensa'] },
	{ id: 'flexion', name: 'Flexiones', group: 'empuje', places: any, shape: 'flexion', how: ['Manos bajo los hombros, cuerpo recto.', 'Baja el pecho cerca del piso.', 'Empuja sin hundir la cadera.'], also: ['flexion', 'lagartija', 'lagartijas', 'push up', 'flexiones de pecho', 'planchas de pecho'] },
	{ id: 'inclinada', name: 'Flexiones en la mesa', group: 'empuje', places: any, shape: 'inclinada', how: ['Manos en una mesa o banca firme.', 'Baja el pecho hacia el borde.', 'Empuja con el cuerpo recto.'], also: ['flexiones inclinadas', 'flexion inclinada', 'flexiones en banca', 'flexiones en la pared'] },
	{ id: 'pecho', name: 'Press de pecho', group: 'empuje', places: gym, shape: 'pecho', load: true, how: ['Acostado, pies firmes en el piso.', 'Baja el peso a los lados del pecho.', 'Empuja hacia arriba sin chocar.'], also: ['press de banca', 'press banca', 'press plano', 'pecho con mancuernas'] },
	{ id: 'hombros', name: 'Press de hombros', group: 'empuje', places: home, shape: 'hombros', load: true, how: ['Peso a la altura de los hombros.', 'Empuja hacia arriba sin arquear la espalda.', 'Baja despacio.'], also: ['press militar', 'hombros'] },
	{ id: 'fondos', name: 'Fondos en silla', group: 'empuje', places: any, shape: 'fondos', how: ['Manos en el borde de una silla firme.', 'Baja doblando los codos hacia atrás.', 'Sube sin encoger los hombros.'], also: ['fondos', 'fondos de triceps', 'dips'] },
	{ id: 'remo', name: 'Remo con peso', group: 'espalda', places: home, shape: 'remo', load: true, how: ['Inclínate con la espalda recta.', 'Lleva el codo hacia atrás, pegado al cuerpo.', 'Baja el peso sin soltarlo.'], also: ['remo', 'remo con mancuerna', 'remo con mancuernas', 'remo con barra'] },
	{ id: 'jalon', name: 'Jalón al pecho', group: 'espalda', places: gym, shape: 'jalon', load: true, how: ['Siéntate con el pecho alto.', 'Baja la barra hasta la clavícula.', 'Deja que suba despacio.'], also: ['jalon', 'polea al pecho', 'jalon dorsal'] },
	{ id: 'dominada', name: 'Dominadas', group: 'espalda', places: ['parque', 'gimnasio'], shape: 'dominada', how: ['Cuélgate con los hombros firmes.', 'Sube llevando el pecho a la barra.', 'Baja sin dejarte caer.'], also: ['dominada', 'barras', 'pull up', 'dominadas asistidas'] },
	{ id: 'brazo', name: 'Bíceps con peso', group: 'espalda', places: home, shape: 'brazo', load: true, how: ['Codos pegados al cuerpo.', 'Sube el peso sin balancearte.', 'Baja despacio.'], also: ['curl', 'curl de biceps', 'biceps'] },
	{ id: 'plancha', name: 'Plancha', group: 'centro', places: any, shape: 'plancha', timed: true, how: ['Antebrazos en el piso, bajo los hombros.', 'Cuerpo recto de la cabeza a los pies.', 'Aprieta el abdomen y respira.'], also: ['plank', 'plancha abdominal', 'plancha frontal'] },
	{ id: 'bicho', name: 'Bicho boca arriba', group: 'centro', places: home, shape: 'bicho', sides: true, how: ['Boca arriba, brazos y rodillas arriba.', 'Estira un brazo y la pierna contraria.', 'La espalda baja no se despega del piso.'], also: ['dead bug', 'bicho muerto'] },
	{ id: 'perro', name: 'Brazo y pierna contrarios', group: 'centro', places: home, shape: 'perro', sides: true, how: ['En cuatro apoyos, espalda recta.', 'Estira un brazo y la pierna contraria.', 'Vuelve sin girar la cadera.'], also: ['bird dog', 'perro de caza', 'superman en cuatro apoyos'] },
	{ id: 'abdomen', name: 'Abdominales cortos', group: 'centro', places: home, shape: 'abdomen', how: ['Boca arriba, rodillas dobladas.', 'Sube solo los hombros.', 'Baja sin tirar del cuello.'], also: ['abdominales', 'crunch', 'abdominal'] },
	{ id: 'caminar', name: 'Caminar', group: 'corazon', places: any, shape: 'caminar', timed: true, how: ['A un ritmo en que puedas hablar.', 'Hombros sueltos.', 'Mueve los brazos.'], also: ['caminata', 'caminadora', 'caminar rapido', 'trotar', 'trote', 'correr', 'bicicleta', 'eliptica'] },
	{ id: 'rodillas', name: 'Rodillas arriba', group: 'corazon', places: any, shape: 'rodillas', timed: true, how: ['Marcha en el sitio.', 'Sube las rodillas a la cadera.', 'Más despacio si pierdes el aire.'], also: ['skipping', 'marcha en el sitio', 'high knees'] },
	{ id: 'salto', name: 'Saltos abriendo', group: 'corazon', places: any, shape: 'salto', timed: true, how: ['Salta abriendo pies y brazos.', 'Cae suave, con las rodillas sueltas.', 'Sin saltar, da un paso a cada lado.'], also: ['jumping jacks', 'saltos de tijera', 'jumping jack', 'payaso'] },
	{ id: 'gato', name: 'Gato y vaca', group: 'movilidad', places: any, shape: 'gato', timed: true, how: ['En cuatro apoyos.', 'Redondea la espalda al soltar el aire.', 'Húndela despacio al tomarlo.'], also: ['cat cow', 'gato vaca'] },
	{ id: 'cadera', name: 'Estirar la cadera', group: 'movilidad', places: any, shape: 'cadera', timed: true, sides: true, how: ['Una rodilla en el piso.', 'Lleva la cadera adelante, sin arquearte.', 'Que tire, sin que duela.'], also: ['estiramiento de cadera', 'flexor de cadera'] },
	{ id: 'doblarse', name: 'Estirar la espalda', group: 'movilidad', places: any, shape: 'doblarse', timed: true, how: ['Sentado, piernas casi estiradas.', 'Alarga los brazos hacia los pies.', 'Suelta el aire y quédate ahí.'], also: ['estiramiento de espalda', 'estiramiento', 'estirar', 'estiramientos', 'isquiotibiales'] },
	{ id: 'respirar', name: 'Respirar', group: 'movilidad', places: any, shape: 'respirar', timed: true, how: ['Siéntate cómodo.', 'Toma aire contando cuatro.', 'Suéltalo contando seis.'], also: ['respiracion', 'meditar', 'meditacion'] }
];
const byId = new Map(moves.map((one) => [one.id, one]));
/** El que es, si es de aquí. */
export const moveOf = (id: string): Move | undefined => byId.get(id);
export const moveName = (id: string): string => byId.get(id)?.name ?? id;
/** El que alguien nombra, como lo nombre. */
export function moveNamed(name: string): Move | undefined {
	const asked = plain(name).replace(/[-_]/g, ' ').replace(/\s+/g, ' ');
	return byId.get(asked) ?? moves.find((one) => plain(one.name) === asked || one.also?.some((it) => plain(it) === asked));
}

/** Los minutos que ocupa algo así: cada serie, su descanso y un respiro para cambiar. */
export function minutes(steps: Pick<Step, 'sets' | 'reps' | 'secs' | 'rest' | 'move'>[]): number {
	let secs = 0;
	for (const one of steps) {
		const sides = byId.get(one.move)?.sides ? 2 : 1;
		secs += one.sets * (one.secs ?? (one.reps ?? 10) * 3.5) * sides + Math.max(0, one.sets - 1) * one.rest + 40;
	}
	return Math.max(1, Math.round(secs / 60));
}
