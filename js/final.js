import { avisar, h } from "./dom.js";
import { cerrarVuelta, guardar, leer } from "./estado.js";
import { conSigno, exportar, faltantes, NOMBRES_CHIP, resumen, tomoGreen } from "./vuelta.js";

const siNo = (valor) => (valor === null ? "" : valor ? "sí" : "no");

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar("Copiado. Pégaselo al agente de golf.");
  } catch {
    avisar("El teléfono no dejó copiar. Usa Compartir.");
  }
}

async function compartir(texto) {
  try {
    await navigator.share({ text: texto });
  } catch (error) {
    if (error.name !== "AbortError") avisar("No se pudo compartir."); // AbortError: cerraste el menú
  }
}

function celdas(hoyo, anotado) {
  if (!anotado) return ["", "", "", "", ""];
  const { golpes, putts, calle, chip } = anotado;
  return [`${golpes}`, hoyo.par > 3 ? siNo(calle) : "", siNo(tomoGreen(anotado, hoyo.par)), `${putts}`, chip ? NOMBRES_CHIP[chip].toLowerCase() : ""];
}

function tarjeta(vuelta, recorrido) {
  const titulos = ["Hoyo", "Par", "Golpes", "Calle", "Green", "Putts", "Chip"];
  const fila = (hoyo, i) => h("tr", {}, h("th", { scope: "row" }, `${i + 1}`), h("td", {}, `${hoyo.par}`), celdas(hoyo, vuelta.hoyos[i]).map((t) => h("td", {}, t)));
  return h("table", { class: "tarjeta" },
    h("thead", {}, h("tr", {}, titulos.map((t) => h("th", { scope: "col" }, t)))),
    h("tbody", {}, recorrido.hoyos.map(fila)));
}

export function final({ datos, ir, vuelta: enCurso }, guardada) {
  const vuelta = guardada ?? enCurso;
  const recorrido = datos.recorridos.find((r) => r.id === vuelta.recorrido);
  const { jugados, golpes, sobrePar } = resumen(vuelta, recorrido);
  const faltan = faltantes(vuelta);
  const texto = () => `Registra esta vuelta:\n${JSON.stringify(exportar(vuelta, recorrido))}`;

  const terminar = () => {
    const cerrada = cerrarVuelta(vuelta.id);
    if (cerrada) {
      ir("final", cerrada);
      return;
    }
    avisar("Esta vuelta ya se cerró en otra ventana.");
    ir("inicio");
  };
  const eliminar = () => {
    if (!window.confirm("¿Borrar esta vuelta del teléfono? No se puede deshacer.")) return;
    if (guardada) guardar("historial", leer("historial").filter((v) => v.id !== vuelta.id));
    else if (leer("vuelta")?.id === vuelta.id) guardar("vuelta", null);
    ir("inicio");
  };
  const acciones = () => h("div", { class: "acciones columna" },
    !guardada && h("button", { class: "principal", onclick: terminar }, "Terminar y guardar"),
    guardada && h("button", { class: "principal", onclick: () => copiar(texto()) }, "Copiar para el agente"),
    guardada && "share" in navigator && h("button", { onclick: () => compartir(texto()) }, "Compartir"));
  const vista = h("div", { class: "pagina" },
    h("header", { class: "cabecera" }, h("h1", {}, recorrido.corto), h("button", { class: "texto", onclick: () => ir(guardada ? "inicio" : "hoyo") }, "Volver")),
    h("p", { class: "total" }, h("b", {}, `${golpes}`), ` en ${jugados} hoyos, ${conSigno(sobrePar)}`),
    faltan.length ? h("p", { class: "nota alerta" }, `Faltan hoyos por anotar: ${faltan.join(", ")}.`) : acciones(),
    tarjeta(vuelta, recorrido),
    h("div", { class: "salidas" }, h("button", { class: "texto peligro", onclick: eliminar }, "Borrar vuelta")));
  return { vista };
}
