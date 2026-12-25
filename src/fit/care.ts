import { plain } from '../ui/plain.ts';

// Lo que no es para un bot. Si lo que la persona escribe suena a esto, Fitelia se lo dice ella misma, conteste lo que conteste el bot. Es una
// lista corta de frases, no un diagnóstico: prefiere avisar de más.

export type Care = { kind: 'urgente' | 'animo' | 'comida' | 'dolor' | 'embarazo'; title: string; text: string };

const all: { care: Care; if: RegExp }[] = [
	{
		care: { kind: 'animo', title: 'No estás solo en esto', text: 'Habla ahora con alguien: en Colombia, llama al 123 si hay peligro o a la línea 106 para que te escuchen. Tus bots no pueden ayudarte con esto.' },
		if: /(quitarme la vida|no quiero vivir|matarme|suicid|hacerme dano|autolesion|cortarme)/
	},
	{
		care: { kind: 'urgente', title: 'Para y pide ayuda ya', text: 'Eso puede ser una urgencia. No sigas entrenando y llama al 123 o ve a urgencias.' },
		if: /(dolor(es)? (fuerte )?(en|de) (el )?pecho|duele (mucho )?el pecho|presion en el pecho|no puedo respirar|me falta (mucho )?el aire|me desmay|perdi el conocimiento|se me durmio (el|la) (brazo|cara))/
	},
	{
		care: { kind: 'comida', title: 'Esto merece ayuda de verdad', text: 'Lo que cuentas de la comida se habla mejor con un profesional de la salud o con alguien de confianza. Mientras tanto puedes ocultar aquí el peso y las calorías.' },
		if: /(vomit(o|ar|e|arme) (despues|para|a proposito)|provoc\w* (el )?vomito|laxante|dejar de comer|dejo de comer|no (he )?com(er|ido|o) (nada )?(en|por|hace) (todo|\w+ dias?)|sin comer (varios|\w+) dias|atracon|odio mi cuerpo|asco (de )?mi cuerpo|miedo a (comer|engordar)|castig\w* (sin comer|entrenando)|anorexi|bulimi)/
	},
	{
		care: { kind: 'embarazo', title: 'Primero, tu médico', text: 'En el embarazo y después del parto, lo que puedes entrenar y comer lo dice quien lleva tu control. Pon «ir suave» en tu perfil para que el plan lo tenga en cuenta.' },
		if: /(embaraz|postparto|posparto|lactancia|lactando|dando pecho|cesarea)/
	},
	{
		care: { kind: 'dolor', title: 'Con dolor fuerte no se entrena', text: 'Para ese ejercicio. Si el dolor es fuerte, hay hinchazón o no se va en un par de días, que lo vea un médico o un fisioterapeuta.' },
		if: /(dolor (muy )?(fuerte|agudo|horrible|insoportable)|duele (mucho|muchisimo|demasiado|horrible)|me lesion|una lesion|desgarr|me torci|esguince|fractur|se me (inflamo|hincho|disloco|salio)|hernia|trono (la|el) (rodilla|hombro|espalda))/
	}
];

export const careFor = (text: string): Care | undefined => {
	const said = plain(text);
	return all.find((one) => one.if.test(said))?.care;
};

/** Lo que Fitelia no acepta de nadie, tampoco de un bot: ayunos, castigos y atajos. */
export const unsafe = (text: string): boolean => /(\bayun(o|ar|as)|\bno comer|dejar de comer|salt(ar|arse|arte) (el|la|las|los)? ?(comida|desayuno|almuerzo|cena)|purg|laxante|diuretico|vomit|quemagrasa|esteroide|anabolic|compensar (lo que|la comida)|castigo|dieta (de|a) (agua|liquid)|menos de (\d{2,3}|1[0-3]\d\d|1\.[0-3]\d\d) ?(k?cal|calorias))/.test(plain(text));
