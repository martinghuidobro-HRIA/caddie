import { h, opciones } from "./dom.js";
import { guardar, hoy, leer, leerVuelta } from "./estado.js";
import { conSigno, handicapCancha, resumen } from "./vuelta.js";

const fechaCorta = (fecha) => fecha.split("-").reverse().join("/");

function botonCancha(recorrido, ajustes, empezar) {
  const golpes = handicapCancha(ajustes.indice, recorrido.tees[ajustes.tee], recorrido.par);
  const tee = `Tee ${ajustes.tee.toLowerCase()}`;
  return h("button", { class: "cancha", onclick: () => empezar(recorrido) },
    h("strong", {}, recorrido.corto), h("span", {}, golpes === null ? tee : `${tee}, recibes ${golpes}`));
}

function botonContinuar(vuelta, recorrido, ir) {
  const { jugados, sobrePar } = resumen(vuelta, recorrido);
  return h("button", { class: "principal continuar", onclick: () => ir("hoyo") },
    `Continuar en ${recorrido.corto}`,
    h("span", {}, jugados ? `${jugados} hoyos, ${conSigno(sobrePar)}` : "Sin hoyos anotados"));
}

function listaHistorial(historial, recorridoDe, ir) {
  const fila = (vuelta) => h("li", {}, h("button", { onclick: () => ir("final", vuelta) },
    `${fechaCorta(vuelta.fecha)}, ${recorridoDe(vuelta).corto}`, h("b", {}, `${resumen(vuelta, recorridoDe(vuelta)).golpes}`)));
  return h("section", {}, h("h2", {}, "Vueltas guardadas"), h("ul", { class: "historial" }, historial.map(fila)));
}

export function inicio({ datos, ir, vuelta: enCurso }) {
  const ajustes = leer("ajustes");
  const recorridoDe = (vuelta) => datos.recorridos.find((r) => r.id === vuelta.recorrido);
  const historial = leer("historial").filter(recorridoDe);
  let practica = false;

  const empezar = (recorrido) => {
    if (leerVuelta(datos.recorridos) && !window.confirm("Hay una vuelta sin terminar. ¿La descartas y empiezas otra?")) return;
    guardar("vuelta", { id: Date.now(), fecha: hoy(), recorrido: recorrido.id, tee: ajustes.tee, practica, actual: 0, hoyos: {} });
    ir("hoyo");
  };
  const vista = h("div", { class: "pagina" },
    h("header", { class: "cabecera" }, h("h1", {}, "Caddie"), h("button", { class: "texto", onclick: () => ir("ajustes") }, "Ajustes")),
    ajustes.indice === null && h("p", { class: "nota" }, "Carga tu perfil en Ajustes para ver tus golpes y el plan de cada hoyo."),
    enCurso && botonContinuar(enCurso, recorridoDe(enCurso), ir),
    h("h2", {}, "Nueva vuelta"),
    opciones("Tipo de vuelta", [[false, "Cuenta para índice"], [true, "Práctica"]], practica, (valor) => { practica = valor; }),
    h("p", { class: "nota" }, "En práctica sugiere un palo según dónde estás. Si la vuelta cuenta, las reglas no lo permiten y se oculta."),
    h("div", { class: "canchas" }, datos.recorridos.map((recorrido) => botonCancha(recorrido, ajustes, empezar))),
    historial.length > 0 && listaHistorial(historial, recorridoDe, ir),
    h("footer", {}, "Mapas: ", h("a", { href: "https://www.openstreetmap.org/copyright" }, datos.atribucion), ", licencia ODbL. Bunkers del Polo y otras correcciones: trazados sobre imágenes de Esri y Vantor."));
  return { vista };
}
