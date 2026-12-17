const OPCIONES = { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 };
const PRECISION_MALA = 15;
const LECTURA_ANTIGUA = 15;
const YARDAS_POR_METRO = 1.09361;
const MENSAJES = {
  1: "Sin permiso de ubicación. Actívalo en los ajustes del teléfono.",
  2: "El teléfono no encuentra tu ubicación.",
  3: "El GPS está tardando.",
};

const edadEnTexto = (segundos) => (segundos < 90 ? `${segundos} s` : `${Math.round(segundos / 60)} min`);

// Qué decir de la última posición. Solo es vigente si es reciente, precisa y el GPS no ha fallado.
export function lectura(ultima, motivo, ahora) {
  if (!ultima) return { texto: `${motivo} Distancias desde el inicio del hoyo.`, alerta: true, vigente: false };
  const edad = Math.round((ahora - ultima.hora) / 1000);
  if (motivo || edad > LECTURA_ANTIGUA) {
    return { texto: `${motivo ?? "Sin lectura nueva."} Última posición hace ${edadEnTexto(edad)}.`, alerta: true, vigente: false };
  }
  const precisa = ultima.precision <= PRECISION_MALA;
  return { texto: `GPS con margen de ${Math.round(ultima.precision * YARDAS_POR_METRO)} yd`, alerta: !precisa, vigente: precisa };
}

// Sigue la posición y mantiene la pantalla encendida. Devuelve la función que lo detiene.
export function seguir(alMover, alFallar) {
  if (!("geolocation" in navigator)) {
    alFallar("Este teléfono no entrega ubicación.");
    return () => {};
  }
  let activo = true;
  let id = null;
  let bloqueo = null;

  const observar = () => {
    if (id !== null) navigator.geolocation.clearWatch(id);
    id = navigator.geolocation.watchPosition(
      ({ coords }) => alMover({ punto: [coords.latitude, coords.longitude], precision: coords.accuracy }),
      (error) => alFallar(MENSAJES[error.code] ?? "Falló el GPS."),
      OPCIONES,
    );
  };
  const mantenerPantalla = async () => {
    if (!("wakeLock" in navigator)) return;
    const nuevo = await navigator.wakeLock.request("screen").catch(() => null); // con batería baja el teléfono lo niega
    if (activo) bloqueo = nuevo;
    else nuevo?.release();
  };
  // Al volver a la app hay teléfonos que dejan de entregar posición: se parte de nuevo.
  const retomar = () => {
    if (document.visibilityState !== "visible") return;
    observar();
    mantenerPantalla();
  };

  retomar();
  document.addEventListener("visibilitychange", retomar);
  return () => {
    activo = false;
    navigator.geolocation.clearWatch(id);
    document.removeEventListener("visibilitychange", retomar);
    bloqueo?.release();
  };
}
