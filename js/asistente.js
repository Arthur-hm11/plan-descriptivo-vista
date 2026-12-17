import { datosFijos } from "./graphql.js";
const $ = (sel) => document.querySelector(sel);
const crear = (etiqueta, props = {}, hijos = []) => {
  const el = Object.assign(document.createElement(etiqueta), props);
  for (const h of [].concat(hijos)) if (h !== null && h !== undefined && h !== false) el.append(h);
  return el;
};

const { guia, formulario } = await datosFijos();

const VACIAS = new Set(("a al como con cual cuales cuando cuanto cuantos cuantas de del donde e el ella en entre es esta este esto hay la las " +
  "le lo los me mi mis o para pero por que quien se sea ser si sin sobre su sus te tu un una uno unos unas y ya " +
  "pongo poner escribo escribir lleno llenar debo debe tengo hago hacer puedo puede significa quiere decir dame dime " +
  "explica explicame ayuda necesito saber favor campo rubro seccion apartado").split(" "));

const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const raiz = (p) => (p.length > 5 && p.endsWith("es") ? p.slice(0, -2) : p.length > 4 && p.endsWith("s") ? p.slice(0, -1) : p);
const palabras = (t) => sinAcentos(t).split(/[^a-z0-9ñ]+/).filter((p) => p.length > 1 && !VACIAS.has(p)).map(raiz);

const ubicaciones = new Map();
formulario.secciones.forEach((s, i) => {
  for (const c of s.campos) {
    const lugar = (rubro, etiqueta) => !ubicaciones.has(rubro) && ubicaciones.set(rubro, { seccion: i, id: c.id, grupo: c.grupo, etiqueta });
    if (c.guia) lugar(c.guia, c.etiqueta);
    for (const e of c.elementos ?? []) if (e.guia) lugar(e.guia, e.etiqueta);
    for (const r of Object.values(c.guias ?? {})) lugar(r, c.etiqueta);
  }
});

const listaDe = new Map();
for (const s of formulario.secciones) for (const c of s.campos) {
  if (c.lista && c.guia) listaDe.set(c.guia, c.lista);
  for (const e of c.elementos ?? []) if (e.lista && e.guia) listaDe.set(e.guia, e.lista);
}
const clave = (t) => palabras(t).join(" ");
function rubroDelAnexo(opciones) {
  const claves = new Set(opciones.map((o) => clave(o.opcion)));
  let mejor = null, maximo = 0;
  for (const [rubro, lista] of listaDe) {
    const comunes = guia.listas[lista].filter((op) => claves.has(clave(op))).length;
    if (comunes > maximo) { mejor = rubro; maximo = comunes; }
  }
  return mejor;
}

const PESOS = { titulo: 4, seccion: 1, descripcion: 1.5, recomendacion: 0.6, ejemplo: 0.4 };
const documentos = guia.rubros.map((r) => ({
  tipo: "rubro", titulo: r.rubro, subtitulo: r.seccion, rubro: r.rubro, datos: r,
  partes: {
    titulo: palabras(`${r.rubro} ${ubicaciones.get(r.rubro)?.etiqueta ?? ""}`),
    seccion: palabras(r.seccion),
    descripcion: palabras(r.descripcion),
    recomendacion: palabras(r.recomendacion),
    ejemplo: palabras(r.ejemplo),
  },
}));
for (const [grupo, opciones] of Object.entries(guia.anexo)) {
  const rubro = rubroDelAnexo(opciones);
  if (!rubro) continue;
  const enLista = new Set(guia.listas[listaDe.get(rubro)].map(clave));
  const nombreGrupo = grupo.replace(/[:\s]+$/, "");
  for (const o of opciones) {
    if (!enLista.has(clave(o.opcion))) continue;
    documentos.push({
      tipo: "definicion", titulo: o.opcion, subtitulo: `Anexo de la Guía · ${nombreGrupo}`, grupo: nombreGrupo, rubro, datos: o,
      partes: { titulo: palabras(o.opcion), seccion: palabras(nombreGrupo), descripcion: palabras(o.definicion), recomendacion: [], ejemplo: palabras(o.ejemplo) },
    });
  }
}
for (const d of documentos) d.todas = new Set(Object.values(d.partes).flat());
const repetidos = new Set(documentos.filter((d, i) => documentos.findIndex((x) => x.titulo === d.titulo) !== i).map((d) => d.titulo));
const nombreBoton = (d) => (repetidos.has(d.titulo) && d.grupo ? `${d.titulo} (${d.grupo})` : d.titulo);

const enCuantos = new Map();
for (const d of documentos) for (const p of d.todas) enCuantos.set(p, (enCuantos.get(p) ?? 0) + 1);
const rareza = (p) => Math.log(1 + documentos.length / (enCuantos.get(p) ?? 1));

const GENERICAS = new Set(palabras("curso cursos plan descriptivo total persona personas participante participantes actividad actividades formacion servidora servidoras publica publicas tema temas datos informacion ejemplo ejemplos definicion significado"));
const ELIMINADOS = [
  { frases: ["universo"], texto: "Universo total" },
  { frases: ["participantes por grupo", "numero de participantes"], texto: "Número de participantes por grupo" },
  { frases: ["calendariz", "pilotaje"], texto: "Calendarización" },
  { frases: ["responsable del diseno", "responsable de diseno"], texto: "Responsable del diseño de la actividad" },
  { frases: ["evidencias de aprendizaje", "evidencia de aprendizaje", "respuestas escritas", "maqueta", "prototipo", "ensayo", "resena"], texto: "Evidencias de aprendizaje" },
];
const normal = (t) => sinAcentos(t).replace(/[^a-z0-9ñ]+/g, " ").trim();
const eliminado = (pregunta) => { const t = normal(pregunta); return ELIMINADOS.find((e) => e.frases.some((f) => t.includes(f))); };
const deCorreo = (pregunta) => /\bcorreo|\bemail|\bmail\b/.test(normal(pregunta));

const coincide = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && (a.startsWith(b) || b.startsWith(a) || (a.length >= 6 && b.length >= 6 && a.slice(0, 6) === b.slice(0, 6))));

function buscar(pregunta) {
  const pedidas = [...new Set(palabras(pregunta))];
  const fuertes = pedidas.filter((p) => !GENERICAS.has(p));
  if (!fuertes.length) return [];
  return documentos.filter((d) => fuertes.every((p) => [...d.todas].some((x) => coincide(p, x)))).map((d) => {
    let puntos = 0, enTitulo = 0, pesoTitulo = 0;
    for (const p of pedidas) {
      let mejor = 0;
      for (const [parte, lista] of Object.entries(d.partes)) {
        const hallada = lista.find((x) => coincide(p, x));
        if (hallada) mejor = Math.max(mejor, PESOS[parte] * rareza(hallada));
      }
      const enElTitulo = !GENERICAS.has(p) && d.partes.titulo.find((x) => coincide(p, x));
      if (enElTitulo) { enTitulo++; pesoTitulo += rareza(enElTitulo); }
      puntos += mejor;
    }
    const cubierto = d.partes.titulo.filter((x) => pedidas.some((p) => coincide(p, x))).length / Math.max(1, d.partes.titulo.length);
    const enTituloTodas = pedidas.filter((p) => d.partes.titulo.some((x) => coincide(p, x))).length;
    return { doc: d, puntos, enTitulo, enTituloTodas, pesoTitulo: Math.round(pesoTitulo * 10) / 10, cubierto };
  }).filter((r) => r.puntos > 0).sort((a, b) => b.pesoTitulo - a.pesoTitulo || b.enTituloTodas - a.enTituloTodas || b.cubierto - a.cubierto || b.puntos - a.puntos);
}

const panel = $("#asistente");
const conversacion = $("#asistente-conversacion");
const entrada = $("#asistente-pregunta");
const SUGERENCIAS = ["¿Qué pongo en la justificación?", "Ejemplo de objetivo general", "¿Qué es aula invertida?"];

const burbuja = (quien, hijos) => {
  const b = crear("div", { className: `asistente__msj asistente__msj--${quien}` }, hijos);
  conversacion.append(b);
  conversacion.scrollTop = b.offsetTop - conversacion.offsetTop - 8;
  return b;
};
const chips = (textos, alElegir) => crear("div", { className: "asistente__chips" },
  textos.map((t, i) => { const b = crear("button", { type: "button", className: "asistente__chip", textContent: t }); b.addEventListener("click", () => alElegir(t, i)); return b; }));

function irAlCampo(rubro) {
  const u = ubicaciones.get(rubro);
  if (!u) return;
  $(`#menu-secciones li:nth-child(${u.seccion + 1}) button`)?.click();
  cerrar();
  setTimeout(() => {
    const destino = document.getElementById(u.id) ?? document.getElementById(`grupo-${u.grupo}`);
    if (!destino) return;
    const plegado = destino.closest("details");
    if (plegado) plegado.open = true;
    destino.closest("details")?.setAttribute("open", "");
    destino.scrollIntoView({ behavior: "smooth", block: "center" });
    if (destino.matches("input, select, textarea")) destino.focus({ preventScroll: true });
  }, 60);
}

const bloque = (titulo, texto, clase = "") => texto && crear("div", { className: `guia__bloque ${clase}` }, [crear("h4", { textContent: titulo }), crear("p", { textContent: texto })]);

function opcionesDe(rubro) {
  const lista = guia.listas[listaDe.get(rubro)];
  if (!lista) return null;
  return crear("div", { className: "guia__bloque" }, [
    crear("h4", { textContent: `Opciones de la lista (${lista.length})` }),
    crear("div", { className: "asistente__chips" }, lista.map((op) => {
      const def = documentos.find((d) => d.tipo === "definicion" && d.rubro === rubro && clave(d.titulo) === clave(op));
      if (!def) return crear("span", { className: "asistente__opcion", textContent: op });
      const b = crear("button", { type: "button", className: "asistente__chip", textContent: op });
      b.addEventListener("click", () => mostrarDoc(def));
      return b;
    })),
  ]);
}

function respuesta(d, otros) {
  const r = d.datos;
  const ir = d.rubro && ubicaciones.has(d.rubro) && crear("button", { type: "button", className: "boton boton--secundario asistente__ir", textContent: "Ir al campo" });
  ir?.addEventListener("click", () => irAlCampo(d.rubro));
  const contenido = d.tipo === "rubro" ? [
    r.prellenado ? crear("p", { className: "guia__aviso", textContent: "Este rubro viene prellenado. Revísalo y ajústalo si tu curso lo requiere." }) : null,
    bloque("Descripción", r.descripcion),
    bloque("Recomendación", r.recomendacion),
    bloque("Ejemplo", r.ejemplo, "guia__ejemplo"),
    opcionesDe(d.rubro),
  ] : [
    bloque("Definición", r.definicion),
    bloque("Ejemplo", r.ejemplo, "guia__ejemplo"),
    d.rubro ? crear("p", { className: "asistente__donde", textContent: `Se elige en el rubro «${d.rubro}».` }) : null,
  ];
  burbuja("guia", [
    crear("p", { className: "asistente__rubro" }, [crear("strong", { textContent: d.titulo }), crear("small", { textContent: d.subtitulo })]),
    ...contenido,
    ir,
    otros.length ? crear("p", { className: "asistente__tambien", textContent: "También te puede servir:" }) : null,
    otros.length ? chips(otros.map(nombreBoton), (_t, i) => mostrarDoc(otros[i])) : null,
  ]);
}

function mostrarDoc(d) {
  burbuja("persona", crear("p", { textContent: nombreBoton(d) }));
  respuesta(d, []);
}

function mostrar(pregunta) {
  burbuja("persona", crear("p", { textContent: pregunta }));
  const quitado = eliminado(pregunta);
  if (quitado) {
    burbuja("guia", [
      crear("p", { textContent: `«${quitado.texto}» ya no forma parte del Plan descriptivo, por lo que no tienes que llenarlo.` }),
      chips(SUGERENCIAS, (t) => mostrar(t)),
    ]);
    return;
  }
  if (deCorreo(pregunta)) {
    burbuja("guia", [
      crear("p", { textContent: "El correo no se escribe en el formulario. Se pide una sola vez, cuando guardas tu plan por primera vez; con tu folio y ese correo puedes volver a abrir tu plan desde Herramientas → Modificar un plan guardado." }),
    ]);
    return;
  }
  const hallados = buscar(pregunta);
  const [primero, ...resto] = hallados;
  if (!primero || primero.enTitulo === 0) {
    burbuja("guia", [
      crear("p", { textContent: "Solo puedo ayudarte con los rubros y las opciones del Plan descriptivo. Prueba con el nombre de un rubro o de una opción, por ejemplo:" }),
      chips(SUGERENCIAS, (t) => mostrar(t)),
    ]);
    return;
  }
  respuesta(primero.doc, resto.filter((h) => h.enTitulo > 0).slice(0, 3).map((h) => h.doc));
}

function abrir() {
  panel.hidden = false;
  $("#asistente-abrir").setAttribute("aria-expanded", "true");
  if (!conversacion.childElementCount) {
    burbuja("guia", [
      crear("p", { textContent: "Hola. Pregúntame sobre cualquier rubro del Plan descriptivo o sobre las opciones de las listas (metodologías, actividades, recursos e instrumentos) y te respondo con lo que dice la Guía de llenado." }),
      chips(SUGERENCIAS, (t) => mostrar(t)),
    ]);
  }
  entrada.focus();
}
function cerrar() {
  panel.hidden = true;
  $("#asistente-abrir").setAttribute("aria-expanded", "false");
}

$("#asistente-abrir").addEventListener("click", () => (panel.hidden ? abrir() : cerrar()));
$("#asistente-cerrar").addEventListener("click", cerrar);
panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { cerrar(); $("#asistente-abrir").focus(); } });
$("#asistente-formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const pregunta = entrada.value.trim();
  if (!pregunta) return;
  entrada.value = "";
  mostrar(pregunta.slice(0, 300));
});
