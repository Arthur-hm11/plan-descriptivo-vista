const $ = (s) => document.querySelector(s);
const MARCA = "pd:recorrido";

const PASOS = [
  { el: ".menu", icono: "📋", pose: "senala", titulo: "Secciones del plan",
    texto: "¡Aquí empieza tu plan! Son 7 secciones y puedes llenarlas en el orden que quieras. Cuando completes una, verás una ✓." },
  { el: ".avance", icono: "📊", pose: "senala", titulo: "Tu avance",
    texto: "Esta barra se va llenando conforme avanzas. ¡Mira cómo crece con cada sección!" },
  { el: "#formulario", icono: "✍️", pose: "senala", titulo: "El formulario",
    texto: "Aquí escribes los datos de la sección en la que estás. Los campos con * son obligatorios." },
  { el: ".guia", icono: "💡", pose: "piensa", titulo: "Guía de llenado",
    texto: "¿No sabes qué poner? Haz clic en un campo y aquí verás qué te pide, una recomendación y un ejemplo." },
  { el: ".acciones", icono: "✅", pose: "senala", titulo: "Revisar y avanzar",
    texto: "«Revisar sección» te avisa qué te falta. «Siguiente sección» te lleva a la que sigue." },
  { el: "#barra-guardar", icono: "💾", pose: "senala", titulo: "Guardar mi plan",
    texto: "Guarda cuando quieras. La primera vez te damos un folio: anótalo junto con tu correo, ¡son tu llave para volver a abrir tu plan!" },
  { el: "#barra-enviar", icono: "📤", pose: "senala", titulo: "Enviar a revisión",
    texto: "Cuando termines, envía tu plan a la Coordinación Académica. Si falta algo, te digo qué es y en qué sección." },
  { el: "#herramientas", abrir: true, icono: "🧰", pose: "senala", titulo: "Herramientas",
    texto: "Aquí tienes la hoja final de tu plan (para verla, imprimirla o guardarla en PDF) y «Modificar un plan guardado», que lo abre con tu folio y tu correo." },
  { el: "#menu-video", ver: "#herramientas", abrir: true, video: true, icono: "🎬", pose: "saluda", titulo: "Video tutorial",
    texto: "¿Prefieres que te lo expliquen? Hay un video que te muestra paso a paso cómo llenar tu plan. Puedes verlo completo o ir directo a la parte que necesites." },
  { el: "#asistente-abrir", icono: "💬", pose: "senala", titulo: "Pregúntale a la Guía",
    texto: "¿Te surgió una duda? Escríbela aquí y te contesto con lo que dice la Guía de llenado." },
  { icono: "🎉", pose: "celebra", titulo: "¡Listo, ya sabes usarlo!", final: true, video: true,
    texto: "Ya conoces el Plan descriptivo digital. Cuando quieras, repite este recorrido o mira el video en «Herramientas»." },
];

const movimiento = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
const visible = (el) => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
const recordar = () => { try { localStorage.setItem(MARCA, "visto"); } catch {  } };
const yaLoVio = () => { try { return localStorage.getItem(MARCA) === "visto"; } catch { return true; } };

function crear(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
function boton(clase, texto, accion) {
  const b = crear("button", clase, texto);
  b.type = "button";
  b.addEventListener("click", accion);
  return b;
}

const DIBUJO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 128"><g class="persona-cuerpo"><g fill="#9B2247"><path d="M80 62 L114 40 L108 52 L82 70 Z"/><path d="M82 72 L112 56 L104 67 L84 80 Z" fill="#611232"/><path d="M84 82 L108 74 L98 84 L84 90 Z" fill="#9B2247"/></g><ellipse cx="60" cy="74" rx="22" ry="26" fill="#611232"/><path d="M41 58 Q43 84 57 92 Q50 74 51 57 Z" fill="#A57F2C"/><ellipse cx="47" cy="66" rx="6.5" ry="10" fill="#E6D194" opacity=".65"/><circle cx="48" cy="46" r="17" fill="#9B2247"/><path d="M34 37 Q46 29 60 35 Q49 33 39 42 Z" fill="#611232"/><path d="M33 44 L3 50 L4 54 L34 50 Z" fill="#2E2A2C"/><g class="persona-brazo"><path d="M59 55 Q93 57 106 93 Q79 83 59 70 Z" fill="#9B2247" opacity=".92"/><path d="M63 60 Q85 65 98 88" stroke="#611232" stroke-width="2" fill="none" opacity=".45"/></g><g class="persona-ojos"><circle cx="46" cy="42" r="4" fill="#FFFFFF"/><circle cx="45.4" cy="42" r="2.4" fill="#161A1D"/><circle cx="44.5" cy="41.1" r=".9" fill="#FFFFFF"/></g></g></svg>';
function persona(pose = "saluda") {
  const s = document.importNode(new DOMParser().parseFromString(DIBUJO, "image/svg+xml").documentElement, true);
  s.setAttribute("class", `persona-guia persona-guia--${pose}`);
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  return s;
}

function confeti() {
  if (!movimiento()) return;
  const c = crear("canvas", "recorrido-confeti");
  c.setAttribute("aria-hidden", "true");
  document.body.append(c);
  const ctx = c.getContext("2d"), dpr = window.devicePixelRatio || 1;
  const W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
  const colores = ["#611232", "#9B2247", "#CE92A6", "#A57F2C", "#E6D194", "#FBF6F8", "#FFFFFF"];
  const piezas = Array.from({ length: 160 }, () => ({
    x: W / 2 + (Math.random() - .5) * 120, y: H * .45,
    vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 5,
    w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, g: Math.random() * Math.PI, vg: (Math.random() - .5) * .3,
    color: colores[Math.floor(Math.random() * colores.length)],
  }));
  const inicio = performance.now();
  (function cuadro(t) {
    const pasado = t - inicio;
    ctx.clearRect(0, 0, W, H);
    for (const p of piezas) {
      p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.g += p.vg;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.g);
      ctx.globalAlpha = Math.max(0, 1 - pasado / 3200);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.g)));
      ctx.restore();
    }
    if (pasado < 3200) requestAnimationFrame(cuadro); else c.remove();
  })(inicio);
}

function verVideo() {
  recordar();
  quitar();
  $("#menu-video")?.click();
  $("#vista-video")?.scrollIntoView({ block: "start" });
}

let capa, luz, tarjeta, pasos = [], i = 0, cuadro = 0, antesFoco = null;

function armar() {
  capa = crear("div", "recorrido-capa");
  luz = crear("div", "recorrido-luz");
  tarjeta = crear("div", "recorrido-tarjeta");
  tarjeta.setAttribute("role", "dialog");
  tarjeta.setAttribute("aria-modal", "true");
  tarjeta.setAttribute("aria-labelledby", "recorrido-titulo");
  tarjeta.setAttribute("aria-describedby", "recorrido-texto");
  luz.setAttribute("aria-hidden", "true");
  capa.setAttribute("aria-hidden", "true");

  for (const e of [capa, tarjeta]) e.addEventListener("click", (ev) => ev.stopPropagation());
  capa.addEventListener("mousedown", (ev) => ev.preventDefault());
  document.body.append(capa, luz, tarjeta);
}

function quitar() {
  cancelAnimationFrame(cuadro);
  window.removeEventListener("resize", acomodar);
  window.removeEventListener("scroll", acomodar, true);
  document.removeEventListener("keydown", teclas, true);
  capa?.remove(); luz?.remove(); tarjeta?.remove();
  capa = luz = tarjeta = null;
  const h = $("#herramientas"); if (h) h.open = false;
  document.documentElement.classList.remove("recorrido-activo");
  antesFoco?.focus?.();
}

function rectDe(p) {
  const el = p.el && $(p.el);
  if (!el || !visible(el)) return null;
  let r = el.getBoundingClientRect();
  if (p.abrir && p.el === "#herramientas") {
    const m = el.querySelector(".herramientas__menu");
    if (m && visible(m)) {
      const r2 = m.getBoundingClientRect();
      const izq = Math.min(r.left, r2.left), arr = Math.min(r.top, r2.top);
      r = { left: izq, top: arr, right: Math.max(r.right, r2.right), bottom: Math.max(r.bottom, r2.bottom) };
    }
  }
  return r;
}

function acomodar() {
  cancelAnimationFrame(cuadro);
  cuadro = requestAnimationFrame(() => {
    if (!tarjeta) return;
    const p = pasos[i], r = rectDe(p);
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, M = 8, G = 16;
    if (!r) {
      luz.classList.add("recorrido-luz--nada");
      tarjeta.classList.add("recorrido-tarjeta--centro");
      tarjeta.classList.remove("recorrido-tarjeta--arriba");
      tarjeta.style.left = tarjeta.style.top = "";
      return;
    }
    luz.classList.remove("recorrido-luz--nada");
    tarjeta.classList.remove("recorrido-tarjeta--centro");

    const L = Math.max(r.left - M, 4), T = Math.max(r.top - M, 4);
    const R = Math.min(r.right + M, vw - 4), B = Math.min(r.bottom + M, vh - 4);
    Object.assign(luz.style, { left: L + "px", top: T + "px", width: Math.max(R - L, 0) + "px", height: Math.max(B - T, 0) + "px" });

    tarjeta.classList.toggle("recorrido-tarjeta--arriba", (T + B) / 2 > vh / 2);

    const w = tarjeta.offsetWidth, h = tarjeta.offsetHeight;
    const lugares = [
      { x: R + G, y: T, cabe: vw - R - G >= w + 4 },
      { x: L, y: B + G, cabe: vh - B - G >= h + 4 },
      { x: L, y: T - G - h, cabe: T - G >= h + 4 },
      { x: L - G - w, y: T, cabe: L - G >= w + 4 },
    ];
    const l = lugares.find((x) => x.cabe);
    let x, y;
    if (l) { x = l.x; y = l.y; }
    else { x = (vw - w) / 2; y = vh - h - 16; }
    x = Math.min(Math.max(x, 12), vw - w - 12);
    y = Math.min(Math.max(y, 12), vh - h - 12);
    tarjeta.style.left = x + "px";
    tarjeta.style.top = y + "px";
  });
}

function pintar() {
  const p = pasos[i], ultimo = i === pasos.length - 1;
  const h = $("#herramientas");
  if (h) h.open = !!p.abrir;
  tarjeta.replaceChildren();

  const cabeza = crear("div", "recorrido-tarjeta__cabeza");
  const icono = crear("span", "recorrido-tarjeta__icono", p.icono);
  icono.setAttribute("aria-hidden", "true");
  const cuenta = crear("p", "recorrido-tarjeta__cuenta", `Paso ${i + 1} de ${pasos.length}`);
  const barra = crear("div", "recorrido-barra");
  barra.setAttribute("aria-hidden", "true");
  const relleno = crear("div", "recorrido-barra__relleno");
  relleno.style.width = `${(i / pasos.length) * 100}%`;
  barra.append(relleno);
  const cuentaYBarra = crear("div", "recorrido-tarjeta__progreso");
  cuentaYBarra.append(cuenta, barra);
  cabeza.append(icono, cuentaYBarra);

  const cuerpo = crear("div", "recorrido-tarjeta__cuerpo");
  const titulo = crear("h2", "recorrido-tarjeta__titulo", p.titulo); titulo.id = "recorrido-titulo";
  const texto = crear("p", "recorrido-tarjeta__texto", p.texto); texto.id = "recorrido-texto";
  const palabras = crear("div", "recorrido-tarjeta__palabras");
  palabras.append(titulo, texto);
  if (p.video) palabras.append(boton("recorrido-boton-video", "▶ Ver el video ahora", verVideo));
  cuerpo.append(persona(p.pose), palabras);

  const botones = crear("div", "recorrido-tarjeta__botones");
  const salir = boton("boton boton--fantasma recorrido-saltar", "Salir", cerrar);
  const atras = boton("boton boton--secundario", "‹ Atrás", () => ir(i - 1));
  const sig = boton("boton boton--primario", ultimo ? "¡Empezar mi plan!" : "Siguiente ›", () => (ultimo ? cerrar() : ir(i + 1)));
  atras.disabled = i === 0;
  salir.hidden = ultimo;
  botones.append(salir, crear("span", "recorrido-tarjeta__espacio"), atras, sig);

  tarjeta.append(cabeza, cuerpo, botones);

  tarjeta.classList.remove("recorrido-tarjeta--entra");
  void tarjeta.offsetWidth;
  tarjeta.classList.add("recorrido-tarjeta--entra");
  requestAnimationFrame(() => { relleno.style.width = `${((i + 1) / pasos.length) * 100}%`; });

  const el = p.el && $(p.el);
  if (el && visible(el)) el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  acomodar();
  sig.focus({ preventScroll: true });
  if (p.final) confeti();
}

function ir(n) { if (n >= 0 && n < pasos.length) { i = n; pintar(); } }
function cerrar() { recordar(); quitar(); }

function teclas(e) {
  if (!tarjeta) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); i === pasos.length - 1 ? cerrar() : ir(i + 1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); ir(i - 1); }
  else if (e.key === "Tab") {
    const b = [...tarjeta.querySelectorAll("button:not([disabled]):not([hidden])")];
    if (!b.length) return;
    const k = b.indexOf(document.activeElement);
    e.preventDefault();
    b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
  }
}

export function empezar() {
  if (tarjeta) return;

  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  if ($("#vista-seccion")?.hidden) $("#volver-seccion")?.click();
  const asis = $("#asistente"); if (asis && !asis.hidden) $("#asistente-cerrar")?.click();

  pasos = PASOS.filter((p) => !p.el || visible($(p.ver || p.el)));
  i = 0;
  antesFoco = document.activeElement;
  document.documentElement.classList.add("recorrido-activo");
  armar();
  window.addEventListener("resize", acomodar);
  window.addEventListener("scroll", acomodar, true);
  document.addEventListener("keydown", teclas, true);
  pintar();
}

function ofrecer() {
  const d = crear("dialog", "recorrido-bienvenida");
  d.setAttribute("aria-labelledby", "bienvenida-titulo");
  d.setAttribute("aria-describedby", "bienvenida-texto");
  const cerrarX = boton("nube__cerrar recorrido-bienvenida__cerrar", "×", () => d.close());
  cerrarX.setAttribute("aria-label", "Cerrar");
  const arriba = crear("div", "recorrido-bienvenida__arriba");
  arriba.append(persona("saluda"));
  const t = crear("h2", "recorrido-bienvenida__titulo", "¡Hola! 👋"); t.id = "bienvenida-titulo";
  const texto = crear("p", "recorrido-bienvenida__texto",
    "Te acompaño en un recorrido rápido (menos de 1 minuto) para que conozcas cómo llenar tu Plan descriptivo."); texto.id = "bienvenida-texto";
  const nota = crear("p", "recorrido-bienvenida__nota", "🎬 También hay un video que explica paso a paso el llenado.");
  const si = boton("boton boton--primario boton--grande", "¡Sí, vamos!", () => { d.close(); empezar(); });
  const video = boton("boton boton--secundario", "▶ Prefiero ver el video", () => { d.close(); verVideo(); });
  const no = boton("boton boton--fantasma", "Ahora no", () => d.close());
  const botones = crear("div", "recorrido-bienvenida__botones");
  botones.append(si, video, no);
  const pie = crear("p", "recorrido-bienvenida__pie", "Puedes verlo cuando quieras en «Herramientas → Recorrido guiado».");
  d.append(cerrarX, arriba, t, texto, nota, botones, pie);
  document.body.append(d);
  d.addEventListener("close", () => { recordar(); d.remove(); });
  d.showModal();
  si.focus();
}

$("#menu-recorrido")?.addEventListener("click", () => empezar());

function cuandoEsteListo(fn, intentos = 0) {
  const listo = $("#menu-secciones")?.children.length && !document.documentElement.classList.contains("cargando");
  if (listo) return fn();
  if (intentos < 100) setTimeout(() => cuandoEsteListo(fn, intentos + 1), 100);
}
cuandoEsteListo(() => {
  let planAbierto = false;
  try { planAbierto = !!sessionStorage.getItem("pd:folio"); } catch {  }
  if (yaLoVio() || planAbierto || document.querySelector("dialog[open]") || document.body.classList.contains("plan-bloqueado")) return;
  ofrecer();
});
