import { h, opciones } from "./dom.js";
import { ajustarHoyo, NOMBRES_CHIP } from "./vuelta.js";

const MAX_GOLPES = 15;
const ESPERA_DOBLE_TOQUE = 400;

function contador(nombre, valor, minimo, maximo, alCambiar) {
  let actual = valor;
  const cifra = h("output", {}, `${actual}`);
  const sumar = (paso) => {
    actual = Math.min(maximo, Math.max(minimo, actual + paso));
    cifra.textContent = `${actual}`;
    alCambiar(actual);
  };
  const boton = (signo, texto, paso) => h("button", { type: "button", "aria-label": `${texto} ${nombre.toLowerCase()}`, onclick: () => sumar(paso) }, signo);
  return h("div", { class: "contador" }, h("span", {}, nombre), boton("−", "Menos", -1), cifra, boton("+", "Más", 1));
}

// Ventana para anotar un hoyo. Se abre al agregarla a la página.
export function anotar(par, numero, previo, alGuardar) {
  let datos = previo ?? { golpes: par, putts: 2, calle: null, penalidades: 0, chip: null };
  const cambiar = (campo) => (valor) => { datos = { ...datos, [campo]: valor }; };
  const abierta = Date.now();
  const cerrar = () => {
    ventana.close();
    ventana.remove();
  };
  const guardar = () => {
    if (Date.now() - abierta < ESPERA_DOBLE_TOQUE) return; // "Guardar" queda justo donde estaba "Anotar"
    try {
      alGuardar(ajustarHoyo(datos));
    } catch (error) {
      console.error(error);
      problema.hidden = false;
      return;
    }
    cerrar();
  };
  const problema = h("p", { class: "nota alerta", role: "alert", hidden: true }, "No se pudo guardar. El teléfono puede estar sin espacio: libera algo y toca Guardar de nuevo.");
  const ventana = h("dialog", { class: "anotar", onclose: () => ventana.remove() },
    h("h2", {}, `Hoyo ${numero}, par ${par}`),
    contador("Golpes", datos.golpes, 1, MAX_GOLPES, cambiar("golpes")),
    contador("Putts", datos.putts, 0, MAX_GOLPES - 1, cambiar("putts")),
    contador("Penalidades", datos.penalidades, 0, MAX_GOLPES - 1, cambiar("penalidades")),
    par > 3 && opciones("Salida en la calle", [[true, "Sí"], [false, "No"]], datos.calle, cambiar("calle")),
    opciones("Chip", [[null, "No hubo"], ...Object.entries(NOMBRES_CHIP)], datos.chip, cambiar("chip")),
    h("p", { class: "nota" }, "Bien es a menos de 2 metros del hoyo. El green se calcula con golpes y putts."),
    problema,
    h("div", { class: "acciones" },
      h("button", { type: "button", onclick: cerrar }, "Cancelar"),
      h("button", { type: "button", class: "principal", onclick: guardar }, "Guardar y seguir")));
  queueMicrotask(() => ventana.showModal());
  return ventana;
}
