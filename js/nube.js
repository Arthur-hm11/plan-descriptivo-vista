import { pedir as pedirGraphQL, avisarCierre, datosFijos } from "./graphql.js";
const BASE = "plan-descriptivo:v1";
const $ = (sel) => document.querySelector(sel);
const ss = {
  leer: (k) => { try { return sessionStorage.getItem(k) || ""; } catch { return ""; } },
  poner: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  quitar: (k) => { try { sessionStorage.removeItem(k); } catch {} },
};
const CLAVE = ss.leer("pd:clave") || BASE;
const leerTexto = () => { try { return localStorage.getItem(CLAVE) || ""; } catch { return ""; } };
const leerDatos = () => { try { return JSON.parse(leerTexto()) || {}; } catch { return {}; } };
const folio = () => ss.leer("pd:folio");
const ficha = () => ss.leer("pd:ficha");
const correoDelPlan = () => ss.leer("pd:correo") || String(leerDatos().correo_responsable ?? "").trim();
const hayCambios = () => folio() ? leerTexto() !== ss.leer("pd:guardado") : String(leerDatos().nombre_actividad ?? "").trim() !== "";
const completo = () => /7 de 7/.test($("#avance-texto")?.textContent ?? "");
const NOMBRES = { elaboracion: "En elaboración", revision: "Enviado a la DCEVE", observaciones: "Con observaciones", autorizado: "Autorizado" };
const crear = (etiqueta, props = {}, hijos = []) => {
  const el = Object.assign(document.createElement(etiqueta), props);
  for (const h of [].concat(hijos)) if (h !== null && h !== undefined && h !== false && h !== "") el.append(h);
  return el;
};
const irASeccion = (id) => {
  const i = secciones.findIndex((s) => s.id === id);
  document.querySelectorAll("#menu-secciones .menu__boton")[i]?.click();
};
let servicio = { guardado: true };
let estado = null;
const secciones = (await datosFijos()).formulario.secciones;

function mensaje(id, texto, tipo = "") {
  const el = $(id);
  el.textContent = texto;
  el.classList.toggle("mensaje--ok", tipo === "ok");
  el.classList.toggle("mensaje--error", tipo === "error");
}
async function pedir(operacion, variables) {
  if (!servicio.guardado) return { ok: false, error: "Esta versión no está conectada a la nube de la SABG: por ahora no se pueden guardar ni abrir planes en línea. Guarda tu plan en PDF desde Herramientas → Hoja final del Plan." };
  return pedirGraphQL(operacion, variables);
}
for (const b of document.querySelectorAll("[data-cerrar]")) b.addEventListener("click", () => b.closest("dialog").close());

async function consultarEstado() {
  if (!folio()) { estado = null; return; }
  const r = await pedir("estadoPlan", { folio: folio(), correo: correoDelPlan(), ficha: ficha() });
  estado = r.ok ? r.estado : null;
  if (!r.ok) mensaje("#barra-mensaje", r.error, "error");
}

function pintarBarra() {
  if (!servicio.guardado) return;
  const e = estado?.estado;
  $("#barra-estado").replaceChildren(...(folio()
    ? [crear("span", { className: "chip chip--folio", title: "Tu folio", textContent: folio() }),
       crear("span", { className: `chip chip--estado chip--${e ?? "cargando"}`, textContent: e ? NOMBRES[e] ?? estado.nombre : "Consultando…" })]
    : [crear("span", { className: "chip chip--nuevo", textContent: "Plan nuevo · aún sin guardar" })]));
  const bloqueado = e === "revision" || e === "autorizado";
  $("#barra-guardar").hidden = bloqueado;
  $("#barra-guardar").textContent = folio() ? "💾 Guardar cambios" : "💾 Guardar mi plan";
  $("#barra-enviar").hidden = !folio() || bloqueado || !e;
  document.body.classList.toggle("plan-bloqueado", bloqueado);
  const aviso = $("#aviso-plan");
  const conObs = e === "observaciones" ? secciones.filter((s) => estado.secciones?.[s.id]) : [];
  aviso.className = "aviso-plan" + (e === "observaciones" ? " aviso-plan--rojo" : "");
  aviso.hidden = !(bloqueado || e === "observaciones");
  if (e === "revision") aviso.replaceChildren("Tu plan lo está revisando la DCEVE. Puedes verlo, pero no modificarlo hasta que te lo regrese.");
  else if (e === "autorizado") aviso.replaceChildren("¡Tu plan ya está autorizado! Puedes verlo e imprimirlo, pero ya no se puede modificar.");
  else if (e === "observaciones") {
    const enlaces = conObs.flatMap((s, k) => [k ? " · " : "", crear("button", { type: "button", className: "aviso-plan__enlace", textContent: `${s.numero}. ${s.titulo}`, onclick: () => irASeccion(s.id) })]);
    aviso.replaceChildren(
      crear("strong", { textContent: "La DCEVE te pide corregir: " }),
      ...(enlaces.length ? enlaces : ["revisa el comentario general."]),
      estado?.comentario ? crear("span", { className: "aviso-plan__general", textContent: `Comentario general: ${estado.comentario}` }) : "",
      crear("span", { className: "aviso-plan__paso", textContent: "Al terminar, guarda y vuelve a enviarlo a la DCEVE." }),
    );
  }
  pintarObsSeccion();
  marcarMenu();
}

function pintarObsSeccion() {
  const titulo = $("#titulo-seccion")?.textContent ?? "";
  const s = secciones.find((x) => x.titulo === titulo);
  const nota = estado?.estado === "observaciones" && s ? estado.secciones?.[s.id] : "";
  const caja = $("#obs-seccion");
  caja.hidden = !nota;
  caja.replaceChildren(...(nota ? [crear("strong", { textContent: "La DCEVE pide corregir en esta sección" }), crear("span", { textContent: nota })] : []));
}
function marcarMenu() {
  const con = estado?.estado === "observaciones" ? new Set(secciones.filter((s) => estado.secciones?.[s.id]).map((s) => s.titulo)) : new Set();
  for (const b of document.querySelectorAll("#menu-secciones .menu__boton")) {
    const t = b.children[1]?.textContent ?? "";
    b.classList.toggle("menu__boton--obs", con.has(t));
    b.title = con.has(t) ? `${t} — tiene observaciones de la DCEVE` : t;
  }
}
new MutationObserver(pintarObsSeccion).observe($("#titulo-seccion"), { childList: true, characterData: true, subtree: true });
new MutationObserver(marcarMenu).observe($("#menu-secciones"), { childList: true });

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function pedirCorreo() {
  return new Promise((resolver) => {
    const d = $("#dialogo-correo"), form = $("#correo-form"), campo = $("#correo-entrada");
    mensaje("#correo-mensaje", "");
    const alEnviar = (ev) => {
      ev.preventDefault();
      const correo = campo.value.trim();
      if (!CORREO_VALIDO.test(correo)) return mensaje("#correo-mensaje", "Escribe un correo válido, por ejemplo nombre@buengobierno.gob.mx.", "error");
      ss.poner("pd:correo", correo);
      terminar(true);
    };
    const alCerrar = () => terminar(false);
    const terminar = (ok) => {
      form.removeEventListener("submit", alEnviar);
      d.removeEventListener("close", alCerrar);
      if (d.open) d.close();
      resolver(ok);
    };
    form.addEventListener("submit", alEnviar);
    d.addEventListener("close", alCerrar);
    d.showModal();
    campo.focus();
  });
}

async function guardar() {
  const eraNuevo = !folio();
  if (!correoDelPlan() && !(await pedirCorreo())) { mensaje("#barra-mensaje", "Para guardar tu plan escribe el correo con el que podrás recuperarlo.", "error"); return false; }
  mensaje("#barra-mensaje", "Guardando…");
  const r = await pedir("guardarPlan", { datos: { ...leerDatos(), correo_responsable: correoDelPlan() }, folio: folio() || undefined, ficha: ficha() || undefined });
  if (!r.ok) { mensaje("#barra-mensaje", r.error, "error"); return false; }
  ss.poner("pd:folio", r.folio);
  if (r.ficha) ss.poner("pd:ficha", r.ficha);
  ss.poner("pd:guardado", leerTexto());
  estado = r.estado;
  pintarBarra();
  const hora = new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  const faltan = (window.planFaltantes?.() ?? []).reduce((n, s) => n + s.datos.length, 0);
  mensaje("#barra-mensaje", `✓ Guardado · ${hora}${faltan ? ` · Aún te ${faltan === 1 ? "falta 1 dato" : `faltan ${faltan} datos`} para poder enviarlo` : ""}`, "ok");
  if (eraNuevo) { $("#folio-grande").textContent = r.folio; $("#dialogo-folio").showModal(); $("#folio-copiar").focus(); }
  return true;
}

$("#barra-guardar").addEventListener("click", async () => {
  $("#barra-guardar").disabled = true;
  await guardar();
  $("#barra-guardar").disabled = false;
});
$("#folio-copiar").addEventListener("click", async () => {
  const b = $("#folio-copiar");
  try { await navigator.clipboard.writeText(folio()); b.textContent = "✓ Folio copiado"; } catch { b.textContent = "Cópialo a mano"; }
  setTimeout(() => { b.textContent = "Copiar folio"; }, 2500);
});

function mostrarFaltantes(lista) {
  const total = lista.reduce((n, s) => n + s.datos.length, 0);
  $("#faltan-resumen").textContent = `Para enviar tu plan a la DCEVE te ${total === 1 ? "falta 1 dato" : `faltan ${total} datos`} en ${lista.length === 1 ? "1 sección" : `${lista.length} secciones`}:`;
  $("#faltan-lista").replaceChildren(...lista.map((s) => crear("li", { className: "faltan__seccion" }, [
    crear("h3", { textContent: `${s.numero}. ${s.titulo}` }),
    crear("ul", {}, s.datos.map((d) => crear("li", { textContent: d }))),
    crear("button", { type: "button", className: "boton boton--secundario", textContent: "Ir a completarlo", onclick: () => { $("#dialogo-faltan").close(); window.planIrACompletar(s.indice); } }),
  ])));
  $("#dialogo-faltan").showModal();
}

$("#barra-enviar").addEventListener("click", async () => {
  const lista = window.planFaltantes?.() ?? [];
  if (lista.length) {
    if (hayCambios()) await guardar();
    return mostrarFaltantes(lista);
  }
  mensaje("#enviar-mensaje", "");
  $("#dialogo-enviar").showModal();
});
$("#enviar-si").addEventListener("click", async () => {
  const b = $("#enviar-si");
  b.disabled = true;
  mensaje("#enviar-mensaje", "Enviando…");
  if (hayCambios() && !(await guardar())) { b.disabled = false; return mensaje("#enviar-mensaje", $("#barra-mensaje").textContent, "error"); }
  const r = await pedir("enviarRevision", { folio: folio(), correo: correoDelPlan(), ficha: ficha() });
  b.disabled = false;
  if (!r.ok) return mensaje("#enviar-mensaje", r.error, "error");
  estado = r.estado;
  $("#dialogo-enviar").close();
  pintarBarra();
  mensaje("#barra-mensaje", "✓ Tu plan se envió a la DCEVE.", "ok");
});

$("#menu-abrir").addEventListener("click", () => {
  mensaje("#abrir-mensaje", "");
  $("#dialogo-abrir").showModal();
  $("#abrir-folio").focus();
});
$("#abrir-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const sinGuiones = $("#abrir-folio").value.toUpperCase().replace(/[\s-]/g, "");
  const f = /^PD[A-Z0-9]{12}$/.test(sinGuiones) ? `PD-${sinGuiones.slice(2, 6)}-${sinGuiones.slice(6, 10)}-${sinGuiones.slice(10)}` : sinGuiones;
  const correo = $("#abrir-correo").value.trim();
  if (!/^PD-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(f)) return mensaje("#abrir-mensaje", "Escribe tu folio completo, por ejemplo PD-7K3F-9Q2M-XW4H.", "error");
  if (!correo) return mensaje("#abrir-mensaje", "Escribe el correo con el que guardaste tu plan.", "error");
  const pestana = window.open("", "_blank");
  if (pestana) pestana.document.title = "Abriendo tu plan…";
  $("#abrir-entrar").disabled = true;
  mensaje("#abrir-mensaje", "Buscando tu plan…");
  const r = await pedir("abrirPlan", { folio: f, correo });
  $("#abrir-entrar").disabled = false;
  if (!r.ok) { pestana?.close(); return mensaje("#abrir-mensaje", r.error, "error"); }
  try {
    localStorage.setItem(`${BASE}:${r.folio}`, JSON.stringify(r.datos));
    localStorage.setItem("pd:abrir", r.folio);
    localStorage.setItem("pd:abrir-ficha", r.ficha ?? "");
  } catch { pestana?.close(); return mensaje("#abrir-mensaje", "Este navegador no permite guardar datos; no se pudo abrir el plan.", "error"); }
  const url = `/?abrir=${encodeURIComponent(r.folio)}`;
  if (pestana) { pestana.location.href = url; $("#dialogo-abrir").close(); $("#abrir-form").reset(); }
  else location.href = url;
});

window.addEventListener("beforeunload", (e) => { if (hayCambios()) e.preventDefault(); });
window.soltarPlan = () => {
  if (!folio() || !ficha()) return;
  avisarCierre({ folio: folio(), ficha: ficha() });
};
window.addEventListener("pagehide", window.soltarPlan);
setInterval(() => { if (folio()) consultarEstado().then(pintarBarra); }, 4 * 60 * 1000);

async function alCargar() {
  document.documentElement.classList.remove("cargando");
  if (ss.leer("pd:foto") === "1") { ss.poner("pd:guardado", leerTexto()); ss.quitar("pd:foto"); }
  pintarBarra();
  await consultarEstado();
  pintarBarra();
}
const herramientas = $("#herramientas");
const menuFijo = ss.leer("pd:menu-fijo") === "1";
if (menuFijo) herramientas.open = true;
const cerrarHerramientas = () => { if (!menuFijo) herramientas.open = false; };
herramientas.querySelectorAll(".herramientas__menu > *").forEach((el) => el.addEventListener("click", cerrarHerramientas));
document.addEventListener("click", (e) => { if (!herramientas.contains(e.target)) cerrarHerramientas(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && herramientas.open) { cerrarHerramientas(); herramientas.querySelector("summary").focus(); } });

servicio = await datosFijos().then((d) => d.servicio).catch(() => ({ guardado: true }));
if (!servicio.guardado) {
  for (const sel of ["#barra-guardar", "#barra-enviar"]) { const e = $(sel); if (e) { e.hidden = true; e.style.display = "none"; } }
  const aviso = $("#aviso-plan");
  aviso.className = "aviso-plan";
  aviso.hidden = false;
  aviso.replaceChildren(crear("strong", { textContent: "Por ahora el guardado en línea no está disponible. " }),
    "Puedes llenar todo tu plan; para conservarlo, abre Herramientas → Hoja final del Plan y guárdalo en PDF antes de cerrar la página.");
  $("#barra-estado").replaceChildren(crear("span", { className: "chip chip--nuevo", textContent: "Versión de consulta" }));
}

if (window.planListo) alCargar(); else document.addEventListener("plan:listo", alCargar, { once: true });
