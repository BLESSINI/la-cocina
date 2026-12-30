/* La Cocina — Remate del Chef (no necesitas editar este archivo)
   Los beats salen solos de la carpeta REMATE de tu Drive (MP3 con tag + WAV sin tag). */
(async () => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const T = await fetch("data/tienda.json?v=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
const R = T.redes || {}, P = T.pagos || {};
const C = { backend: (window.CONFIG_TECNICO || {}).backend, paypal: P.paypal || "https://paypal.me/HEYBLESS", pct: +(P.comisionPorcentaje ?? 0.054), fija: +(P.comisionFija ?? 0.30), ig: R.instagram || "prod.bless" };
const IG = "https://ig.me/m/" + C.ig, aviso = m => window.hbToast && hbToast(m);
const PLAY = '<svg class="pl" viewBox="0 0 22 24" aria-hidden="true"><path d="M4 0l18 12L4 24z"/></svg><svg class="pa" viewBox="0 0 22 24" aria-hidden="true"><path d="M2 1h6v22H2zM14 1h6v22h-6z"/></svg>';
const CERRAR = '<button class="x" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16"/></svg></button>';
const trazo = d => `<svg class="${d[0]}" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d[1]}"/></svg>`;
$("#anio").textContent = new Date().getFullYear();
$("#redes").innerHTML = [["Instagram", "https://instagram.com/" + C.ig], ["Spotify", R.spotify], ["YouTube", R.youtube]].filter(x => x[1]).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`).join("");

let PRECIO = 15, BEATS = [], TOTAL = 0; const sel = [];
const FUEGOS = [["Fuego lento", "Hasta 94 BPM", b => b < 95], ["Fuego medio", "De 95 a 109 BPM", b => b >= 95 && b < 110], ["Fuego alto", "Desde 110 BPM", b => b >= 110]];
const paga = n => PRECIO * (n - Math.floor(n / 4));
const total = p => Math.ceil(((p + C.fija) / (1 - C.pct)) * 100) / 100;
const de = id => BEATS.find(b => b.id === id);
async function cargar() {
  try {
    // 1) copia rápida en la propia página (se sincroniza sola desde Drive); 2) respaldo: directo desde Drive
    let j = await fetch("data/remate.json?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!(j && j.beats && j.beats.length)) { j = await fetch(C.backend + "?remate=1&t=" + Date.now()).then(r => r.json()); if (!j || !j.ok) throw 0; }
    PRECIO = +j.precio || 15; BEATS = (j.beats || []).filter(b => b && b.id && b.nombre).sort((a, b) => (+a.bpm || 0) - (+b.bpm || 0)); TOTAL = +j.total || BEATS.length;
    if (j.terminos && j.terminos.length) $("#terminos").innerHTML = j.terminos.map(t => `<li>${esc(t)}</li>`).join("");
  } catch { $("#pizarra").innerHTML = '<p class="nada">No se pudo cargar la pizarra. Recarga la página en un momento.</p>'; return; }
  $("#precio").textContent = PRECIO; pintar();
}
function pintar() {
  for (let i = sel.length - 1; i >= 0; i--) if (!de(sel[i])) sel.splice(i, 1);
  $("#quedan").textContent = BEATS.length ? `Quedan ${BEATS.length} de ${TOTAL}.` : "";
  const g = FUEGOS.map(f => [f, BEATS.filter(b => f[2](+b.bpm || 100))]).filter(x => x[1].length);
  $("#pizarra").innerHTML = g.map(([f, bs], i) => `<div class="cur rv" style="transition-delay:${i * 90}ms"><h2>${f[0]}</h2><p class="g">${f[1]}</p>${bs.map(b => `<div class="fila"><button class="suena" data-play="${esc(b.id)}" aria-label="Reproducir ${esc(b.nombre)}"><span class="play">${PLAY}</span><span class="tx ln"><b>${esc(b.nombre)}</b><small>${esc(b.bpm || "")}</small></span></button>
    <button class="pon" data-pon="${esc(b.id)}"><span>${trazo(["no", "M7 1.5v11M1.5 7h11"])}${trazo(["si", "M2 7.5l3.5 3.5L12 3.5"])}</span></button></div>`).join("")}</div>`).join("") || '<p class="nada">Todo el remate se vendió. Vuelve pronto.</p>';
  $("#dock").hidden = !BEATS.length; bandeja(); sync(); window.hbMira && hbMira();
}
function bandeja() {
  const n = sel.length, ini = n ? Math.floor((n - 1) / 4) * 4 : 0;
  $$("[data-pon]").forEach(b => { const on = sel.includes(b.dataset.pon); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", (on ? "Quitar " : "Agregar ") + de(b.dataset.pon).nombre); });
  $("#puestos").innerHTML = [0, 1, 2, 3].map(k => { const b = de(sel[ini + k]); return b ? `<button class="si" data-quita="${esc(b.id)}" aria-label="Quitar ${esc(b.nombre)}"><span>${esc(b.nombre)}</span></button>` : `<button disabled><span>${k === 3 ? "Gratis" : ""}</span></button>`; }).join("");
  $("#sub").textContent = "$" + paga(n);
  $("#aviso").textContent = !n ? "Elige tus beats" : n % 4 === 0 ? `Ahorras $${n / 4 * PRECIO}` : n % 4 === 3 ? "Agrega 1 gratis" : n + (n === 1 ? " beat" : " beats");
}
function pon(id) { const i = sel.indexOf(id); i < 0 ? sel.push(id) : sel.splice(i, 1); bandeja(); if (i < 0 && sel.length % 4 === 0) aviso(de(id).nombre + " va gratis"); }

/* audio */
const audio = $("#audio"), blobs = {}; let suena = null, media = false;
const INI = {}; fetch("data/ondas.json?v=" + Date.now()).then(r => r.json()).then(o => { for (const k in o) if (o[k][2]) INI[k] = o[k][2]; }).catch(() => {});   // segundo en que empieza cada beat
async function respaldo(b) {   // si el archivo no suena, se pide al programa de entregas
  if (!b.pid) return aviso("No se pudo reproducir");
  try { if (!blobs[b.id]) { const j = await fetch(C.backend + "?audio=" + encodeURIComponent(b.pid)).then(r => r.json()); if (!j.ok) throw 0; blobs[b.id] = URL.createObjectURL(new Blob([Uint8Array.from(atob(j.b64), c => c.charCodeAt(0))], { type: j.mime || "audio/mpeg" })); }
    if (suena === b.id) { audio.src = blobs[b.id]; audio.play().catch(() => {}); } } catch { aviso("No se pudo reproducir"); }
}
function tocar(id) {
  const b = de(id); if (!b) return;
  if (suena === id) { audio.paused ? audio.play().catch(() => {}) : audio.pause(); return; }
  suena = id; audio.onerror = () => { audio.onerror = null; if (suena === id) respaldo(b); };
  const i = INI[b.audio] || 0; media = !!i; audio.src = (blobs[id] || b.audio) + (i ? "#t=" + i : "");
  if (i) audio.addEventListener("loadedmetadata", () => { if (suena === id && i < audio.duration && Math.abs(audio.currentTime - i) > 1) audio.currentTime = i; }, { once: true });
  audio.play().catch(() => {}); sync();
}
function sync() { $$("[data-play]").forEach(b => { const on = b.dataset.play === suena && !audio.paused; b.classList.toggle("on", on); b.setAttribute("aria-label", (on ? "Pausar " : "Reproducir ") + (de(b.dataset.play) || {}).nombre); }); }
["play", "pause", "ended"].forEach(e => audio.addEventListener(e, sync));
audio.addEventListener("ended", () => { if (media) { media = false; audio.currentTime = 0; audio.play().catch(() => {}); } });   // empezó en la mejor parte: al terminar suena completo desde el inicio

/* la cuenta */
let M = { nombre: "", artista: "", correo: "", ok: false }, code = "", t0 = 0, ultimo = 0, enviando = false, regreso = null;
const abierta = () => $("#velo").classList.contains("ver"), foco = s => { const e = $(s); if (e) e.focus({ preventScroll: true }); };
function abrir() { if (!abierta()) regreso = document.activeElement; $("#velo").classList.add("ver"); document.body.style.overflow = "hidden"; $("#hoja").scrollTop = 0; foco("#hoja"); }
function cerrar() { if (!abierta() || enviando) return; $("#velo").classList.remove("ver"); document.body.style.overflow = ""; if (regreso && regreso.isConnected) regreso.focus({ preventScroll: true }); }
function cuenta() {
  if (!sel.length) { aviso("Elige al menos un beat"); return; }
  code = code || "HB-" + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "0"); t0 = t0 || Date.now();
  const n = sel.length, p = paga(n), t = total(p);
  $("#hoja").innerHTML = `<div class="hh"><h2>La cuenta</h2>${CERRAR}</div>
    <div class="cta">${sel.map((id, k) => `<div><span><b>${esc(de(id).nombre)}</b></span><span>${k % 4 === 3 ? "Gratis" : "$" + PRECIO}</span></div>`).join("")}<div><span>Comisión PayPal</span><span>$${(t - p).toFixed(2)}</span></div><div class="fin"><span>Total</span><span>$${t.toFixed(2)}</span></div></div>
    <label class="campo"><span>Tu nombre</span><input id="f-nombre" autocomplete="name" value="${esc(M.nombre)}" aria-describedby="e-nombre"><em id="e-nombre" role="alert"></em></label>
    <label class="campo"><span>Nombre artístico <i>(opcional)</i></span><input id="f-artista" value="${esc(M.artista)}"></label>
    <div class="trampa" aria-hidden="true"><label>No llenes este campo <input id="f-web" tabindex="-1" autocomplete="off"></label></div>
    <label class="campo"><span>Tu correo, ahí te llegan los WAV</span><input id="f-correo" type="email" inputmode="email" autocomplete="email" value="${esc(M.correo)}" aria-describedby="e-correo"><em id="e-correo" role="alert"></em></label>
    <div class="campo"><label class="acepta"><input type="checkbox" id="f-ok"${M.ok ? " checked" : ""} aria-describedby="e-ok"><span>Acepto los términos del remate: venta exclusiva, WAV sin tag, sin stems y sin devoluciones.</span></label><em id="e-ok" role="alert"></em></div>
    <div class="pasos"><p>1. Paga en PayPal, el monto ya va puesto. En la nota escribe tu código <span class="codigo">${code}</span>.</p><a class="btn" id="a-pp" href="${esc(C.paypal.replace(/\/+$/, ""))}/${t.toFixed(2)}USD" target="_blank" rel="noopener" data-paypal>Pagar $${t.toFixed(2)} en PayPal</a>
    <p>2. Cuando hayas pagado, avísanos aquí para preparar tu pedido.</p><button class="btn claro" id="a-ya" data-enviar>Ya pagué, enviar pedido</button></div>
    <p class="chico">¿Pagas en soles? <a href="${IG}" target="_blank" rel="noopener">Escríbeme por Instagram</a>.</p>
    <p class="chico">Revisa también los <a href="terminos.html" target="_blank">términos y privacidad</a>.</p>`;
  [["f-nombre", "nombre"], ["f-artista", "artista"], ["f-correo", "correo"]].forEach(([id, k]) => $("#" + id).addEventListener("input", e => { M[k] = e.target.value.trim(); marcar(id, ""); }));
  $("#f-ok").addEventListener("change", e => { M.ok = e.target.checked; marcar("f-ok", ""); });
  abrir();
}
function marcar(id, m) { const e = $("#" + id); if (!e) return; e.classList.toggle("mal", !!m); m ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid"); const r = $("#e-" + id.slice(2)); if (r) r.textContent = m; }
function datosOk() {
  M.nombre = $("#f-nombre").value.trim(); M.artista = $("#f-artista").value.trim(); M.correo = $("#f-correo").value.trim();
  const er = { "f-nombre": M.nombre.length < 2 ? "Escribe tu nombre." : "", "f-correo": !M.correo ? "Escribe el correo donde recibirás tus archivos." : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(M.correo) ? "" : "Revisa el correo: debe ser como nombre@gmail.com.", "f-ok": $("#f-ok").checked ? "" : "Acepta los términos para continuar." };
  Object.entries(er).forEach(([k, v]) => marcar(k, v)); const mal = Object.keys(er).find(k => er[k]);
  if (mal) { const e = $("#" + mal); e.focus({ preventScroll: true }); e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  return !mal;
}
const publico = m => (m && m.length < 160 && !/exception|error:|typeerror|referenceerror|\.gs|line \d|línea \d|script\.google|stack|undefined|null/i.test(m)) ? m : "";
const fin = (t, h) => { $("#hoja").innerHTML = `<div class="hh" style="margin:0"><span></span>${CERRAR}</div><div class="fin-ok"><h2>${t}</h2>${h}</div>`; $("#hoja").scrollTop = 0; foco("#hoja"); };
const recibido = () => { fin("¡Pedido recibido!", `<p>Gracias, <b>${esc(M.nombre)}</b>. Tu pedido <b class="codigo">${esc(code)}</b> ya está en la cocina.</p><p>Apenas confirme tu pago en PayPal, tus WAV sin tag te llegan a <b>${esc(M.correo)}</b>. Revisa también la carpeta de spam.</p><button class="btn" data-cerrar>Seguir escuchando</button>`); sel.length = 0; code = ""; bandeja(); };
async function enviar() {
  if (!datosOk()) return;
  if (Date.now() - ultimo < 30000) { aviso("Espera unos segundos antes de reenviar"); return; }
  const hp = $("#f-web").value, ms = Date.now() - t0; if (hp) { recibido(); return; }   // es un bot: no se manda nada
  ultimo = Date.now(); enviando = true;
  $("#hoja").innerHTML = '<div class="fin-ok" role="status" style="padding:60px 0"><div class="gira"></div><p>Enviando tu pedido…</p></div>';
  let er = "";
  try { const r = await fetch(C.backend, { method: "POST", body: JSON.stringify({ action: "pedido", tipo: "remate", ids: [...sel], nombre: M.nombre, artista: M.artista, correo: M.correo, code, terminos: true, hp, ms }) }).then(r => r.json()); if (!r.ok) er = publico(r.error) || "No pudimos enviar tu pedido."; }
  catch { er = "No pudimos enviar tu pedido."; }
  enviando = false; if (!er) return recibido();
  ultimo = 0; fin("Algo falló", `<p>${esc(er)}</p><p>Si ya pagaste, tu pago está a salvo: escríbeme por Instagram con el código <b class="codigo">${esc(code)}</b> y lo resolvemos.</p><button class="btn" data-reintentar>Volver a intentar</button><a class="btn claro" href="${IG}" target="_blank" rel="noopener">Escribir por Instagram</a>`);
  if (/vendió|ya no está/.test(er)) cargar();
}
document.addEventListener("click", e => {
  if (e.target === $("#velo")) return cerrar();
  const t = e.target.closest("[data-play],[data-pon],[data-quita],#pedir,[data-cerrar],[data-paypal],[data-enviar],[data-reintentar]"); if (!t) return; const d = t.dataset;
  if (d.play !== undefined) tocar(d.play); else if (d.pon !== undefined) pon(d.pon); else if (d.quita !== undefined) pon(d.quita);
  else if (t.id === "pedir") cuenta(); else if (d.cerrar !== undefined) cerrar(); else if (d.enviar !== undefined) enviar(); else if (d.reintentar !== undefined) sel.length ? cuenta() : cerrar();
  else if (d.paypal !== undefined) { if (!datosOk()) e.preventDefault(); else { $("#a-pp").classList.add("claro"); $("#a-ya").className = "btn rojo"; } }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") cerrar(); if (e.key !== "Tab" || !abierta()) return;
  const f = $$("#hoja button,#hoja a[href],#hoja input").filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent), a = document.activeElement, i = f.indexOf(a); if (!f.length) return e.preventDefault();
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || !$("#hoja").contains(a))) { e.preventDefault(); f[0].focus(); }
});
cargar();
})();
