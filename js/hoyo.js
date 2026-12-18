import { avisar, h, opciones } from "./dom.js";
import { actualizarVuelta, guardar, leer } from "./estado.js";
import { conGreen, nombresGreen } from "./greens.js";
import { LARGO_NOTA, palosConDistancia } from "./perfil.js";
import { golpesEnHoyo, handicapCancha, planHoyo } from "./vuelta.js";
import { anotar } from "./anotar.js";
import { panelGps } from "./distancias.js";
import { desdeTee } from "./salida.js";

const NUEVES = { N: "Norte", E: "Este", S: "Sur" };

function nombreHoyo(ref, nombre) {
  const nueve = NUEVES[ref[0]];
  return [nueve && `${ref.slice(1)} ${nueve}`, nombre].filter(Boolean).join(", ");
}

function encabezado(vuelta, recorrido, hoyo, mapa, indice) {
  const recibe = golpesEnHoyo(handicapCancha(indice, recorrido.tees[vuelta.tee], recorrido.par), hoyo.ventaja);
  const tarjeta = hoyo.yardas[vuelta.tee];
  const largo = tarjeta ? `${tarjeta} yd` : mapa.largoMapa && `${mapa.largoMapa} yd en el mapa`;
  const datos = [`Par ${hoyo.par}`, largo, hoyo.ventaja && `ventaja ${hoyo.ventaja}`].filter(Boolean).join(", ");
  return h("header", { class: "hoyo-cabecera" },
    h("div", {}, h("h1", {}, `Hoyo ${vuelta.actual + 1}`), h("p", {}, nombreHoyo(hoyo.ref, mapa.nombre))),
    h("div", {}, h("p", {}, datos), recibe > 0 && h("p", { class: "recibe" }, recibe === 1 ? "Recibes golpe" : `Recibes ${recibe} golpes`)));
}

// El plan usa solo el largo de la tarjeta. El del mapa no sirve: no parte del mismo tee.
function parrafoPlan(yardas, par, palos) {
  if (!yardas) return h("p", { class: "nota plan" }, "Sin plan: falta la tarjeta del club para este tee.");
  const plan = planHoyo(yardas, par, palos);
  return plan && h("p", { class: "plan" }, h("b", {}, "Plan: "), plan);
}

function campoNota(ref) {
  const guardarNota = (e) => guardar("notas", { ...leer("notas"), [ref]: e.target.value.trim() });
  return h("label", { class: "nota-hoyo" }, h("h2", {}, "Tu nota para este hoyo"),
    h("textarea", { rows: 3, maxlength: LARGO_NOTA, placeholder: "Ej.: fuera de límites a la derecha", oninput: guardarNota }, leer("notas")[ref] ?? ""));
}

// Solo en hoyos que alternan dos greens. Recuerda el último elegido.
function elegirGreen(ref, nombres, elegido, ir) {
  if (!nombres.length) return null;
  const cambiar = (nombre) => {
    guardar("greens", { ...leer("greens"), [ref]: nombre });
    ir("hoyo");
  };
  return opciones("Green en juego", nombres.map((nombre) => [nombre, nombre]), elegido, cambiar);
}

// Cambios a la vuelta en curso. Si se cerró en otra ventana, avisa y vuelve al inicio sin escribir nada.
function controles(vuelta, total, ir) {
  const vecino = (paso) => (vuelta.actual + paso + total) % total;
  const aplicar = (cambio, continuar) => {
    const nueva = actualizarVuelta(vuelta.id, cambio);
    if (nueva) {
      continuar(nueva);
      return;
    }
    avisar("Esta vuelta ya se cerró en otra ventana.");
    ir("inicio");
  };
  return {
    cambiar: (paso) => aplicar((v) => ({ ...v, actual: vecino(paso) }), () => ir("hoyo")),
    anotarHoyo: (resultado) => aplicar(
      (v) => ({ ...v, hoyos: { ...v.hoyos, [vuelta.actual]: resultado }, actual: vecino(1) }),
      (v) => ir(Object.keys(v.hoyos).length === total ? "final" : "hoyo"),
    ),
  };
}

export function hoyo({ datos, ir, vuelta }) {
  const ajustes = leer("ajustes");
  const recorrido = datos.recorridos.find((r) => r.id === vuelta.recorrido);
  const actual = recorrido.hoyos[vuelta.actual];
  const conTee = desdeTee(datos.hoyos[actual.ref], actual.yardas[vuelta.tee]);
  const mapa = conGreen(conTee, leer("greens")[actual.ref]);
  const nombres = nombresGreen(datos.hoyos[actual.ref]);
  const palos = palosConDistancia(ajustes);
  const anotado = vuelta.hoyos[vuelta.actual];
  const { cambiar, anotarHoyo } = controles(vuelta, recorrido.hoyos.length, ir);
  const abrirAnotar = () => document.body.append(anotar(actual.par, vuelta.actual + 1, anotado, anotarHoyo));
  const { dibujo, distancias, obstaculos, detener } = panelGps(mapa, vuelta.practica ? palos : null);

  const vista = h("div", { class: "pagina hoyo" },
    encabezado(vuelta, recorrido, actual, mapa, ajustes.indice),
    elegirGreen(actual.ref, nombres, mapa.nombreGreen, ir),
    distancias,
    parrafoPlan(actual.yardas[vuelta.tee], actual.par, palos),
    dibujo.lienzo,
    h("div", { class: "ayuda-mapa" }, h("p", { class: "nota" }, "Toca el mapa para medir a un punto."), h("button", { class: "texto", onclick: dibujo.limpiar }, "Limpiar")),
    obstaculos,
    campoNota(actual.ref),
    h("div", { class: "salidas" }, h("button", { class: "texto", onclick: () => ir("inicio") }, "Salir"), h("button", { class: "texto", onclick: () => ir("final") }, "Ver tarjeta y terminar")),
    h("nav", { class: "barra" },
      h("button", { "aria-label": "Hoyo anterior", onclick: () => cambiar(-1) }, "‹"),
      h("button", { class: "principal", onclick: abrirAnotar }, anotado ? `Anotado: ${anotado.golpes}. Cambiar` : `Anotar hoyo ${vuelta.actual + 1}`),
      h("button", { "aria-label": "Hoyo siguiente", onclick: () => cambiar(1) }, "›")));
  return { vista, cerrar: detener };
}
