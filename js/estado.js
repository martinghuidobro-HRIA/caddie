// Todo queda en el teléfono.
const CLAVES = { ajustes: "golf.ajustes", vuelta: "golf.vuelta", historial: "golf.historial", notas: "golf.notas", greens: "golf.greens" };
const INICIALES = { ajustes: { indice: null, tee: "Azul", palos: {} }, vuelta: null, historial: [], notas: {}, greens: {} };

// Lo que no se puede leer se aparta en vez de perderlo.
const apartar = (nombre, texto) => localStorage.setItem(`${CLAVES[nombre]}.ilegible.${Date.now()}`, texto);

export function leer(nombre) {
  const texto = localStorage.getItem(CLAVES[nombre]);
  if (texto === null) return INICIALES[nombre];
  try {
    return JSON.parse(texto) ?? INICIALES[nombre];
  } catch {
    apartar(nombre, texto);
    return INICIALES[nombre];
  }
}

// Lanza un error si el teléfono no tiene espacio.
export function guardar(nombre, valor) {
  localStorage.setItem(CLAVES[nombre], JSON.stringify(valor));
}

function esVuelta(vuelta, recorridos) {
  const recorrido = recorridos.find((r) => r.id === vuelta.recorrido);
  return Boolean(recorrido && recorrido.hoyos[vuelta.actual] && vuelta.hoyos && typeof vuelta.hoyos === "object");
}

export function leerVuelta(recorridos) {
  const vuelta = leer("vuelta");
  if (vuelta === null) return null;
  if (esVuelta(vuelta, recorridos)) return vuelta;
  apartar("vuelta", JSON.stringify(vuelta));
  guardar("vuelta", null);
  return null;
}

// La app puede estar abierta en dos ventanas: solo se toca la vuelta si sigue siendo la misma. Si no, devuelve null.
export function actualizarVuelta(id, cambio) {
  const actual = leer("vuelta");
  if (actual?.id !== id) return null;
  const nueva = cambio(actual);
  guardar("vuelta", nueva);
  return nueva;
}

export function cerrarVuelta(id) {
  const vuelta = leer("vuelta");
  if (vuelta?.id !== id) return null;
  guardar("historial", [vuelta, ...leer("historial").filter((previa) => previa.id !== id)]);
  guardar("vuelta", null);
  return vuelta;
}

export function hoy() {
  const ahora = new Date();
  const dos = (n) => String(n).padStart(2, "0");
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}
