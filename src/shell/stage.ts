// Dónde está pintada la página de Fitelia: su caja, que lleva los rasgos por los que se guían los estilos, su sombra, y lo que va encima de
// todo. Desde dentro, `document` es el de botzcore: lo de aquí se busca aquí.
export const stage: { host?: HTMLElement; atop?: HTMLElement } = {};
export const rootNow = (): ShadowRoot | Document => stage.host?.shadowRoot ?? document;
export const atop = (): HTMLElement => stage.atop ?? document.body;
