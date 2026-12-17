import { s } from "./dom.js";
import { centro, distancia, proyector } from "./geo.js";

const ANCHO = 360;
const ALTO = 460;
const MARGEN = 26;
const BORDE_TEXTO = 30;
const ACERCAR = 220;
const ALEJAR = 240;
const EJE_FIJO = 30;
const ENTORNO_GREEN = 60;

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

function dibujante(aPantalla) {
  const trazo = (puntos) => puntos.map((p) => aPantalla(p).map((n) => n.toFixed(1)).join(",")).join(" ");
  return {
    poligono: (clase) => (forma) => s("polygon", { class: clase, points: trazo(forma) }),
    circulo(punto, r, clase) {
      const [cx, cy] = aPantalla(punto);
      return s("circle", { cx, cy, r, class: clase });
    },
    linea(a, b) {
      const [[x1, y1], [x2, y2]] = [aPantalla(a), aPantalla(b)];
      return s("line", { x1, y1, x2, y2, class: "mira" });
    },
    texto(punto, valor, dy) {
      const [x, y] = aPantalla(punto);
      const posicion = { x: limitar(x, BORDE_TEXTO, ANCHO - BORDE_TEXTO), y: limitar(y + dy, BORDE_TEXTO, ALTO - 8) };
      return s("text", { ...posicion, class: "medida" }, `${Math.round(valor)}`);
    },
  };
}

// Punto del lienzo que se tocó, descontando las franjas que deja el SVG al ajustar su proporción.
function puntoTocado(evento, lienzo) {
  const caja = lienzo.getBoundingClientRect();
  const escala = Math.min(caja.width / ANCHO, caja.height / ALTO);
  const franjaX = (caja.width - ANCHO * escala) / 2;
  const franjaY = (caja.height - ALTO * escala) / 2;
  return [(evento.clientX - caja.left - franjaX) / escala, (evento.clientY - caja.top - franjaY) / escala];
}

// Todo el hoyo, o solo desde la posición hasta el green cuando queda cerca.
// Los dos umbrales evitan que el mapa salte con el ruido del GPS, y junto al green conserva la última orientación.
function encuadrador(hoyo, alGreen) {
  const bunkers = hoyo.bunkers.map(({ forma }) => forma);
  const obstaculos = [...bunkers, ...hoyo.agua.map(({ forma }) => forma)];
  const entorno = obstaculos.flat().filter((punto) => distancia(punto, alGreen) < ENTORNO_GREEN);
  let cerca = false;
  let eje = hoyo.linea;
  return (posicion) => {
    const falta = distancia(posicion, alGreen);
    cerca = falta < (cerca ? ALEJAR : ACERCAR);
    if (!cerca) return proyector(hoyo.linea, [hoyo.linea, hoyo.green, ...hoyo.calles, ...bunkers], ANCHO, ALTO, MARGEN);
    if (falta > EJE_FIJO) eje = [posicion, alGreen];
    return proyector(eje, [[posicion], hoyo.green, entorno], ANCHO, ALTO, MARGEN);
  };
}

// Hoyo con el jugador abajo y el green arriba. Al tocarlo mide desde la posición al punto y del punto al green.
export function mapaHoyo(hoyo) {
  const alGreen = centro(hoyo.green);
  const encuadrar = encuadrador(hoyo, alGreen);
  let posicion = hoyo.linea[0];
  let objetivo = null;
  let vista = null;

  const dibujar = () => {
    vista = encuadrar(posicion);
    const { poligono, circulo, linea, texto } = dibujante(vista.aPantalla);
    const medicion = objetivo
      ? [linea(posicion, objetivo), linea(objetivo, alGreen), circulo(objetivo, 13, "objetivo"),
        texto(objetivo, distancia(posicion, objetivo), 36), texto(objetivo, distancia(objetivo, alGreen), -22)]
      : [linea(posicion, alGreen)];
    lienzo.replaceChildren(
      ...hoyo.calles.map(poligono("calle")),
      ...hoyo.agua.map(({ forma }) => poligono("agua")(forma)),
      poligono("green")(hoyo.green),
      ...hoyo.bunkers.map(({ forma }) => poligono("bunker")(forma)),
      ...medicion, circulo(alGreen, 4, "bandera"), circulo(posicion, 8, "jugador"));
  };
  const tocar = (evento) => {
    objetivo = vista.aMapa(puntoTocado(evento, lienzo));
    dibujar();
  };
  const lienzo = s("svg", { viewBox: `0 0 ${ANCHO} ${ALTO}`, class: "mapa", role: "img", "aria-label": "Mapa del hoyo", onclick: tocar });
  dibujar();
  return {
    lienzo,
    mover(punto) { posicion = punto; dibujar(); },
    limpiar() { objetivo = null; dibujar(); },
  };
}
