/* La Cocina — efecto de enfoque al bajar y avisos cortos (no necesitas editar este archivo) */
(() => {
  document.documentElement.classList.add("js");
  const o = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); o.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }) : null;
  window.hbMira = () => document.querySelectorAll(".rv:not(.in)").forEach(el => o ? o.observe(el) : el.classList.add("in"));
  let pila;
  window.hbToast = msg => {
    if (!msg) return;
    if (!pila) { pila = document.createElement("div"); pila.className = "hb-toasts"; pila.setAttribute("role", "status"); document.body.appendChild(pila); }
    const t = document.createElement("div"); t.className = "hb-toast"; t.textContent = msg; pila.appendChild(t);
    while (pila.children.length > 2) pila.firstChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("in")));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 350); }, 2200);
  };
  document.addEventListener("DOMContentLoaded", window.hbMira);
})();
