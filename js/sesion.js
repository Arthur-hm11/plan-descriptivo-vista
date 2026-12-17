(function () {
  var raiz = document.documentElement;
  raiz.classList.add("cargando");
  setTimeout(function () { raiz.classList.remove("cargando"); }, 8000);
  var BASE = "plan-descriptivo:v1";
  try {
    var ss = window.sessionStorage, ls = window.localStorage;
    var abrir = new URLSearchParams(location.search).get("abrir") || "";
    if (/^PD-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(abrir) && ls.getItem("pd:abrir") === abrir && ls.getItem(BASE + ":" + abrir)) {
      ss.setItem("pd:ficha", ls.getItem("pd:abrir-ficha") || "");
      ls.removeItem("pd:abrir");
      ls.removeItem("pd:abrir-ficha");
      ss.setItem("pd:clave", BASE + ":" + abrir);
      ss.setItem("pd:folio", abrir);
      ss.setItem("pd:foto", "1");
      ss.setItem("pd:pestana", "1");
      history.replaceState(null, "", location.pathname);
    } else if (!ss.getItem("pd:pestana")) {
      for (var i = ls.length - 1; i >= 0; i--) {
        var k = ls.key(i);
        if (k === BASE || k.indexOf(BASE + ":") === 0 || k === "plan-descriptivo:folio" || k === "pd:abrir" || k === "pd:abrir-ficha") ls.removeItem(k);
      }
      ss.setItem("pd:pestana", "1");
    }
  } catch (e) {}
})();
