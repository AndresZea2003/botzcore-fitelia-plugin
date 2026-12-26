# botzcore-fitelia-plugin

Fitelia: rutinas, calorías y hábitos dentro de botzcore, con los bots de la persona como equipo. Es un plugin de botzcore como cualquier
otro: se añade por su enlace, se enciende, y tiene su página en `/plugin/fitelia`.

## Qué es de verdad

- **Rutinas y entreno.** Se arman, se cambian y se entrenan a pantalla completa, con series, peso y descanso. Si la página se cierra a
  medias, se sigue donde iba. Al acabar sin esfuerzo, ofrece subir un poco la próxima vez.
- **Calorías.** Al escribir «2 arepas con queso» se reconocen los alimentos de una lista propia (`src/fit/foods.ts`) y se suman, sin bot ni
  conexión. Son porciones caseras y valores aproximados; todo se puede corregir. Se pueden apagar, igual que el peso.
- **Cuánto comer al día** se estima con Mifflin-St Jeor y la actividad que se dice (`src/fit/sums.ts`), con un mínimo del que no baja.
- **Los bots.** Son los de la persona en botzcore, cada uno con una conversación llamada «Fitelia». Pueden proponer rutinas, comidas,
  hábitos y metas (`src/fit/pact.ts`); nada cambia hasta que se aprueba.
- **Chats, grupos y llamadas.** En un grupo contestan todos, o solo a quien se nombre con «@». En una llamada se habla con uno o con el
  grupo: lo que se dice llega al bot de verdad y queda escrito en el chat. Mientras se entrena, sabe por qué ejercicio se va. La voz y
  el oído son los del navegador (`src/ui/call.svelte.ts`); sin micrófono se puede escribir.
- **Notas de voz.** Con el campo vacío, el botón de enviar es un micrófono: se mantiene para grabar, a la izquierda cancela y hacia arriba
  bloquea (`src/ui/HoldNote.svelte`). El bot la oye y deja escrito lo que dice (`hearing` y `transcribed` en `src/fit/pact.ts`); hasta entonces
  no se puede mirar si es algo para un profesional.
- **Buscar actualización**, en Perfil: pone la versión nueva sin reinstalar (`src/shell/renew.svelte.ts`).
- **La pantalla de un bot**, junto a su chat, para mirarla, tomar el control y devolverla. Un bot no tiene navegador hasta que la persona se lo
  activa: si lo necesita, lo pide en el chat (`wantsScreen` en `src/fit/pact.ts`) y ahí mismo se le da. Está en la máquina en que contesta
  (`machineOf` en `src/shell/heart.svelte.ts`).
- **Lo que ya da botzcore, se usa.** Las conversaciones las lleva el motor de `/client.js` (`src/shell/heart.svelte.ts` solo guarda lo último que
  se supo, para leerlo sin conexión); lo que se está escribiendo y sus archivos, `Drafting` de `@botzcore/ui`, que lo deja en botzcore; «Volver a
  intentar» es su `chat.retry`; y a qué se dedica un bot es su descripción allí (`src/fit/profiles.svelte.ts`), que leen otros bots y por eso nunca
  lleva datos de salud. Lo propio (llamadas, lanzar a los bots, lista de @, pantalla de un bot, nota de voz) es lo que botzcore no comparte todavía.
- **Tareas programadas.** Son las de la agenda de botzcore (`src/fit/agenda.svelte.ts`): lo que se programa aquí queda allí, lo de allí se ve aquí, y
  se hacen con Fitelia cerrada si está encendida la máquina que guarda los datos. No se guarda copia. «Lunes a viernes» son allí cinco trabajos,
  uno por día, que aquí se juntan (`src/fit/plans.ts`). Lo que vigila, sigue una charla o le escribe a otro bot solo se ve en botzcore. Lo que
  contesta llega a su chat. Para hacerlas sin Fitelia, el bot tiene una memoria suya con lo imprescindible de su oficio, nunca el peso
  (`src/fit/note.ts`); se renueva sola y se quita cuando no queda nada programado. Donde botzcore no puede llevarlas, las hace Fitelia mientras
  está abierta (`src/fit/jobs.ts`), y lo dice; en cuanto puede, pasan allí una sola vez. Es lo que pasa hoy en toda app que no se abre desde
  botzcore.com: su agenda contesta siempre `missing` (en el arnés, `sessionStorage.agenda = 'missing'`).
- **Los datos.** Se guardan con `kit.kept`, en la máquina que tiene los de botzcore. El entreno a medias, en el navegador.
- **Diarios.** Cada entorno de botzcore es un diario, con sus propios datos, bots y gente: para llevar aparte lo de otra persona. Se cambia y
  se crea desde su nombre, arriba, donde también se dice quién más lo ve (`src/ui/PlaceMenu.svelte`). Como en cuál se está es de todo el
  navegador, nada se lee ni se guarda sin comprobar que sigue siendo el mismo (`src/shell/places.svelte.ts`), y lo que quede sin guardar y el
  entreno a medias van separados por diario (`src/fit/drafts.ts`). Al pasar a otro se mira que allí esté Fitelia (`src/shell/move.svelte.ts`).

## Cómo se ve

Papel casi blanco y tarjetas grandes y redondas. El amarillo es la energía y lo que se pulsa; el verde, lo que ya se hizo. El día es un
amanecer: el sol sube por su arco según lo comido (`src/ui/Dawn.svelte`), con las proteínas, los carbohidratos y las grasas debajo, siempre
aproximados. La comida se ve en miniaturas (`src/ui/pictures.ts`) y los ejercicios los hace un muñeco (`src/ui/Figure.svelte`). Los colores
están en `src/css/sol.css`; en Perfil se puede cambiar a la temática `botzcore`, y a claro u oscuro.

Las miniaturas de `src/art` son de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), de Microsoft, con licencia MIT (`src/art/LICENCIA.md`).

## Con cuidado

No diagnostica. No hay calorías ni peso para menores de 18 ni para quien pide ir suave; no se aceptan metas de peso por debajo de lo
saludable; ante un dolor fuerte, un embarazo o una mala relación con la comida se remite a un profesional (`src/fit/care.ts`).

## Qué no hace

No se conecta a relojes ni a otras apps, no lee códigos de barras, no saca calorías de una foto por su cuenta (se le puede mandar a un bot) y, con la página cerrada, solo avisa de lo programado, por botzcore.

## Trabajar en ella

```
bun install
bun run build && bun run arnes   # http://127.0.0.1:5195/plugin/fitelia?datos=ejemplo, con un botzcore de mentira (sus modos, en arnes/servir.ts)
bun run dev                      # el enlace que se añade en un botzcore local
bun run check                    # tipos, pruebas, compilación y plugin.json
bun run pack                     # lo que se publica, en dist/
```

botzcore manda `ui.js` entero cada vez que se abre, así que va comprimido dentro de sí mismo (`scripts/ligero.ts`): 1,2 MB en vez de 3,6. Con
`SUELTO=1 bun run build` sale sin comprimir, para depurar. Con `?datos=mucho` el arnés pone dos años de datos: es donde se nota si algo recorre
el historial entero (`lately` en `src/fit/progress.ts` aparta los últimos dos meses).

El nombre que se lee está solo en `plugin.json` (`name`). El `id` da la dirección y es por lo que botzcore guarda los datos: cambiarlo
después de publicar es empezar de cero.
