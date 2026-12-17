import { avisar, h, opciones } from "./dom.js";
import { guardar, leer } from "./estado.js";
import { indiceValido, leerPerfil, PALOS, TEES, yardasValidas } from "./perfil.js";

const aTexto = (valor) => (valor === null || valor === undefined ? "" : `${valor}`.replace(".", ","));

// Campo numérico que acepta coma decimal. Si el valor no sirve, avisa y vuelve al anterior.
function campo(nombre, inicial, esValido, mensaje, alCambiar) {
  let previo = aTexto(inicial);
  const revisar = ({ target }) => {
    const texto = target.value.trim();
    const valor = texto === "" ? null : Number(texto.replace(",", "."));
    if (valor !== null && !esValido(valor)) {
      target.value = previo;
      avisar(mensaje);
      return;
    }
    previo = texto;
    alCambiar(valor);
  };
  return h("label", { class: "campo" }, h("span", {}, nombre), h("input", { type: "text", inputmode: "decimal", value: previo, onchange: revisar }));
}

function cargarPerfil(ir) {
  const entrada = h("textarea", { rows: 4, "aria-label": "Perfil preparado por el agente", placeholder: "Pega aquí el perfil que te dio el agente" });
  const cargar = () => {
    try {
      const { ajustes, notas } = leerPerfil(entrada.value);
      guardar("ajustes", ajustes);
      guardar("notas", { ...leer("notas"), ...notas });
      ir("ajustes");
      avisar("Perfil cargado.");
    } catch (error) {
      avisar(error.message);
    }
  };
  return h("section", { class: "perfil" }, h("h2", {}, "Cargar perfil"), entrada, h("button", { onclick: cargar }, "Cargar"));
}

export function ajustes({ ir }) {
  const actual = leer("ajustes");
  const cambiar = (cambio) => guardar("ajustes", { ...leer("ajustes"), ...cambio });
  const campoPalo = (palo) => campo(palo, actual.palos[palo], yardasValidas, "La distancia va de 20 a 400 yardas.",
    (yardas) => cambiar({ palos: { ...leer("ajustes").palos, [palo]: yardas } }));
  const vista = h("div", { class: "pagina" },
    h("header", { class: "cabecera" }, h("h1", {}, "Ajustes"), h("button", { class: "texto", onclick: () => ir("inicio") }, "Listo")),
    cargarPerfil(ir),
    campo("Índice", actual.indice, indiceValido, "El índice va de -10 a 54.", (indice) => cambiar({ indice })),
    opciones("Tee habitual", TEES.map((tee) => [tee, tee]), actual.tee, (tee) => cambiar({ tee })),
    h("h2", {}, "Distancia por palo, en yardas"),
    h("div", { class: "palos" }, PALOS.map(campoPalo)),
    h("p", { class: "nota" }, "Se guarda solo y queda únicamente en este teléfono."));
  return { vista };
}
