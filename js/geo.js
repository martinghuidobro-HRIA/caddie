// Distancias en yardas sobre coordenadas [latitud, longitud].
const METROS_POR_GRADO = 111195;
const YARDAS_POR_METRO = 1.09361;
const MARGEN_TRAS_GREEN = 15;

const radianes = (grados) => (grados * Math.PI) / 180;

// Este y norte, en yardas, respecto de un origen cercano.
export const aPlano = (origen) => ([lat, lon]) => [
  (lon - origen[1]) * METROS_POR_GRADO * Math.cos(radianes(origen[0])) * YARDAS_POR_METRO,
  (lat - origen[0]) * METROS_POR_GRADO * YARDAS_POR_METRO,
];

export const distancia = (a, b) => Math.hypot(...aPlano(a)(b));

// Lo inverso de aPlano: de yardas al este y al norte a coordenadas.
export const desdePlano = (origen) => ([x, y]) => [
  origen[0] + y / (METROS_POR_GRADO * YARDAS_POR_METRO),
  origen[1] + x / (METROS_POR_GRADO * Math.cos(radianes(origen[0])) * YARDAS_POR_METRO),
];

const tramos = (puntos) => puntos.slice(1).map((p, i) => [puntos[i], p]);

// Centro del área de una forma cerrada. No depende de cuántos vértices tenga cada lado.
export function centro(forma) {
  const [origen] = forma;
  const locales = forma.map(([lat, lon]) => [lat - origen[0], lon - origen[1]]);
  const suma = tramos(locales).reduce(([area, lat, lon], [[ax, ay], [bx, by]]) => {
    const cruz = ax * by - bx * ay;
    return [area + cruz, lat + (ax + bx) * cruz, lon + (ay + by) * cruz];
  }, [0, 0, 0]);
  return [origen[0] + suma[1] / (3 * suma[0]), origen[1] + suma[2] / (3 * suma[0])];
}

function contieneOrigen(puntos) {
  return tramos(puntos).reduce((dentro, [[ax, ay], [bx, by]]) => {
    const cruza = ay > 0 !== by > 0 && 0 < ((bx - ax) * -ay) / (by - ay) + ax;
    return cruza ? !dentro : dentro;
  }, false);
}

// Distancias desde el origen a los cruces de la forma con el rayo hacia (dx, dy), vector unitario.
function cruces(puntos, [dx, dy]) {
  return tramos(puntos).flatMap(([[ax, ay], [bx, by]]) => {
    const [ex, ey] = [bx - ax, by - ay];
    const det = ex * dy - ey * dx;
    if (det === 0) return [];
    const avance = (ex * ay - ey * ax) / det;
    const enTramo = (dx * ay - dy * ax) / det;
    return avance >= 0 && enTramo >= 0 && enTramo <= 1 ? [avance] : [];
  });
}

export function alGreen(posicion, green) {
  const plano = aPlano(posicion);
  const puntos = green.map(plano);
  const [cx, cy] = plano(centro(green));
  const alCentro = Math.hypot(cx, cy);
  const dentro = contieneOrigen(puntos);
  const cortes = alCentro > 0 ? cruces(puntos, [cx / alCentro, cy / alCentro]) : [];
  return {
    frente: dentro ? 0 : Math.min(alCentro, ...cortes),
    centro: alCentro,
    fondo: Math.max(alCentro, ...cortes),
    dentro,
  };
}

function aTramo([ax, ay], [bx, by]) {
  const [ex, ey] = [bx - ax, by - ay];
  const largo = ex * ex + ey * ey;
  const avance = largo ? Math.max(0, Math.min(1, -(ax * ex + ay * ey) / largo)) : 0;
  return Math.hypot(ax + avance * ex, ay + avance * ey);
}

export function aObstaculo(posicion, forma) {
  const puntos = forma.map(aPlano(posicion));
  return {
    llegar: contieneOrigen(puntos) ? 0 : Math.min(...tramos(puntos).map(([a, b]) => aTramo(a, b))),
    pasar: Math.max(...puntos.map((p) => Math.hypot(...p))),
  };
}

export function obstaculosAdelante(posicion, hoyo) {
  const green = centro(hoyo.green);
  const propia = distancia(posicion, green);
  const { fondo } = alGreen(posicion, hoyo.green);
  const todos = [
    ...hoyo.bunkers.map((o) => ({ ...o, tipo: "bunker" })),
    ...hoyo.agua.map((o) => ({ tipo: "agua", ...o })),
  ];
  return todos
    .map(({ tipo, lado, forma }) => ({ tipo, lado, ...aObstaculo(posicion, forma), falta: distancia(centro(forma), green) }))
    .filter((o) => o.falta < propia && o.llegar < fondo + MARGEN_TRAS_GREEN)
    .map((o) => (o.llegar > fondo ? { ...o, lado: "detras" } : o))
    .sort((a, b) => a.llegar - b.llegar);
}

// Convierte entre coordenadas y un lienzo de ancho x alto. El eje apunta hacia arriba y se encuadran las formas.
export function proyector(eje, formas, ancho, alto, margen) {
  const origen = eje[0];
  const plano = aPlano(origen);
  const [fx, fy] = plano(eje[eje.length - 1]);
  const largo = Math.hypot(fx, fy) || 1;
  const [ux, uy] = [fx / largo, fy / largo];
  const girar = ([x, y]) => [x * uy - y * ux, x * ux + y * uy];
  const puntos = formas.flat().map((p) => girar(plano(p)));
  const [xs, ys] = [puntos.map((p) => p[0]), puntos.map((p) => p[1])];
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const escala = Math.min((ancho - 2 * margen) / (maxX - minX || 1), (alto - 2 * margen) / (maxY - minY || 1));
  const [medioX, medioY] = [(minX + maxX) / 2, (minY + maxY) / 2];
  const aPantalla = (p) => {
    const [x, y] = girar(plano(p));
    return [ancho / 2 + (x - medioX) * escala, alto / 2 - (y - medioY) * escala];
  };
  const aMapa = ([sx, sy]) => {
    const x = (sx - ancho / 2) / escala + medioX;
    const y = (alto / 2 - sy) / escala + medioY;
    const [este, norte] = [x * uy + y * ux, -x * ux + y * uy];
    const porGrado = METROS_POR_GRADO * YARDAS_POR_METRO;
    return [origen[0] + norte / porGrado, origen[1] + este / (porGrado * Math.cos(radianes(origen[0])))];
  };
  return { aPantalla, aMapa };
}
