// Paneles que dependen de la posición: distancias al green, mapa y obstáculos.
import { h } from "./dom.js";
import { alGreen, obstaculosAdelante } from "./geo.js";
import { lectura, seguir } from "./gps.js";
import { mapaHoyo } from "./mapa.js";
import { paloSugerido } from "./vuelta.js";

const LEJOS_DEL_HOYO = 900;
const MAX_OBSTACULOS = 6;
const REVISAR_CADA = 5000;
const LADOS = { izq: "izquierda", der: "derecha", cruza: "cruza", detras: "detrás" };
const TIPOS = { agua: "Agua", bunker: "Bunker", cauce: "Quebrada" };

function panelDistancias(posicion, green, { texto, alerta, vigente }, palosPractica) {
  const { frente, centro, fondo } = alGreen(posicion, green);
  const cifra = (clase, nombre, valor) => h("div", { class: clase }, h("b", {}, `${Math.round(valor)}`), h("span", {}, nombre));
  const palo = vigente && palosPractica && paloSugerido(centro, palosPractica);
  return [
    h("div", { class: vigente ? "distancias" : "distancias dudosas" },
      cifra("menor", "frente", frente), cifra("mayor", "al centro", centro), cifra("menor", "fondo", fondo)),
    h("p", { class: alerta ? "gps alerta" : "gps" }, texto),
    ...(palo ? [h("p", { class: "sugerencia" }, `Práctica: ${palo}`)] : []),
  ];
}

function listaObstaculos(posicion, mapa) {
  const lista = obstaculosAdelante(posicion, mapa).slice(0, MAX_OBSTACULOS);
  if (!lista.length) return h("p", { class: "nota" }, "Sin bunkers ni agua por delante en el mapa.");
  const fila = (o) => h("tr", {}, h("td", {}, `${TIPOS[o.tipo]} ${LADOS[o.lado]}`), h("td", {}, `${Math.round(o.llegar)}`), h("td", {}, `${Math.round(o.pasar)}`));
  return h("table", { class: "obstaculos" },
    h("thead", {}, h("tr", {}, ["Por delante", "llegar", "pasar"].map((t) => h("th", { scope: "col" }, t)))),
    h("tbody", {}, lista.map(fila)));
}

// palosPractica es null salvo en modo práctica: sin él nunca se sugiere palo (Regla 4.3a).
export function panelGps(mapa, palosPractica) {
  const dibujo = mapaHoyo(mapa);
  const distancias = h("section", { "aria-label": "Distancias al green" });
  const obstaculos = h("section", { "aria-label": "Bunkers y agua" });
  let ultima = null;
  let motivo = "Buscando GPS.";

  const mostrar = () => {
    const posicion = ultima?.punto ?? mapa.linea[0];
    distancias.replaceChildren(...panelDistancias(posicion, mapa.green, lectura(ultima, motivo, Date.now()), palosPractica));
    obstaculos.replaceChildren(listaObstaculos(posicion, mapa));
    dibujo.mover(posicion);
  };
  const alMover = ({ punto, precision }) => {
    const lejos = alGreen(punto, mapa.green).centro > LEJOS_DEL_HOYO;
    ultima = lejos ? null : { punto, precision, hora: Date.now() };
    motivo = lejos ? "Estás lejos de este hoyo." : null;
    mostrar();
  };
  const alFallar = (mensaje) => {
    motivo = mensaje;
    mostrar();
  };
  mostrar();
  const dejarDeSeguir = seguir(alMover, alFallar);
  const reloj = setInterval(mostrar, REVISAR_CADA); // la edad de la lectura avanza aunque el GPS calle
  const detener = () => {
    clearInterval(reloj);
    dejarDeSeguir();
  };
  return { dibujo, distancias, obstaculos, detener };
}
