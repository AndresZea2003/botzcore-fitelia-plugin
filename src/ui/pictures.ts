import type { Aim, Item, Level, MealKind, Part, Place } from '../fit/types.ts';
import { foodOf } from '../fit/foods.ts';
import { plain } from './plain.ts';

// Los dibujos de la comida y de lo que se lleva cada día (src/art, con su licencia al lado). Van dentro del plugin: no se pide nada fuera.
const all = import.meta.glob<string>('../art/*.webp', { eager: true, query: '?inline', import: 'default' });
export const art = (name: string): string => all[`../art/${name}.webp`];

/** Cada dibujo, con los alimentos (fit/foods.ts) a los que sirve. */
const shows: Record<string, string> = {
	huevo: 'huevo changua',
	arepa: 'arepa arepa-queso tortilla patacon almojabana',
	arroz: 'arroz arroz-chino quinua',
	pan: 'pan tostada',
	papa: 'papa pure yuca',
	fritas: 'papas-fritas papas-paquete',
	banano: 'platano banano',
	pasta: 'pasta lasana',
	tazon: 'avena cereal granola crema sopa',
	maiz: 'mazorca',
	pancakes: 'pancakes',
	croissant: 'croissant',
	galleta: 'galletas',
	pollo: 'pollo pechuga pollo-frito',
	carne: 'res molida cerdo',
	tocino: 'chicharron jamon',
	pescado: 'pescado salmon',
	lata: 'atun',
	camaron: 'camarones',
	frijol: 'frijoles lentejas garbanzos',
	queso: 'queso tofu',
	perro: 'salchicha chorizo perro',
	leche: 'leche yogur yogur-griego',
	brazo: 'proteina',
	mani: 'mani almendras crema-mani',
	ensalada: 'ensalada',
	brocoli: 'verduras',
	tomate: 'hogao',
	aguacate: 'aguacate',
	manzana: 'fruta manzana',
	pera: 'pera guayaba',
	naranja: 'naranja mandarina',
	mango: 'mango',
	melon: 'papaya',
	pina: 'pina',
	fresa: 'fresas',
	uvas: 'uvas',
	sandia: 'sandia',
	kiwi: 'kiwi',
	paella: 'arroz-pollo calentado',
	bandeja: 'bandeja',
	olla: 'sancocho ajiaco',
	tamal: 'tamal',
	pizza: 'pizza',
	hamburguesa: 'hamburguesa',
	sandwich: 'sandwich',
	wrap: 'wrap',
	sushi: 'sushi',
	empanada: 'empanada arepa-huevo',
	falafel: 'bunuelo',
	rosca: 'pandebono',
	torta: 'torta',
	helado: 'helado',
	chocolate: 'chocolatina',
	miel: 'mermelada azucar',
	mantequilla: 'mantequilla',
	oliva: 'aceite',
	cafe: 'tinto cafe-leche chocolate',
	te: 'aguapanela',
	jugo: 'jugo',
	vaso: 'batido gaseosa gaseosa-cero',
	cerveza: 'cerveza',
	vino: 'vino'
};
const byFood = new Map(Object.entries(shows).flatMap(([picture, foods]) => foods.split(' ').map((food) => [food, picture] as const)));
export const foodArt = (id: string): string => art(byFood.get(id) ?? 'cubiertos');
/** Los dibujos de una comida, de lo que más alimenta a lo que menos, sin repetir. */
export const mealArt = (items: Item[] = []): string[] => [
	...new Set(
		items
			.filter((one) => foodOf(one.food))
			.sort((a, b) => foodOf(b.food)!.kcal * b.n - foodOf(a.food)!.kcal * a.n)
			.map((one) => foodArt(one.food))
	)
];

/** El dibujo de un hábito, por cómo se llama. */
const habits: [RegExp, string][] = [
	[/camin|pasos|trot|corr|salir/, 'tenis'],
	[/estir|yoga|movil|fuerza|ejerci/, 'brazo'],
	[/agua|hidrat/, 'agua'],
	[/dorm|acost|sueno|pantalla|descans/, 'luna'],
	[/verdur|ensalad/, 'brocoli'],
	[/frut/, 'manzana'],
	[/prote/, 'huevo'],
	[/desayun|cafe/, 'cafe'],
	[/sol|aire|parque/, 'parque'],
	[/cocin|casa/, 'casa']
];
export const habitArt = (name: string): string => art(habits.find(([one]) => one.test(plain(name)))?.[1] ?? 'brote');
export const kindArt: Record<MealKind, string> = { desayuno: art('cafe'), almuerzo: art('bandeja'), cena: art('ensalada'), algo: art('manzana') };
export const partArt: Record<Part, string> = { verdura: art('brocoli'), proteina: art('huevo'), harina: art('arroz'), fruta: art('fresa') };
export const aimArt: Record<Aim, string> = { moverme: art('tenis'), energia: art('rayo'), fuerza: art('pesas'), musculo: art('brazo'), peso: art('manzana') };
export const placeArt: Record<Place, string> = { casa: art('casa'), parque: art('parque'), gimnasio: art('pesas') };
export const levelArt: Record<Level, string> = { empiezo: art('brote'), 'a-veces': art('tenis'), seguido: art('trofeo') };
