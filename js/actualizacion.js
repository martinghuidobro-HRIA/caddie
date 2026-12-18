// Al instalarse una versión nueva, recarga una vez: así nunca se mezcla la pantalla anterior con datos nuevos.
export function recargarAlActualizar(contenedor, recargar) {
  if (!contenedor.controller) return; // primera instalación: lo que se ve ya es lo último
  let recargada = false;
  contenedor.addEventListener("controllerchange", () => {
    if (recargada) return;
    recargada = true;
    recargar();
  });
}

// La recarga no debe sacar a nadie del hoyo que está jugando: se recuerda la pantalla solo para esa vuelta.
const PANTALLA = "caddie.pantalla";

export function recordarPantalla(sesion, nombre) {
  sesion.setItem(PANTALLA, nombre);
}

export function pantallaAlVolver(sesion) {
  const nombre = sesion.getItem(PANTALLA);
  sesion.removeItem(PANTALLA);
  return nombre === "hoyo" ? "hoyo" : "inicio";
}
