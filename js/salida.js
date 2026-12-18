// El mapa público no siempre empieza el hoyo en el tee que juegas: con la tarjeta se ubica ese tee.
import { aPlano, desdePlano, distancia } from "./geo.js";

const AJUSTE_MAXIMO = 200; // yd de diferencia con el mapa: más que eso, la tarjeta no calza con la línea

const largo = (linea) => linea.slice(1).reduce((suma, punto, i) => suma + distancia(linea[i], punto), 0);

// Punto en la recta de a hacia b, a una fracción t del camino (más de 1 la prolonga).
const entre = (a, b, t) => {
  const [x, y] = aPlano(a)(b);
  return desdePlano(a)([x * t, y * t]);
};

// El tee queda a `yardas` del final, medido por la línea de juego. `sigue` es el vértice desde el que continúa la línea.
function ubicarTee(linea, yardas) {
  let falta = yardas;
  for (let i = linea.length - 2; i >= 0; i -= 1) {
    const tramo = distancia(linea[i], linea[i + 1]);
    if (tramo > 0 && falta <= tramo) return { punto: entre(linea[i + 1], linea[i], falta / tramo), sigue: i + 1 };
    falta -= tramo;
  }
  const siguiente = linea.find((punto) => distancia(punto, linea[0]) > 0); // la dirección del primer tramo con largo
  return siguiente ? { punto: entre(siguiente, linea[0], 1 + falta / distancia(linea[0], siguiente)), sigue: 0 } : null;
}

// El hoyo con su línea partiendo en el tee de la tarjeta. Sin tarjeta, o si no calza, queda como está.
export function desdeTee(hoyo, yardas) {
  if (!yardas || hoyo.linea.length < 2 || Math.abs(yardas - largo(hoyo.linea)) > AJUSTE_MAXIMO) return hoyo;
  const tee = ubicarTee(hoyo.linea, yardas);
  if (!tee) return hoyo;
  const { punto, sigue } = tee;
  const recortar = (linea) => [punto, ...linea.slice(Math.min(sigue, linea.length - 1))];
  const alterno = hoyo.alterno && { ...hoyo.alterno, linea: recortar(hoyo.alterno.linea) };
  return { ...hoyo, linea: recortar(hoyo.linea), ...(alterno ? { alterno } : {}) };
}
