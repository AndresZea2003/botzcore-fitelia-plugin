import { plain } from '../ui/plain.ts';
import type { Item, Meal, Part } from './types.ts';

// Alimentos corrientes con sus calorías, su proteína, sus carbohidratos y sus grasas por porción, para llevar la cuenta sin bot y sin conexión. Son valores aproximados y
// redondeados de una porción casera: sirven para hacerse una idea, no para pesar gramos, y así se dice en la app. La persona cambia el
// total si sabe el de verdad.

export type Food = { id: string; name: string; unit: string; kcal: number; protein: number; carbs: number; fat: number; parts: Part[]; also: string[] };
/** Los gramos de carbohidratos de una porción. La grasa es lo que falta para llegar a las calorías: nueve por gramo. */
const carbs: Record<string, number> = Object.fromEntries(
	(
		'arroz 45|arepa 40|arepa-queso 38|arepa-huevo 34|pan 14|tostada 14|papa 29|papas-fritas 41|pure 35|yuca 55|platano 46|patacon 24|pasta 43|avena 33|cereal 33|granola 35|quinua 39|mazorca 22|tortilla 24|pancakes 35|croissant 31|galletas 22|' +
		'huevo 1|pollo-frito 11|camarones 1|frijoles 40|lentejas 38|garbanzos 44|tofu 3|salchicha 2|chorizo 2|jamon 1|queso 1|leche 12|yogur 20|yogur-griego 8|proteina 3|mani 6|almendras 6|crema-mani 4|' +
		'ensalada 6|verduras 10|hogao 3|aguacate 9|fruta 19|banano 27|manzana 25|pera 26|naranja 16|mandarina 11|mango 24|papaya 15|pina 21|fresas 12|uvas 27|sandia 11|guayaba 8|kiwi 10|' +
		'arroz-pollo 58|arroz-chino 80|bandeja 115|sancocho 60|ajiaco 58|calentado 68|tamal 52|changua 12|sopa 22|crema 22|lasana 36|pizza 35|hamburguesa 42|perro 44|sandwich 36|wrap 52|sushi 58|' +
		'empanada 23|bunuelo 26|pandebono 25|almojabana 27|papas-paquete 15|torta 48|helado 16|chocolatina 17|mermelada 13|azucar 4|' +
		'tinto 1|cafe-leche 8|chocolate 26|aguapanela 23|jugo 26|batido 34|gaseosa 35|cerveza 13|vino 4'
	)
		.split('|')
		.map((one) => one.split(' '))
		.map(([id, grams]) => [id, Number(grams)])
);
/** Lo que les falta para sus calorías no es grasa: es alcohol. */
const spirits = ['cerveza', 'vino'];
const f = (id: string, name: string, unit: string, kcal: number, protein: number, parts: string, also = ''): Food => ({
	id,
	name,
	unit,
	kcal,
	protein,
	carbs: carbs[id] ?? 0,
	fat: spirits.includes(id) ? 0 : Math.max(0, Math.round((kcal - 4 * protein - 4 * (carbs[id] ?? 0)) / 9)),
	parts: [...parts].map((one) => ({ v: 'verdura', p: 'proteina', h: 'harina', f: 'fruta' })[one] as Part),
	also: [plain(name), ...(also ? also.split('|') : [])]
});

export const foods: readonly Food[] = [
	// Harinas.
	f('arroz', 'Arroz', 'taza', 205, 4, 'h', 'arroz blanco|arroz integral'),
	f('arepa', 'Arepa', 'unidad', 200, 4, 'h', 'arepas'),
	f('arepa-queso', 'Arepa con queso', 'unidad', 330, 11, 'hp', 'arepa de queso|arepas de queso|arepas con queso|arepa rellena de queso'),
	f('arepa-huevo', 'Arepa de huevo', 'unidad', 350, 11, 'hp', 'arepas de huevo'),
	f('pan', 'Pan', 'tajada', 80, 3, 'h', 'panes|pan integral|pan tajado|tajada de pan|tajadas de pan'),
	f('tostada', 'Tostada', 'unidad', 75, 2, 'h', 'tostadas'),
	f('papa', 'Papa cocida', 'unidad', 130, 3, 'h', 'papa|papas|papas cocidas|papa criolla|papas criollas|papa salada'),
	f('papas-fritas', 'Papas fritas', 'porción', 320, 4, 'h', 'papas a la francesa|papa a la francesa|papa frita|francesa'),
	f('pure', 'Puré de papa', 'taza', 230, 4, 'h', 'pure'),
	f('yuca', 'Yuca', 'porción', 240, 2, 'h', 'yuca cocida|yuca frita'),
	f('platano', 'Plátano maduro', 'porción', 220, 1, 'h', 'platano|platano frito|tajadas de maduro|tajadas|maduro|maduros'),
	f('patacon', 'Patacón', 'unidad', 150, 1, 'h', 'patacones'),
	f('pasta', 'Pasta', 'taza', 220, 8, 'h', 'espagueti|espaguetis|pastas|fideos|macarrones'),
	f('avena', 'Avena', 'taza', 220, 9, 'h', 'avena con leche|avena en hojuelas'),
	f('cereal', 'Cereal', 'taza', 150, 3, 'h', 'cereales|corn flakes'),
	f('granola', 'Granola', '0,5 taza', 230, 5, 'h'),
	f('quinua', 'Quinua', 'taza', 220, 8, 'h', 'quinoa'),
	f('mazorca', 'Mazorca', 'unidad', 110, 4, 'h', 'maiz|choclo'),
	f('tortilla', 'Tortilla de harina', 'unidad', 140, 4, 'h', 'tortilla|tortillas'),
	f('pancakes', 'Pancakes', 'par', 230, 6, 'h', 'pancake|panqueques|hot cakes'),
	f('croissant', 'Croissant', 'unidad', 270, 5, 'h'),
	f('galletas', 'Galletas', 'paquete', 150, 2, 'h', 'galleta'),
	// Proteínas.
	f('huevo', 'Huevo', 'unidad', 80, 6, 'p', 'huevos|huevo cocido|huevos cocidos|huevo frito|huevos fritos|huevos pericos|huevos revueltos|huevo revuelto|omelette'),
	f('pollo', 'Pollo', 'porción', 230, 30, 'p', 'muslo|muslo de pollo|pollo asado'),
	f('pechuga', 'Pechuga de pollo', 'porción', 200, 36, 'p', 'pechuga|pechuga a la plancha|pechuga asada'),
	f('pollo-frito', 'Pollo frito', 'presa', 320, 24, 'p', 'pollo broaster|pollo apanado|alitas'),
	f('res', 'Carne de res', 'porción', 270, 31, 'p', 'carne|res|bistec|lomo|carne asada|carne desmechada|sobrebarriga|churrasco'),
	f('molida', 'Carne molida', 'porción', 290, 29, 'p', 'molida|albondigas'),
	f('cerdo', 'Cerdo', 'porción', 290, 30, 'p', 'lomo de cerdo|chuleta|chuleta de cerdo'),
	f('chicharron', 'Chicharrón', 'porción', 400, 20, 'p', 'chicharrones|tocino'),
	f('pescado', 'Pescado', 'porción', 170, 28, 'p', 'tilapia|mojarra|trucha|bagre|merluza|filete de pescado'),
	f('salmon', 'Salmón', 'porción', 240, 26, 'p'),
	f('atun', 'Atún', 'lata', 120, 26, 'p', 'lata de atun|atun en agua|sardinas'),
	f('camarones', 'Camarones', 'porción', 110, 23, 'p', 'camaron'),
	f('frijoles', 'Frijoles', 'taza', 230, 15, 'p', 'frijol|frisoles'),
	f('lentejas', 'Lentejas', 'taza', 230, 18, 'p', 'lenteja|sopa de lentejas'),
	f('garbanzos', 'Garbanzos', 'taza', 270, 14, 'p', 'garbanzo'),
	f('tofu', 'Tofu', 'porción', 110, 12, 'p'),
	f('salchicha', 'Salchicha', 'unidad', 150, 6, 'p', 'salchichas'),
	f('chorizo', 'Chorizo', 'unidad', 270, 13, 'p', 'chorizos|longaniza|morcilla'),
	f('jamon', 'Jamón', 'par de tajadas', 60, 9, 'p'),
	f('queso', 'Queso', 'tajada', 80, 5, 'p', 'queso campesino|quesito|queso costeno|cuajada|tajada de queso'),
	f('leche', 'Leche', 'vaso', 150, 8, 'p', 'vaso de leche|leche deslactosada'),
	f('yogur', 'Yogur', 'vaso', 150, 7, 'p', 'yogurt|kumis|yogures'),
	f('yogur-griego', 'Yogur griego', 'vaso', 130, 15, 'p', 'yogurt griego'),
	f('proteina', 'Proteína en polvo', 'medida', 120, 24, 'p', 'proteina|batido de proteina|whey|scoop de proteina'),
	f('mani', 'Maní', 'puñado', 170, 7, 'p', 'cacahuates'),
	f('almendras', 'Almendras', 'puñado', 165, 6, 'p', 'nueces|frutos secos|maranones|mix de nueces'),
	f('crema-mani', 'Mantequilla de maní', 'cucharada', 95, 4, 'p', 'crema de mani'),
	// Verduras y frutas.
	f('ensalada', 'Ensalada', 'plato', 45, 2, 'v', 'ensalada verde|lechuga|tomate|lechuga y tomate|pepino|repollo'),
	f('verduras', 'Verduras', 'taza', 55, 3, 'v', 'verdura|verduras salteadas|vegetales|brocoli|zanahoria|habichuela|habichuelas|espinaca|espinacas|coliflor|calabacin|champinones|berenjena|ahuyama|remolacha'),
	f('hogao', 'Hogao', 'cucharada', 25, 0, 'v', 'guiso'),
	f('aguacate', 'Aguacate', 'mitad', 160, 2, 'f', 'aguacates|guacamole'),
	f('fruta', 'Fruta', 'porción', 80, 1, 'f', 'frutas|fruta picada|ensalada de frutas|melon|guanabana|lulo|maracuya|mora|moras|arandanos|durazno|pitahaya|granadilla'),
	f('banano', 'Banano', 'unidad', 105, 1, 'f', 'bananos|guineo'),
	f('manzana', 'Manzana', 'unidad', 95, 0, 'f', 'manzanas'),
	f('pera', 'Pera', 'unidad', 100, 1, 'f', 'peras'),
	f('naranja', 'Naranja', 'unidad', 65, 1, 'f', 'naranjas'),
	f('mandarina', 'Mandarina', 'unidad', 45, 1, 'f', 'mandarinas'),
	f('mango', 'Mango', 'taza', 100, 1, 'f', 'mangos'),
	f('papaya', 'Papaya', 'taza', 60, 1, 'f'),
	f('pina', 'Piña', 'taza', 80, 1, 'f'),
	f('fresas', 'Fresas', 'taza', 50, 1, 'f', 'fresa'),
	f('uvas', 'Uvas', 'taza', 105, 1, 'f', 'uva'),
	f('sandia', 'Sandía', 'taza', 45, 1, 'f', 'patilla'),
	f('guayaba', 'Guayaba', 'unidad', 40, 1, 'f', 'guayabas'),
	f('kiwi', 'Kiwi', 'unidad', 45, 1, 'f', 'kiwis'),
	// Platos enteros.
	f('arroz-pollo', 'Arroz con pollo', 'plato', 480, 28, 'hp'),
	f('arroz-chino', 'Arroz chino', 'plato', 620, 24, 'hp'),
	f('bandeja', 'Bandeja paisa', 'plato', 1250, 55, 'hp'),
	f('sancocho', 'Sancocho', 'plato', 520, 32, 'hp'),
	f('ajiaco', 'Ajiaco', 'plato', 500, 30, 'hp'),
	f('calentado', 'Calentado', 'plato', 520, 20, 'hp'),
	f('tamal', 'Tamal', 'unidad', 480, 20, 'hp', 'tamales'),
	f('changua', 'Changua', 'plato', 230, 14, 'p'),
	f('sopa', 'Sopa', 'plato', 180, 8, 'v', 'caldo|sopa de verduras|caldo de costilla|consome'),
	f('crema', 'Crema de verduras', 'plato', 200, 5, 'v', 'crema de ahuyama|crema de tomate'),
	f('lasana', 'Lasaña', 'porción', 420, 24, 'hp'),
	f('pizza', 'Pizza', 'porción', 290, 12, 'hp', 'pizzas|pedazo de pizza'),
	f('hamburguesa', 'Hamburguesa', 'unidad', 550, 28, 'hp', 'hamburguesas'),
	f('perro', 'Perro caliente', 'unidad', 480, 16, 'hp', 'hot dog|perros calientes'),
	f('sandwich', 'Sándwich', 'unidad', 330, 17, 'hp', 'sanduche|sandwiches'),
	f('wrap', 'Wrap o burrito', 'unidad', 480, 22, 'hp', 'wrap|burrito|shawarma'),
	f('sushi', 'Sushi', '8 piezas', 330, 12, 'hp', 'rollo de sushi'),
	// Antojos.
	f('empanada', 'Empanada', 'unidad', 230, 7, 'hp', 'empanadas'),
	f('bunuelo', 'Buñuelo', 'unidad', 240, 7, 'h', 'bunuelos'),
	f('pandebono', 'Pandebono', 'unidad', 190, 6, 'h', 'pandebonos|pandeyuca|pan de yuca'),
	f('almojabana', 'Almojábana', 'unidad', 210, 8, 'h', 'almojabanas'),
	f('papas-paquete', 'Papas de paquete', 'paquete', 160, 2, 'h', 'paquete de papas|chitos'),
	f('torta', 'Torta', 'porción', 350, 4, 'h', 'ponque|pastel|brownie|postre'),
	f('helado', 'Helado', 'bola', 140, 2, '', 'helados|paleta'),
	f('chocolatina', 'Chocolatina', 'unidad', 160, 2, '', 'chocolate negro|chocolatinas'),
	f('mermelada', 'Mermelada', 'cucharada', 50, 0, '', 'arequipe|miel'),
	f('mantequilla', 'Mantequilla', 'cucharada', 100, 0, '', 'margarina|mayonesa|crema de leche'),
	f('aceite', 'Aceite', 'cucharada', 120, 0, '', 'aceite de oliva'),
	f('azucar', 'Azúcar', 'cucharadita', 16, 0, ''),
	// Bebidas.
	f('tinto', 'Tinto', 'taza', 5, 0, '', 'cafe|cafe negro|te|aromatica'),
	f('cafe-leche', 'Café con leche', 'taza', 90, 5, '', 'capuchino|latte|perico'),
	f('chocolate', 'Chocolate caliente', 'taza', 200, 8, '', 'chocolate|chocolate con leche|milo'),
	f('aguapanela', 'Aguapanela', 'taza', 90, 0, '', 'agua de panela|panela'),
	f('jugo', 'Jugo natural', 'vaso', 110, 1, 'f', 'jugo|jugo de naranja|jugo de mora|jugo de lulo|jugo de mango|jugo de maracuya|jugo de guayaba|limonada'),
	f('batido', 'Batido con leche', 'vaso', 230, 9, 'fp', 'batido|malteada|jugo en leche|sorbete'),
	f('gaseosa', 'Gaseosa', 'vaso', 140, 0, '', 'refresco|jugo de caja|bebida energizante'),
	f('gaseosa-cero', 'Gaseosa sin azúcar', 'vaso', 0, 0, '', 'gaseosa cero|gaseosa zero|gaseosa light|gaseosa dieta'),
	f('cerveza', 'Cerveza', 'unidad', 150, 1, '', 'cervezas|pola'),
	f('vino', 'Vino', 'copa', 125, 0, '', 'copa de vino|aguardiente|ron')
];
const byId = new Map(foods.map((one) => [one.id, one]));
export const foodOf = (id: string): Food | undefined => byId.get(id);

// Los nombres más largos primero: «arroz con pollo» antes que «arroz».
const names = foods.flatMap((food) => food.also.map((name) => ({ name, food }))).sort((a, b) => b.name.length - a.name.length);
const seek = new RegExp(`(?<![a-z])(${names.map((one) => one.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z])`, 'g');
const named = new Map(names.toReversed().map((one) => [one.name, one.food]));
const counts: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, medio: 0.5, media: 0.5, doble: 2 };
export const mostPortions = 12;

/** Los alimentos que nombra un texto, con cuántas porciones: «2 arepas con huevo» son dos arepas y un huevo. */
export function foodsIn(text: string): Item[] {
	// Lo que va «sin» algo no lo lleva; el nombre propio «sin azúcar» de las gaseosas se mira antes.
	const said = plain(text).replace(/gaseosas? sin azucar/g, 'gaseosa cero').replace(/\bsin (el |la |los |las )?[a-z]+/g, ' ; ');
	const out: Item[] = [];
	let from = 0;
	for (const hit of said.matchAll(seek)) {
		const food = named.get(hit[1])!;
		// La cantidad va justo antes, quizá con la medida: «2 tazas de», «media porción de».
		const before = said.slice(from, hit.index);
		const count = before.match(/(?:^|[^a-z\d])(\d+(?:[.,]\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|medio|media|doble) *(?:(?:tazas?|vasos?|platos?|porcion(?:es)?|unidad(?:es)?|cucharadas?|cucharaditas?|punados?|latas?|presas?|copas?|bolas?|paquetes?|pedazos?|rebanadas?|tajadas?)(?: de)? *)?$/)?.[1];
		const n = count ? (counts[count] ?? Number(count.replace(',', '.'))) : 1;
		from = hit.index + hit[0].length;
		const had = out.find((one) => one.food === food.id);
		const many = Math.min(mostPortions, n || 1);
		if (had) had.n = Math.min(mostPortions, had.n + many);
		else out.push({ food: food.id, n: many });
	}
	return out;
}
/** Lo que suman, redondeado: es una idea, no una medida. */
export function countOf(items: Item[]): { kcal: number; protein: number; carbs: number; fat: number } {
	let [kcal, protein, carbs, fat] = [0, 0, 0, 0];
	for (const one of items) {
		const food = byId.get(one.food);
		if (food) [kcal, protein, carbs, fat] = [kcal + food.kcal * one.n, protein + food.protein * one.n, carbs + food.carbs * one.n, fat + food.fat * one.n];
	}
	return { kcal: Math.round(kcal / 5) * 5, protein: Math.round(protein), carbs: Math.round(carbs), fat: Math.round(fat) };
}
/** Los carbohidratos y las grasas de una comida: los que trae escritos o, si no, los de sus alimentos. */
export function restOf(meal: Pick<Meal, 'carbs' | 'fat' | 'items'>): { carbs: number; fat: number } {
	const sum = countOf(meal.items ?? []);
	return { carbs: meal.carbs ?? sum.carbs, fat: meal.fat ?? sum.fat };
}
/** Buscar uno por su nombre. */
export function foodsNamed(asked: string, many = 8): Food[] {
	const said = plain(asked).trim();
	if (!said) return [];
	const rank = (food: Food) => Math.min(...food.also.map((name) => (name === said ? 0 : name.startsWith(said) ? 1 : name.split(' ').some((word) => word.startsWith(said)) ? 2 : 9)));
	return foods.map((food) => ({ food, at: rank(food) })).filter((one) => one.at < 9).sort((a, b) => a.at - b.at).slice(0, many).map((one) => one.food);
}

/** «2 tazas», «0,5 taza», «1 unidad»: la medida, según cuántas. */
export const unitFor = (unit: string, n: number) => (n <= 1 ? unit : unit.replace(/^\S+/, (one) => (one.endsWith('ón') ? `${one.slice(0, -2)}ones` : /[aeiouáéó]$/.test(one) ? `${one}s` : `${one}es`)));
