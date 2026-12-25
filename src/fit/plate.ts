import { plain } from '../ui/plain.ts';
import type { MealKind, Part } from './types.ts';

// Qué lleva un plato, por cómo se nombra. Solo para encender las casillas mientras se escribe: la persona las cambia si no es así.

const words: Record<Part, string> = {
	verdura: 'ensalada|verdura|verduras|lechuga|tomate|zanahoria|brocoli|espinaca|espinacas|pepino|cebolla|habichuela|habichuelas|coliflor|repollo|ahuyama|calabacin|pimenton|remolacha|guiso|hogao|vegetales|apio|champinones|berenjena|acelga|crema de verduras',
	proteina: 'huevo|huevos|pollo|carne|res|cerdo|pescado|atun|salmon|tilapia|mojarra|trucha|sardinas|frijol|frijoles|lenteja|lentejas|garbanzo|garbanzos|queso|cuajada|yogur|yogurt|kumis|leche|pavo|jamon|salchicha|chorizo|chicharron|tofu|mani|nueces|almendras|camarones|proteina|bistec|lomo|pechuga|molida|calentado|bandeja paisa|sancocho|ajiaco',
	harina: 'arroz|arepa|arepas|pan|papa|papas|yuca|platano|patacon|patacones|pasta|espagueti|avena|granola|cereal|galleta|galletas|empanada|empanadas|bunuelo|pandebono|almojabana|tostada|tostadas|tortilla|quinua|quinoa|maiz|mazorca|pizza|hamburguesa|sandwich|tamal|lasana|calentado|bandeja paisa|sancocho|ajiaco|torta|croissant|pancakes|wrap|burrito',
	fruta: 'fruta|frutas|banano|manzana|pera|naranja|mandarina|mango|papaya|pina|fresa|fresas|uva|uvas|guayaba|maracuya|lulo|mora|moras|kiwi|melon|sandia|granadilla|pitahaya|durazno|arandanos|aguacate|limonada|guanabana|zapote'
};
const seek = Object.entries(words).map(([part, all]) => [part as Part, new RegExp(`(^|[^a-z])(${all})($|[^a-z])`)] as const);
export const partsIn = (text: string): Part[] => {
	const said = plain(text);
	return seek.filter(([, one]) => one.test(said)).map(([part]) => part);
};
/** Qué comida es, por la hora. */
export const kindAt = (at = Date.now()): MealKind => {
	const hour = new Date(at).getHours();
	return hour >= 4 && hour < 10 ? 'desayuno' : hour >= 11 && hour < 15 ? 'almuerzo' : hour >= 18 && hour < 23 ? 'cena' : 'algo';
};
