import { pantallaAlVolver, recargarAlActualizar, recordarPantalla } from "./actualizacion.js";
import { avisar, h } from "./dom.js";
import { leerVuelta } from "./estado.js";
import { inicio } from "./inicio.js";
import { hoyo } from "./hoyo.js";
import { final } from "./final.js";
import { ajustes } from "./ajustes.js";

const PANTALLAS = { inicio, hoyo, final, ajustes };
const raiz = document.querySelector("#app");
let alSalir = () => {};
let pantalla = "inicio";

function ir(datos, nombre, argumento) {
  document.activeElement?.blur?.(); // guarda lo que se estaba escribiendo
  const vuelta = leerVuelta(datos.recorridos);
  const necesitaVuelta = nombre === "hoyo" || (nombre === "final" && !argumento);
  const destino = necesitaVuelta && !vuelta ? "inicio" : nombre;
  const contexto = { datos, vuelta, ir: (pantalla, valor) => ir(datos, pantalla, valor) };
  // La pantalla nueva se arma antes de cerrar la anterior: si falla, la anterior sigue viva.
  const { vista, cerrar = () => {} } = PANTALLAS[destino](contexto, argumento);
  alSalir();
  alSalir = cerrar;
  pantalla = destino;
  raiz.replaceChildren(vista);
  window.scrollTo(0, 0);
}

async function cargarCanchas() {
  const respuesta = await fetch("datos/canchas.json");
  if (!respuesta.ok) throw new Error(`canchas.json respondió ${respuesta.status}`);
  const datos = await respuesta.json();
  const conPar = (hoyo) => ({ ...hoyo, par: datos.hoyos[hoyo.ref].par });
  return { ...datos, recorridos: datos.recorridos.map((r) => ({ ...r, hoyos: r.hoyos.map(conPar) })) };
}

function mostrarFalla(mensaje) {
  return (error) => {
    console.error(error);
    raiz.replaceChildren(h("p", { class: "cargando" }, mensaje));
  };
}

async function arrancar() {
  if ("serviceWorker" in navigator) {
    recargarAlActualizar(navigator.serviceWorker, () => {
      recordarPantalla(sessionStorage, pantalla);
      window.location.reload();
    });
    navigator.serviceWorker.register("sw.js").catch(() => avisar("Esta vez no quedará disponible sin señal."));
  }
  navigator.storage?.persist?.(); // pide al teléfono no borrar las vueltas
  const datos = await cargarCanchas().catch(mostrarFalla("No se pudieron cargar las canchas. Revisa la conexión y vuelve a abrir la app."));
  if (datos) ir(datos, pantallaAlVolver(sessionStorage));
}

const alFallar = () => avisar("Algo falló. Revisa que lo último haya quedado anotado.");
window.addEventListener("error", alFallar);
window.addEventListener("unhandledrejection", alFallar);

arrancar().catch(mostrarFalla("No se pudo mostrar la app. Tus vueltas siguen guardadas en el teléfono."));
