// Perfil del jugador: índice, tee, distancia por palo y notas por hoyo.
export const PALOS = ["Driver", "Madera 3", "Híbrido", "Hierro 4", "Hierro 5", "Hierro 6", "Hierro 7", "Hierro 8", "Hierro 9", "PW", "50°", "56°", "60°"];
export const TEES = ["Negro", "Azul", "Blanco", "Dorado", "Rojo"];
export const LARGO_NOTA = 300;
const INDICE = [-10, 54];
const YARDAS = [20, 400];
const HOYO = /^[NESP]\d{1,2}$/;

const enRango = (valor, [minimo, maximo]) => Number.isFinite(valor) && valor >= minimo && valor <= maximo;
export const indiceValido = (valor) => enRango(valor, INDICE);
export const yardasValidas = (valor) => enRango(valor, YARDAS);

export const palosConDistancia = ({ palos }) => PALOS.filter((p) => palos[p]).map((p) => [p, palos[p]]).sort((a, b) => b[1] - a[1]);

// Lee el perfil que prepara el agente. Devuelve { ajustes, notas } o lanza un error que se puede mostrar.
export function leerPerfil(texto) {
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error("El texto no es un perfil válido. Cópialo completo.");
  }
  const { indice, tee } = datos ?? {};
  const palos = datos?.palos ?? {};
  const notas = datos?.notas ?? {};
  if (!indiceValido(indice)) throw new Error("El perfil no trae un índice válido.");
  if (!TEES.includes(tee)) throw new Error("El perfil no trae un tee válido.");
  const palosRaros = Object.entries(palos).filter(([palo, yardas]) => !PALOS.includes(palo) || !yardasValidas(yardas));
  if (palosRaros.length) throw new Error(`Distancia no válida: ${palosRaros.map(([palo]) => palo).join(", ")}.`);
  const notasRaras = Object.entries(notas).filter(([ref, nota]) => !HOYO.test(ref) || typeof nota !== "string" || nota.length > LARGO_NOTA);
  if (notasRaras.length) throw new Error(`Nota no válida: ${notasRaras.map(([ref]) => ref).join(", ")}.`);
  return { ajustes: { indice, tee, palos }, notas };
}
