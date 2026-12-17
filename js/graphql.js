const PUNTO = "graphql";

const ESTADO = "estado { estado nombre comentario secciones cambio }";
const OPERACIONES = {
  estadoPlan: `query estadoPlan($folio: String!, $correo: String!, $ficha: String!) {
    estadoPlan(folio: $folio, correo: $correo, ficha: $ficha) { folio ${ESTADO} } }`,
  planesPendientes: `query planesPendientes($clave: String!) {
    planesPendientes(clave: $clave) { numero curso persona estado nombre cambio } }`,
  guardarPlan: `mutation guardarPlan($datos: JSON!, $folio: String, $ficha: String) {
    guardarPlan(datos: $datos, folio: $folio, ficha: $ficha) { folio ficha guardado ${ESTADO} } }`,
  abrirPlan: `mutation abrirPlan($folio: String, $correo: String, $numero: Int, $clave: String) {
    abrirPlan(folio: $folio, correo: $correo, numero: $numero, clave: $clave) { folio numero ficha datos guardado curso persona ${ESTADO} } }`,
  enviarRevision: `mutation enviarRevision($folio: String!, $correo: String!, $ficha: String!) {
    enviarRevision(folio: $folio, correo: $correo, ficha: $ficha) { folio ${ESTADO} } }`,
  revisarPlan: `mutation revisarPlan($numero: Int!, $clave: String!, $estado: String!, $comentario: String, $secciones: JSON) {
    revisarPlan(numero: $numero, clave: $clave, estado: $estado, comentario: $comentario, secciones: $secciones) { numero ${ESTADO} } }`,
  cerrarPlan: `mutation cerrarPlan($folio: String!, $ficha: String!) { cerrarPlan(folio: $folio, ficha: $ficha) }`,
};

const cuerpo = (nombre, variables) => JSON.stringify({ query: OPERACIONES[nombre], operationName: nombre, variables });

export async function pedir(nombre, variables, sinConexion = "No hay conexión con el servidor de la página. Revisa tu internet e intenta de nuevo.") {
  try {
    const r = await fetch(PUNTO, { method: "POST", headers: { "Content-Type": "application/json" }, body: cuerpo(nombre, variables) });
    const j = await r.json().catch(() => ({}));
    if (j.errors?.length || !j.data) {
      const m = j.errors?.[0]?.message ?? j.message;
      return { ok: false, error: m && m !== "Unexpected error." ? m : "No se pudo completar. Intenta de nuevo." };
    }
    const resultado = j.data[nombre];
    return Array.isArray(resultado) ? { ok: true, planes: resultado } : { ok: true, ...resultado };
  } catch {
    return { ok: false, error: sinConexion };
  }
}

export function avisarCierre(variables) {
  const b = new Blob([cuerpo("cerrarPlan", variables)], { type: "application/json" });
  if (!navigator.sendBeacon?.(PUNTO, b)) fetch(PUNTO, { method: "POST", headers: { "Content-Type": "application/json" }, body: b, keepalive: true }).catch(() => {});
}

function avisoSinServicio() {
  if (document.getElementById("aviso-sin-servicio")) return;
  const caja = document.createElement("div");
  caja.id = "aviso-sin-servicio";
  caja.setAttribute("role", "alert");
  Object.assign(caja.style, { margin: "16px auto", maxWidth: "760px", padding: "16px 20px", border: "2px solid var(--guinda-700, #9B2247)",
    borderRadius: "8px", background: "#fff", color: "var(--texto, #161A1D)", fontSize: "1.05rem", lineHeight: "1.5", textAlign: "center" });
  const titulo = document.createElement("strong");
  titulo.textContent = "El servicio no está disponible en este momento.";
  Object.assign(titulo.style, { display: "block", color: "var(--guinda-900, #611232)", fontSize: "1.15rem", marginBottom: "4px" });
  const texto = document.createElement("span");
  texto.textContent = "Intenta de nuevo en unos minutos. Si ya habías guardado tu plan, no se perdió.";
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = "Volver a intentar";
  Object.assign(boton.style, { display: "block", margin: "12px auto 0", padding: "8px 18px", border: "0", borderRadius: "6px",
    background: "var(--guinda-900, #611232)", color: "#fff", fontFamily: "inherit", fontSize: "1rem", fontWeight: "700", cursor: "pointer" });
  boton.addEventListener("click", () => location.reload());
  caja.append(titulo, texto, boton);
  (document.querySelector("main") ?? document.body).prepend(caja);
}

let fijos;
const leer = (n) => fetch(`datos/${n}.json`).then((r) => { if (!r.ok) throw new Error("Sin datos"); return r.json(); });
export function datosFijos() {
  fijos ??= Promise.all([leer("guia"), leer("formulario"), leer("video")])
    .then(([guia, formulario, video]) => ({ guia, formulario, video, servicio: { guardado: false } }))
    .catch((e) => { avisoSinServicio(); throw e; });
  return fijos;
}
