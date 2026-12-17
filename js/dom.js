const SVG = "http://www.w3.org/2000/svg";
const DURACION_AVISO = 4000;

function armar(elemento, propiedades, hijos) {
  for (const [clave, valor] of Object.entries(propiedades)) {
    if (clave.startsWith("on")) elemento.addEventListener(clave.slice(2), valor);
    else if (valor === true) elemento.setAttribute(clave, "");
    else if (valor !== false && valor !== null && valor !== undefined) elemento.setAttribute(clave, valor);
  }
  elemento.append(...hijos.flat().filter((hijo) => hijo !== null && hijo !== undefined && hijo !== false));
  return elemento;
}

export const h = (etiqueta, propiedades = {}, ...hijos) => armar(document.createElement(etiqueta), propiedades, hijos);
export const s = (etiqueta, propiedades = {}, ...hijos) => armar(document.createElementNS(SVG, etiqueta), propiedades, hijos);

let temporizador;

export function avisar(texto) {
  const aviso = document.querySelector("#aviso");
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { aviso.hidden = true; }, DURACION_AVISO);
}

// Grupo de botones donde se elige una opción de la lista [valor, texto].
export function opciones(nombre, lista, elegida, alCambiar) {
  const opcion = ([valor, texto]) => h("label", {},
    h("input", { type: "radio", name: nombre, checked: valor === elegida, onchange: () => alCambiar(valor) }),
    h("span", {}, texto));
  return h("fieldset", { class: "opciones" }, h("legend", {}, nombre), h("div", {}, lista.map(opcion)));
}
