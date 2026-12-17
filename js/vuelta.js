// Reglas de la vuelta: golpes recibidos, plan del hoyo y exportación para el agente.
const HOYOS_POR_NUEVE = 9;
const SLOPE_ESTANDAR = 113;
const DISTANCIA_DE_CHIP = 40;
const MARGEN_PALO_LARGO = 10;
export const NOMBRES_CHIP = { bien: "Bien", filo: "De filo", gordo: "Atrás", otro: "Otro" };

export const conSigno = (sobrePar) => (sobrePar === 0 ? "par" : `${sobrePar > 0 ? "+" : ""}${sobrePar}`);

export function handicapCancha(indice, tee, par) {
  if (indice === null || !tee) return null;
  return Math.round((indice * tee.slope) / SLOPE_ESTANDAR + tee.rating - par);
}

export function golpesEnHoyo(handicap, ventaja) {
  if (handicap === null || !ventaja) return null;
  const total = Math.max(0, handicap);
  return Math.floor(total / 18) + (ventaja <= total % 18 ? 1 : 0);
}

export const tomoGreen = ({ golpes, putts }, par) => golpes - putts <= par - 2;

export function ajustarHoyo(hoyo) {
  const tope = hoyo.golpes - 1;
  return { ...hoyo, putts: Math.min(hoyo.putts, tope), penalidades: Math.min(hoyo.penalidades, tope) };
}

export function paloPara(yardas, palos) {
  if (!palos.length || yardas < DISTANCIA_DE_CHIP) return null;
  return palos.reduce((mejor, palo) => (Math.abs(palo[1] - yardas) < Math.abs(mejor[1] - yardas) ? palo : mejor))[0];
}

// Para el modo práctica: sin driver, y nada si el green queda fuera de alcance.
export function paloSugerido(yardas, palos) {
  const desdeCalle = palos.filter(([palo]) => palo !== "Driver");
  if (!desdeCalle.length || yardas > desdeCalle[0][1] + MARGEN_PALO_LARGO) return null;
  return paloPara(yardas, desdeCalle);
}

const cierre = (quedan, palos) => `te quedan ${quedan}: ${paloPara(quedan, palos) ?? "chip"}`;

// Plan fijo, preparado con el largo de la tarjeta. No depende de dónde está la pelota.
export function planHoyo(yardas, par, palos) {
  if (!yardas || !palos.length) return null;
  if (par === 3) return paloPara(yardas, palos);
  const [[salida, alcance], segundo] = palos;
  const quedan = yardas - alcance;
  if (!segundo || quedan <= segundo[1] + MARGEN_PALO_LARGO) return `${salida} y ${cierre(Math.max(0, quedan), palos)}`;
  return `Tres golpes: ${salida}, ${segundo[0]} y ${cierre(quedan - segundo[1], palos)}`;
}

const jugados = (vuelta) => Object.keys(vuelta.hoyos).map(Number).sort((a, b) => a - b);

// Índices de la vuelta que corresponde exportar: los 18, o un solo nueve si el otro no se tocó.
function tramo(vuelta) {
  const indices = jugados(vuelta);
  const ida = indices.some((i) => i < HOYOS_POR_NUEVE);
  const regreso = indices.some((i) => i >= HOYOS_POR_NUEVE);
  const desde = regreso && !ida ? HOYOS_POR_NUEVE : 0;
  const cuantos = ida && regreso ? 2 * HOYOS_POR_NUEVE : HOYOS_POR_NUEVE;
  return Array.from({ length: cuantos }, (_, i) => desde + i);
}

export const faltantes = (vuelta) => tramo(vuelta).filter((i) => !vuelta.hoyos[i]).map((i) => i + 1);

const sumar = (lista, valor) => lista.reduce((total, x) => total + valor(x), 0);

export function resumen(vuelta, recorrido) {
  const indices = jugados(vuelta);
  const golpes = sumar(indices, (i) => vuelta.hoyos[i].golpes);
  return { jugados: indices.length, golpes, sobrePar: golpes - sumar(indices, (i) => recorrido.hoyos[i].par) };
}

export function exportar(vuelta, recorrido) {
  const faltan = faltantes(vuelta);
  if (faltan.length) throw new Error(`Faltan hoyos por anotar: ${faltan.join(", ")}`);
  const hoyos = tramo(vuelta).map((i) => ({ ...vuelta.hoyos[i], par: recorrido.hoyos[i].par }));
  const conCalle = hoyos.filter((h) => h.par > 3 && h.calle !== null);
  const tee = recorrido.tees[vuelta.tee];
  const cuentaParaIndice = hoyos.length === 2 * HOYOS_POR_NUEVE && !vuelta.practica;
  return {
    fecha: vuelta.fecha,
    cancha: recorrido.nombre,
    tee: vuelta.tee,
    hoyos: hoyos.length,
    par: sumar(hoyos, (h) => h.par),
    golpes: sumar(hoyos, (h) => h.golpes),
    putts: sumar(hoyos, (h) => h.putts),
    greens: hoyos.filter((h) => tomoGreen(h, h.par)).length,
    calles_acertadas: conCalle.filter((h) => h.calle).length,
    calles_posibles: conCalle.length,
    penalidades: sumar(hoyos, (h) => h.penalidades),
    chips: Object.fromEntries(Object.keys(NOMBRES_CHIP).map((tipo) => [tipo, hoyos.filter((h) => h.chip === tipo).length])),
    ...(cuentaParaIndice && tee ? { rating: tee.rating, slope: tee.slope, fuente_tarjeta: "federacion" } : {}),
    ...(vuelta.practica ? { notas: "Vuelta de práctica." } : {}),
    detalle: hoyos.map(({ par, golpes }) => ({ par, golpes })),
  };
}
