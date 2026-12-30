/* La Cocina — HEY BLESS! — lógica de la tienda (no necesitas editar este archivo)
   Los datos se leen de data/*.json, que se editan en Pages CMS */
(async () => {
const cargar = p => fetch(p + "?v=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
const [TIENDA, BEATS_JSON, KITS_JSON, REM_JSON, ONDAS_JSON] = await Promise.all(["tienda", "beats", "kits", "remate", "ondas"].map(f => cargar(`data/${f}.json`)));
const T = TIENDA || {}, P = T.pagos || {}, R = T.redes || {}, ONDAS = ONDAS_JSON || {};
const REMATE = ((REM_JSON && REM_JSON.beats) || []).filter(x => x && x.id && x.nombre);   // el regalo del 2x1 sale del Remate
const PAGE = document.body.dataset.page;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const plano = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const slug = s => plano(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const asset = p => { if (!p) return ""; p = String(p).replace(/^\/+/, ""); if (/^https?:/i.test(p)) return p; try { return encodeURI(decodeURI(p)); } catch { return encodeURI(p); } };
// "ELLA QUIERE" -> "Ella Quiere"; los nombres con mayúsculas propias (dMntE) no se tocan
const bonito = n => { n = String(n).trim(); return n.length > 3 && n === n.toUpperCase() && n !== n.toLowerCase() ? n.toLowerCase().replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1)) : n; };

const C = Object.assign({}, window.CONFIG_TECNICO || {}, { paypal: P.paypal || "https://paypal.me/HEYBLESS", ig: R.instagram || "prod.bless",
  pct: +(P.comisionPorcentaje ?? 0.054), fija: +(P.comisionFija ?? 0.30) });
// descuento solo para la Exclusiva, los beats personalizados y Mix & Master (se prende y apaga en Pages CMS). Mientras está prendido, el 2x1 descansa
const DESC = T.descuento && T.descuento.activo && +T.descuento.porcentaje > 0 && +T.descuento.porcentaje < 100 ? { ...T.descuento, pct: +T.descuento.porcentaje } : null;
const mitad = n => DESC ? Math.round(n * (100 - DESC.pct)) / 100 : n;
const rebaja = l => l.exclusiva ? mitad(+l.precio) : +l.precio;
const LIC = (T.licencias || []).map(l => ({ ...l, precio: rebaja(l), antes: rebaja(l) < +l.precio ? +l.precio : 0, archivos: [].concat(l.archivos || ["mp3"]).map(a => String(a).toUpperCase()), incluye: l.incluye || [] }));
const PROMO = T.promo && T.promo.activa && !DESC ? T.promo : null;
// segundo en que empieza a sonar cada beat: el que escribas en Pages CMS ("Empieza en", ej. 0:45) o, si está vacío, el que se midió (data/ondas.json)
const inicio = (x, m) => { const p = String(x ?? "").trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/); return p ? (+p[1] || 0) * 60 + +p[2] : +m || 0; };
const BEATS = (BEATS_JSON || []).filter(b => b && b.nombre).map((b, i) => ({ ...b, key: "b" + i, id: b.id || slug(b.nombre), nombre: bonito(b.nombre), bpm: b.bpm ? +b.bpm : "", tags: (b.tags || []).filter(Boolean), onda: ONDAS[b.audio], ini: inicio(b.inicio, (ONDAS[b.audio] || [])[2]), audio: asset(b.audio) }));
const VENTA = BEATS.filter(b => !b.vendido).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
const KITS = (KITS_JSON || []).filter(k => k && k.nombre).map((k, i) => ({ ...k, id: k.id || slug(k.nombre), precio: +k.precio, portada: asset(k.portada), artes: (k.artes || []).map(asset).filter(Boolean),
  demos: (k.demos || []).map((d, j) => ({ ...d, key: `k${i}-${j}`, nombre: d.titulo, sub: d.detalle || d.grupo || "", audio: asset(d.audio) })), specs: (k.specs || []).map(x => Array.isArray(x) ? x : [x.etiqueta, x.valor]) }));
const temas = (l, p) => (l || []).map((w, i) => ({ ...w, key: p + i, nombre: w.titulo, sub: w.artista, audio: asset(w.audio) }));
const MM = T.mixmaster || {}, PERS = T.personalizado || {}, WORKS = temas(T.trabajos, "t"), MIXW = temas(MM.trabajos, "m");
const PISTAS = {};
[...BEATS, ...WORKS, ...MIXW].forEach(t => PISTAS[t.key] = t);
KITS.forEach(k => k.demos.forEach(d => PISTAS[d.key] = { ...d, kit: k }));

const IG = "https://ig.me/m/" + C.ig;
const AUTO = !!(C.backend && C.paypalClientId);   // cobro verificado por PayPal; vacío = PayPal.me + aprobación por correo
let tasa = +(P.tipoCambioRespaldo || 3.8), tasaHoy = false;
const total = p => Math.ceil(((p + C.fija) / (1 - C.pct)) * 100) / 100;
const usd = n => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const usd2 = n => "$" + n.toFixed(2);
const BASE = LIC.length ? LIC.reduce((a, l) => l.precio < a.precio ? l : a) : { precio: 0, antes: 0 }, minimo = BASE.precio;
const tacha = l => l.antes ? `<s>${usd(l.antes)}</s>` : "";
const ESTRELLA = t => `<span class="estrella"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,2 58,30 84,10 70,38 98,40 72,54 94,76 64,68 66,98 50,74 34,98 36,68 6,76 28,54 2,40 30,38 16,10 42,30"/></svg><b>${t}</b></span>`;
const mmss = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
const meta = (b, g) => [b.bpm ? b.bpm + " BPM" : "", b.tono, g ? b.genero : ""].filter(Boolean).map(esc).join(" · ");
const lista = a => a.filter(Boolean).join(", ");
const seguido = a => lista(a.filter(Boolean).map((x, i) => i && /^[A-ZÁÉÍÓÚ][a-záéíóú]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x));
const PLAY = '<svg class="pl" viewBox="0 0 22 24" aria-hidden="true"><path d="M4 0l18 12L4 24z"/></svg><svg class="pa" viewBox="0 0 22 24" aria-hidden="true"><path d="M2 1h6v22H2zM14 1h6v22h-6z"/></svg>';
const CERRAR = '<button class="x" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16"/></svg></button>';
const aviso = m => window.hbToast && hbToast(m);
const mira = () => window.hbMira && hbMira();
const linkDe = id => location.origin + location.pathname.replace(/[^/]*$/, "") + "#beat-" + id;

/* ---------- filas ---------- */
const fila = b => `<div class="fila"><button class="suena" data-play="${b.key}" aria-label="Reproducir ${esc(b.nombre)}"><span class="play">${PLAY}</span><span class="tx"><span class="ln"><b>${esc(b.nombre)}</b></span><small>${meta(b)}</small></span></button>
  <button class="precio" data-pedir="${b.key}" aria-label="Pedir ${esc(b.nombre)} desde ${usd(minimo)}">${tacha(BASE)}<span>${usd(minimo)}</span></button></div>`;
const tema = w => `<button class="tema" data-play="${w.key}" aria-label="Reproducir ${esc(w.nombre)}"><span class="play">${PLAY}</span><span><b>${esc(w.nombre)}</b><small>${esc(w.sub)}</small></span><span class="t" data-t="${w.key}"></span></button>`;

/* ---------- la carta ---------- */
const genKey = g => plano(g).replace(/[^a-z0-9]+/g, " ").replace(/ (19|20)\d\d$/, "").trim();   // "Rnb 2000" y "RnB" van juntos
const SECC = (T.secciones && T.secciones.length ? T.secciones : [{ nombre: "La carta", generos: [] }]).map(s => ({ ...s, ks: (s.generos || []).map(genKey) }));
const secDe = b => { const k = genKey(b.genero), i = SECC.findIndex(s => s.ks.includes(k)); return i < 0 ? SECC.length - 1 : i; };   // un género nuevo cae en la última
let CURSOS = [], curso = 0; const abiertos = new Set();
const movil = matchMedia("(max-width:860px)");
function pintarCarta() {
  const tope = movil.matches ? 8 : 12;
  CURSOS = SECC.map((s, i) => ({ s, i, b: VENTA.filter(b => secDe(b) === i) })).filter(c => c.b.length);
  curso = Math.min(curso, CURSOS.length - 1);
  if (!CURSOS.length) { $("#carta").hidden = true; return; }
  $("#carta").style.setProperty("--n", CURSOS.length);
  $("#carta").innerHTML = `<div class="segc"><div class="seg" role="group" aria-label="Secciones de la carta"><i></i>${CURSOS.map((c, k) => `<button data-curso="${k}">${esc(c.s.nombre)}</button>`).join("")}</div></div>
    <div class="pase"><div class="pista">${CURSOS.map((c, k) => { const m = c.b.length > tope && !abiertos.has(c.i);
      return `<div class="pag"><div><h2>${esc(c.s.nombre)}</h2><p class="g">${esc(c.s.descripcion || "")}</p><div class="dos">${(m ? c.b.slice(0, tope) : c.b).map(fila).join("")}</div>${m ? `<button class="mas" data-abre="${c.i}">Ver los ${c.b.length} beats</button>` : ""}</div></div>`; }).join("")}</div></div>`;
  irCurso(curso);
}
function altoCarta() { const p = $$("#carta .pag")[curso]; if (p) $("#carta .pase").style.height = p.offsetHeight + 70 + "px"; }
function irCurso(k) {
  if (k < 0 || k >= CURSOS.length) return;
  curso = k; $("#carta").style.setProperty("--k", k);
  $$("#carta .seg button").forEach((b, i) => b.setAttribute("aria-pressed", i === k));
  $$("#carta .pag").forEach((p, i) => { p.classList.toggle("ya", i === k); p.inert = i !== k; });
  altoCarta(); sync();
}
function gestos() {
  let x = null, y = 0, corrio = false; const c = $("#carta");
  c.addEventListener("pointerdown", e => { if (e.target.closest(".pase")) { x = e.clientX; y = e.clientY; corrio = false; } });
  addEventListener("pointerup", e => { if (x === null) return; const d = e.clientX - x; if (Math.abs(d) > 45 && Math.abs(d) > Math.abs(e.clientY - y)) { corrio = true; irCurso(curso + (d < 0 ? 1 : -1)); setTimeout(() => corrio = false, 60); } x = null; });
  addEventListener("pointercancel", () => x = null);
  c.addEventListener("click", e => { if (corrio) { e.stopPropagation(); e.preventDefault(); corrio = false; return; }
    if (e.target.closest(".pag.ya,.segc")) return; const r = $$("#carta .pag")[curso].getBoundingClientRect(); if (e.clientX < r.left) irCurso(curso - 1); else if (e.clientX > r.right) irCurso(curso + 1); }, true);
}

/* ---------- todos los beats ---------- */
let genero = "", primera = true;
const GENS = (() => { const m = new Map(); VENTA.forEach(b => { const k = genKey(b.genero) || "otros", g = m.get(k) || { k, n: 0, t: b.genero || "Otros" }; g.n++; if ((b.genero || "").length && b.genero.length < g.t.length) g.t = b.genero; m.set(k, g); });
  return [...m.values()].map(g => ({ ...g, t: g.k === "rnb" ? "R&B" : g.t })).sort((a, b) => b.n - a.n); })();
function pintarGeneros() {
  $("#gens").innerHTML = [{ k: "", t: "Todos", n: VENTA.length }, ...GENS].map(g => `<button data-gen="${esc(g.k)}" aria-pressed="${g.k === genero}"><span>${esc(g.t)}</span><span>${g.n}</span></button>`).join("");
}
function pintarLista() {
  const q = plano($("#q").value).trim().split(/\s+/).filter(Boolean), o = $("#orden").value;
  let l = VENTA.filter(b => (!genero || (genKey(b.genero) || "otros") === genero) && (t => q.every(w => t.includes(w)))(plano([b.nombre, b.genero, b.tono, b.bpm && b.bpm + " bpm", ...b.tags].join(" "))));
  const bloque = (t, bs) => `<div class="grupo${primera ? " rv" : ""}">${t ? `<h3>${esc(t)}</h3>` : ""}<div class="dos">${bs.map(fila).join("")}</div></div>`;
  if (!l.length) $("#lista").innerHTML = '<div class="nada"><p>No hay beats con esa búsqueda.</p><button class="btn" data-limpiar>Ver todos los beats</button></div>';
  else if (o) { l = [...l].sort((a, b) => o === "bpm-asc" ? (a.bpm || 999) - (b.bpm || 999) : o === "bpm-desc" ? b.bpm - a.bpm : o === "az" ? a.nombre.localeCompare(b.nombre) : 0); $("#lista").innerHTML = bloque("", l); }
  else $("#lista").innerHTML = GENS.map(g => [g, l.filter(b => (genKey(b.genero) || "otros") === g.k)]).filter(x => x[1].length).map(([g, bs]) => bloque(g.t, bs)).join("");
  primera = false; mira(); sync();
}
// al filtrar, la lista vuelve a su inicio si ya habías bajado
function alTope() { const s = $("#beats"), y = s.getBoundingClientRect().top; if (y < 0) scrollTo({ top: scrollY + y - 40, behavior: "instant" }); }

/* ---------- licencias, servicios, reseñas, preguntas ---------- */
const corto = l => l.nombre.replace(/^Licencia\s+/i, "");
const lic = l => `<div class="lic"><div class="nm">${esc(corto(l))}</div><ul>${l.incluye.map(i => `<li>${esc(i)}</li>`).join("")}</ul><div class="id">Ideal para<b>${esc(l.ideal)}</b></div><div class="pr">${tacha(l)}${usd(l.precio)}</div></div>`;
function pintarInicio() {
  $("#lic").innerHTML = (PROMO ? `<div class="promo rv"><b>${esc(PROMO.titulo)}</b><p>${esc(PROMO.lema)}</p><small>${esc(PROMO.detalle)}</small></div>` : "") +
    `<div class="lic-grid rv"><div class="lic-group"><div><h3>Licencia no exclusiva</h3><div class="lic-cols">${LIC.filter(l => !l.exclusiva).map(lic).join("")}</div></div></div>
     <div class="lic-group exc">${ESTRELLA(DESC ? `${DESC.pct}%` : PROMO ? "2x1" : "Única<br>venta")}<div><h3>Licencia exclusiva</h3>${LIC.filter(l => l.exclusiva).map(lic).join("")}</div></div></div>`;
  const desde = n => `Desde ${DESC ? `<s>${usd(n)}</s> ` : ""}${usd(mitad(n))}`;
  const cotiza = `<div class="ac"><a class="btn" href="${IG}" target="_blank" rel="noopener">Cotizar por Instagram</a></div>`;
  $("#medida").innerHTML = `<div class="im rv">${WORKS.map(tema).join("")}</div><div class="rv"><h2>Beats personalizados</h2><p class="pr">${desde(+PERS.desde || 0)}</p><p>Un beat hecho desde cero para tu canción.</p><p class="nota">${esc(seguido(PERS.incluye || []))}.</p>${cotiza}</div>`;
  $("#mix").innerHTML = `<div class="im rv">${MIXW.map(tema).join("")}</div><div class="rv"><h2>Mix &amp; Master</h2>${+MM.desde ? `<p class="pr">${desde(+MM.desde)}</p>` : ""}<p>${esc(MM.descripcion || "")}</p><p class="nota">${esc(seguido(MM.incluye || []))}.</p>${cotiza}</div>`;
  const k = KITS[0]; $("#kits").hidden = !k;
  if (k) $("#kit").innerHTML = `<div class="im rv"><img src="${esc(k.portada)}" alt="Portada de ${esc(k.nombre)}" loading="lazy" width="900" height="900"></div><div class="rv"><h2>Drum Kit</h2><p class="pr">${esc(k.nombre)}, ${usd(k.precio)}</p><p>${esc(k.descripcion || "")}</p><div class="ac"><button class="btn" data-kit="${esc(k.id)}">Comprar</button><a class="btn claro" href="drumkits.html">Escuchar los sonidos</a></div></div>`;
  const res = (T.resenas || []).filter(r => r && r.texto && !r.oculta), una = r => `<figure class="rv${r.texto.length < 170 ? " corta" : ""}"><blockquote>${esc(r.texto)}</blockquote><figcaption><b>${esc(r.nombre)}</b><a href="https://instagram.com/${esc(r.usuario)}" target="_blank" rel="noopener">@${esc(r.usuario)}</a></figcaption></figure>`;
  const lado = [[], []], peso = [0, 0]; res.forEach(r => { const i = peso[1] < peso[0] ? 1 : 0; lado[i].push(r); peso[i] += r.texto.length + 160; });
  $("#res").innerHTML = lado.map(l => `<div class="colu">${l.map(una).join("")}</div>`).join(""); $("#resenas").hidden = !res.length;
  if (REM_JSON && +REM_JSON.precio) $("#ban-t").textContent = `Beats exclusivos a ${usd(+REM_JSON.precio)}. Pagas 3 y te llevas 4.`;
}
function pintarPreguntas(l) {
  const pasos = (T.pasos || []).filter(p => !p.etiqueta);
  const todas = [...(PAGE === "inicio" && pasos.length ? [{ pregunta: "¿Cómo compro?", respuesta: pasos.map((p, i) => `${i + 1}. ${p.titulo.replace(/[¡!]/g, "")}. ${p.texto}`).join("\n") }] : []), ...(l || [])];
  $("#preg").innerHTML = todas.map(f => `<details><summary>${esc(f.pregunta)}</summary><p>${esc(f.respuesta)}</p></details>`).join(""); $("#faq").hidden = !todas.length;
}

/* ---------- drum kits ---------- */
let arte = 0;
function pintarKits() {
  $("#kits-det").innerHTML = KITS.map(k => {
    const a = [k.portada, ...k.artes].filter(Boolean), g = {}; k.demos.forEach(d => (g[d.grupo || "Demos"] = g[d.grupo || "Demos"] || []).push(d));
    const n = (k.contenido || []).reduce((s, c) => s + (+c.cantidad || 0), 0), ln = (x, y) => `<div><span>${esc(x)}</span><span>${esc(y)}</span></div>`;
    return `<article class="kit" id="kit-${esc(k.id)}"><div class="rv"><img class="arte" src="${esc(a[0])}" alt="Portada de ${esc(k.nombre)}" width="900" height="900">${a.length > 1 ? `<div class="mini">${a.map((u, i) => `<button data-arte="${esc(u)}" aria-pressed="${!i}" aria-label="Ver imagen ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join("")}</div>` : ""}
      ${Object.keys(g).length ? `<h3>Escúchalo</h3>${Object.entries(g).map(([t, ds]) => `<h4>${esc(t)}</h4>${ds.map(tema).join("")}`).join("")}` : ""}</div>
      <div class="rv"><h1>${esc(k.nombre)}</h1><p class="pr">${usd(k.precio)}</p><p>${esc(k.descripcion || "")}</p><div class="ac"><button class="btn rojo" data-kit="${esc(k.id)}">Comprar el kit</button><button class="btn claro" data-copia="${esc(location.origin + location.pathname + "#kit-" + k.id)}">Copiar link</button></div>
      <h3>Contenido</h3><div class="cta">${(k.contenido || []).map(c => ln(c.tipo, c.cantidad)).join("")}<div class="fin"><span>Total</span><span>${n}</span></div></div>
      ${k.specs.length ? `<h3>Detalles</h3><div class="cta">${k.specs.map(s => ln(s[0], s[1])).join("")}</div>` : ""}
      ${k.preparacion ? `<h3>Preparación</h3><p>${esc(k.preparacion)}</p>` : ""}${(k.referentes || []).length ? `<h3>Inspirado en</h3><p>${esc(lista(k.referentes))}</p>` : ""}
      ${k.licencia ? `<h3>Licencia de uso</h3><p>${esc(k.licencia)}</p>` : ""}</div></article>`; }).join("") || '<p class="nada">Pronto nuevos drum kits.</p>';
}

/* ---------- audio ---------- */
const audio = $("#audio"); let suena = null;
// previa: tocado desde la carta de arriba, arranca unos segundos antes de su mejor parte; en "Todos los beats" y en la página del beat suena completo desde el inicio
let previa = false;
function tocar(key, desde, pre) {
  const t = PISTAS[key]; if (!t) return;
  if (suena === key && desde === undefined && (pre === undefined || pre === previa || !audio.paused)) { audio.paused ? audio.play().catch(() => {}) : audio.pause(); return; }
  if (suena === key && desde !== undefined) { previa = false; subir(0); }
  else { suena = key; previa = !!pre && desde === undefined && t.ini > 0; const i = previa ? t.ini : 0; audio.src = t.audio + (i ? "#t=" + i : ""); if (i) entrar(key, i); else subir(0); }
  if (desde !== undefined) { const ir = () => { if (audio.duration) audio.currentTime = desde * audio.duration; }; audio.duration ? ir() : audio.addEventListener("loadedmetadata", ir, { once: true }); }
  audio.play().catch(e => { if (e.name !== "AbortError") aviso("No se pudo reproducir"); });
  $("#rep-n").textContent = t.nombre; $("#rep-m").textContent = key[0] === "b" ? [t.bpm && t.bpm + " BPM", t.tono].filter(Boolean).join(" · ") : t.sub;
  const v = key[0] === "b" ? !t.vendido : !!t.kit; $("#rep-pide").hidden = !v; $("#rep-pide").textContent = t.kit ? "Comprar" : "Pedir";
  $("#rep").classList.toggle("previa", previa);
  verRep(); sync();
}
function completo() { const t = PISTAS[suena]; if (!t) return; tocar(suena, 0); location.hash = "beat-" + t.id; }
// arranca unos segundos antes de la mejor parte y sube el volumen de a poco para que no entre de golpe (el iPhone no deja mover el volumen: ahí solo arranca en ese punto)
let sube = 0;
function subir(ms) { clearInterval(sube); if (!ms) { audio.volume = 1; return; } const t0 = performance.now(); audio.volume = 0; sube = setInterval(() => { const v = Math.min(1, (performance.now() - t0) / ms); audio.volume = v * v; if (v >= 1) clearInterval(sube); }, 40); }
function entrar(key, i) {
  audio.volume = 0;
  audio.addEventListener("loadedmetadata", () => { if (suena === key && i < audio.duration && Math.abs(audio.currentTime - i) > 1) audio.currentTime = i; }, { once: true });
  audio.addEventListener("playing", () => subir(suena === key ? 1400 : 0), { once: true });
}
function verRep() { $("#rep").classList.toggle("ver", !!suena && !(vista && movil.matches)); }
let arrastra = false;
function sync() {
  const p = audio.duration ? audio.currentTime / audio.duration : 0, on = !audio.paused;
  $$("[data-play]").forEach(b => { const y = b.dataset.play === suena && on; if (b.classList.contains("on") !== y) { b.classList.toggle("on", y); const t = PISTAS[b.dataset.play]; if (t) b.setAttribute("aria-label", (y ? "Pausar " : "Reproducir ") + t.nombre); } });
  $("#rep-play").classList.toggle("on", on); $("#rep-play").setAttribute("aria-label", on ? "Pausar" : "Reproducir");
  if (!arrastra) { $("#rep-b").value = Math.round(p * 1000); $("#rep-b").style.setProperty("--p", p * 100 + "%"); }
  $$("[data-t]").forEach(e => e.textContent = e.dataset.t === suena ? mmss(audio.currentTime || 0) : "");
  const o = $(".onda"); if (o) { const y = o.dataset.k === suena, k = y ? p * o.children.length : 0; [...o.children].forEach((i, n) => i.classList.toggle("p", n < k)); const t = PISTAS[o.dataset.k]; $("#b-t").textContent = mmss(y ? audio.currentTime || 0 : 0) + (y && audio.duration ? " / " + mmss(audio.duration) : t.onda ? " / " + mmss(t.onda[1]) : ""); }
}
["timeupdate", "play", "pause", "ended", "loadedmetadata"].forEach(e => audio.addEventListener(e, sync));
$("#rep-b").addEventListener("input", e => { arrastra = true; e.target.style.setProperty("--p", e.target.value / 10 + "%"); });
$("#rep-b").addEventListener("change", e => { arrastra = false; if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; });

/* ---------- página de un beat (#beat-...) ---------- */
let vista = null, volverY = 0;
const letra = document.createElement("canvas").getContext("2d");
function titulo() {
  const h = $("#b-n"); if (!h || !vista) return;
  letra.font = '100px "Pinyon Script"'; const an = t => letra.measureText(t).width / 100, w = vista.nombre.split(" ");
  let l = [vista.nombre];
  if (an(l[0]) > 4.7 && w.length > 1) l = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(an)) - Math.max(...b.map(an)))[0];
  h.innerHTML = l.map(t => `<span>${esc(t)}</span>`).join("");
  const W = h.parentNode.clientWidth, tope = movil.matches ? (l.length > 1 ? 76 : 118) : l.length > 1 ? 122 : 205;
  h.style.fontSize = Math.floor(Math.min(tope, W * .95 / Math.max(...l.map(an)))) + "px";
}
const op = (l, on) => `<button class="op" data-lic="${esc(l.id)}" aria-pressed="${on}"><span><b>${esc(corto(l))}</b><small>${esc(resumen(l))}</small></span>${l.exclusiva && (DESC || PROMO) ? ESTRELLA(DESC ? `${DESC.pct}%` : "2x1") : ""}<strong>${tacha(l)}${usd(l.precio)}</strong></button>`;
const resumen = l => l.exclusiva ? "Solo tuyo" + (PROMO && REMATE.length ? ", con un beat de regalo" : "") : l.archivos.join(" y ") + (l.stems ? ", más stems" : "") + (l.incluye.some(i => /no monetiz/i.test(i)) ? ", no monetizable" : ", monetizable");
const pagoTxt = l => { const t = total(l.precio); return `<b>${usd2(t)}</b><small>Con ${usd2(t - l.precio)} de comisión PayPal</small>`; };
function verBeat(b) {
  if (!vista) volverY = scrollY;
  vista = b; if (!M.lic) M.lic = LIC[1] || LIC[0];
  const ow = b.onda ? [...b.onda[0]].map(c => Math.max(5, Math.round(parseInt(c, 36) / 35 * 100))) : Array(72).fill(28);
  const otros = VENTA.filter(x => secDe(x) === secDe(b) && x !== b).slice(0, 6);
  $("#un-beat").innerHTML = `<div class="beat"><div class="nomb rv"><h1 id="b-n">${esc(b.nombre)}</h1><p class="m">${meta(b, true)}</p>
      <button class="onda" data-k="${b.key}" aria-label="Avanzar en el beat">${ow.map(h => `<i style="height:${h}%"></i>`).join("")}</button>
      <div class="ctl"><button class="play negro" data-play="${b.key}" aria-label="Reproducir ${esc(b.nombre)}">${PLAY}</button><span class="t" id="b-t"></span><button class="btn claro" data-copia="${esc(linkDe(b.id))}">Copiar link</button></div></div>
    <div class="der rv">${b.vendido ? '<p class="h2">Vendido</p><p style="margin:14px 0 24px">Este beat ya se vendió en exclusiva.</p><a class="btn" href="#beats">Ver los demás beats</a>' : `<div class="ops">${LIC.map(l => op(l, l === M.lic)).join("")}</div><div class="pago"><div id="b-p">${pagoTxt(M.lic)}</div><button class="btn rojo" data-sigue>Continuar al pago</button></div>`}</div></div>
    ${otros.length ? `<section class="masb rv"><h2>Más en esta sección</h2><div class="dos">${otros.map(fila).join("")}</div><a class="btn" href="#carta">Ver toda la carta</a></section>` : ""}
    ${b.vendido ? "" : `<div class="fijo"><div id="b-f"><b>${usd2(total(M.lic.precio))}</b><small>${esc(corto(M.lic))}, con comisión</small></div><button class="btn rojo" data-sigue>Ir al pago</button></div>`}`;
  $("#inicio").hidden = true; $("#un-beat").hidden = false; document.title = b.nombre + " — HEY BLESS!";
  scrollTo({ top: 0, behavior: "instant" }); titulo(); verRep(); mira(); sync();
}
function cerrarBeat() {
  if (!vista) return; vista = null; $("#un-beat").hidden = true; $("#un-beat").innerHTML = ""; $("#inicio").hidden = false; document.title = TITULO; verRep(); altoCarta(); mira();
}
const TITULO = document.title;

/* ---------- pedido ---------- */
let M = { beat: null, lic: null, item: null, nombre: "", artista: "", correo: "", code: "", regalo: "" };
let regreso = null, enviando = false;
const abierta = () => $("#velo").classList.contains("ver");
const foco = s => { const e = $(s); if (e) e.focus({ preventScroll: true }); };
function abrir() {
  if (!abierta()) { const a = document.activeElement; regreso = a && a !== document.body ? a : null; }
  $("#velo").classList.add("ver"); document.body.style.overflow = "hidden"; $("#hoja").scrollTop = 0; foco("#hoja");
}
function cerrar() {
  if (!abierta() || enviando) return;
  $("#velo").classList.remove("ver"); document.body.style.overflow = ""; quitarLink();
  if (regreso && regreso.isConnected) regreso.focus({ preventScroll: true }); regreso = null;
}
function atrapar(e) {
  if (e.key !== "Tab" || !abierta()) return;
  const f = $$("#hoja button,#hoja a[href],#hoja input,#hoja select").filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent); if (!f.length) { e.preventDefault(); return; }
  const a = document.activeElement, i = f.indexOf(a);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || !$("#hoja").contains(a))) { e.preventDefault(); f[0].focus(); }
}
const cab = (t, p) => `<div class="hh"><div><h2>${esc(t)}</h2>${p ? `<p>${p}</p>` : ""}</div>${CERRAR}</div>`;
function pasoLicencia() {
  const b = M.beat, l = M.lic, t = total(l.precio);
  $("#hoja").innerHTML = `${cab(b.nombre, meta(b, true))}<div class="ops">${LIC.map(x => op(x, x === l)).join("")}</div>
    ${PROMO && l.exclusiva && REMATE.length ? `<div class="regalo"><b>${esc(PROMO.titulo)}</b><p>Elige tu beat de regalo del <a href="remate.html" target="_blank" rel="noopener">Remate del Chef</a>. Llega en WAV sin tag, como productor fantasma.</p>
      <label class="campo"><select id="f-regalo" aria-label="Beat de regalo" aria-describedby="e-regalo"><option value="">Elige un beat</option>${REMATE.map(x => `<option value="${esc(x.id)}"${x.id === M.regalo ? " selected" : ""}>${esc(x.nombre)}${x.bpm ? " · " + esc(x.bpm) + " BPM" : ""}</option>`).join("")}</select><em id="e-regalo" role="alert"></em></label></div>` : ""}
    <div class="tot"><span>Total, con ${usd2(t - l.precio)} de comisión PayPal</span><b>${usd2(t)}</b></div><button class="btn" data-pagar>Continuar al pago</button>
    <button class="btn claro" data-copia="${esc(linkDe(b.id))}">Copiar link de este beat</button>`;
  const g = $("#f-regalo"); if (g) g.onchange = () => { M.regalo = g.value; marcar("f-regalo", ""); };
}
function pedir(key) { const b = PISTAS[key]; if (!b || key[0] !== "b" || b.vendido) return; M.beat = b; M.item = null; if (!M.lic) M.lic = LIC[1] || LIC[0]; pasoLicencia(); abrir(); ponerLink(b); }
// con la ventana de un beat abierta, la dirección del navegador es la de ese beat; al cerrar vuelve la anterior
let urlAntes = "";
function ponerLink(b) { if (vista === b) return; try { if (!urlAntes) urlAntes = location.href; history.replaceState(history.state, "", linkDe(b.id)); } catch {} }
function quitarLink() { if (!urlAntes) return; const u = urlAntes; urlAntes = ""; try { if (M.beat && location.href === linkDe(M.beat.id)) history.replaceState(history.state, "", u); } catch {} }
function pedirKit(id) { const k = KITS.find(x => x.id === id); if (!k) return; M.beat = null; M.item = { tipo: "kit", id: k.id, nombre: k.nombre, titulo: k.nombre, precio: k.precio, soles: k.precioSoles, licId: "" }; pasoPago(); abrir(); }
function armarBeat() {
  const b = M.beat, l = M.lic, g = PROMO && l.exclusiva ? REMATE.find(x => x.id === M.regalo) : null;
  M.item = { tipo: "beat", id: b.id, nombre: b.nombre, titulo: b.nombre + " — " + l.nombre, precio: l.precio, antes: l.antes, licId: l.id, licNombre: l.nombre, stems: !!l.stems, regaloId: g ? g.id : "", regalo: g ? g.nombre : "" };
}
const nuevoCodigo = () => "HB-" + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "0");
function pasoPago() {
  const it = M.item, t = total(it.precio); M.code = nuevoCodigo(); M.t0 = M.t0 || Date.now();
  $("#hoja").innerHTML = `${cab("Tus datos", it.tipo === "beat" ? `${esc(it.nombre)}, ${esc(it.licNombre)}` : esc(it.nombre))}
    <label class="campo"><span>Tu nombre completo</span><input id="f-nombre" autocomplete="name" value="${esc(M.nombre)}" aria-describedby="e-nombre"><em id="e-nombre" role="alert"></em></label>
    <label class="campo"><span>Nombre artístico <i>(opcional)</i></span><input id="f-artista" value="${esc(M.artista)}"></label>
    <div class="trampa" aria-hidden="true"><label>No llenes este campo <input id="f-web" tabindex="-1" autocomplete="off"></label></div>
    <label class="campo"><span>Tu correo, ahí te llegan los archivos</span><input id="f-correo" type="email" inputmode="email" autocomplete="email" value="${esc(M.correo)}" aria-describedby="e-correo"><em id="e-correo" role="alert"></em></label>
    <div class="cta"><div><span>${esc(it.tipo === "beat" ? it.licNombre : it.nombre)}${it.antes ? `, −${DESC.pct}%` : ""}</span><span>${it.antes ? `<s>${usd(it.antes)}</s> ` : ""}${usd(it.precio)}</span></div>${it.regalo ? `<div><span>${esc(it.regalo)}, de regalo</span><span>$0</span></div>` : ""}<div><span>Comisión PayPal</span><span>${usd2(t - it.precio)}</span></div><div class="fin"><span>Total</span><span>${usd2(t)}</span></div></div>
    ${AUTO ? '<div id="pp"><div class="gira"></div></div>' : `<div class="pasos"><p>1. Paga en PayPal, el monto ya va puesto. En la nota escribe tu código <span class="codigo">${M.code}</span>.</p><a class="btn" id="a-pp" href="${esc(C.paypal.replace(/\/+$/, ""))}/${t.toFixed(2)}USD" target="_blank" rel="noopener" data-paypal>Pagar ${usd2(t)} en PayPal</a>
      <p>2. Cuando hayas pagado, avísanos aquí para preparar tu pedido.</p><button class="btn claro" id="a-ya" data-enviar>Ya pagué, enviar pedido</button></div>`}
    <p class="chico">Al enviar tu pedido aceptas los <a href="terminos.html" target="_blank">términos</a>.</p>
    <p class="chico">${it.tipo === "beat" ? "Tu licencia en PDF sale con este nombre. " : ""}${it.soles ? `¿Prefieres pagar en soles? Son S/ ${esc(it.soles)}.` : `En soles son unos S/ ${Math.ceil(t * tasa)} (cambio ${tasaHoy ? "de hoy" : "referencial"} S/ ${tasa.toFixed(2)}).`} Para pagar en soles, <a href="${IG}" target="_blank" rel="noopener">escríbeme por Instagram</a>.</p>
    ${it.tipo === "beat" ? '<button class="volver" data-licencias>Cambiar licencia</button>' : ""}`;
  [["f-nombre", "nombre"], ["f-artista", "artista"], ["f-correo", "correo"]].forEach(([id, k]) => $("#" + id).addEventListener("input", e => { M[k] = e.target.value.trim(); marcar(id, ""); }));
  $("#f-nombre").addEventListener("blur", e => { if (e.target.value.trim()) marcar("f-nombre", malNombre()); });
  $("#f-correo").addEventListener("blur", e => { if (e.target.value.trim()) marcar("f-correo", malCorreo()); });
  if (AUTO) montarPayPal();
}
const malNombre = () => $("#f-nombre").value.trim().length < 2 ? "Escribe tu nombre completo." : "";
const malCorreo = () => { const v = $("#f-correo").value.trim(); return !v ? "Escribe el correo donde recibirás tus archivos." : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Revisa el correo: debe ser como nombre@gmail.com."; };
function marcar(id, m) { const e = $("#" + id), r = $("#e-" + id.slice(2)); if (!e) return; e.classList.toggle("mal", !!m); m ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid"); if (r) r.textContent = m; }
function datosOk() {
  M.nombre = $("#f-nombre").value.trim(); M.artista = $("#f-artista").value.trim(); M.correo = $("#f-correo").value.trim();
  const n = malNombre(), c = malCorreo(); marcar("f-nombre", n); marcar("f-correo", c);
  if (n || c) { const e = $(n ? "#f-nombre" : "#f-correo"); e.focus({ preventScroll: true }); e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  return !n && !c;
}
// anti-bots: campo trampa (hp) y tiempo en el formulario (ms)
const antibot = () => ({ hp: ($("#f-web") || {}).value || "", ms: Date.now() - (M.t0 || Date.now()) });
// nunca enseñar al público errores técnicos del servidor
const publico = m => (m && m.length < 160 && !/exception|error:|typeerror|referenceerror|\.gs|line \d|línea \d|script\.google|stack|undefined|null/i.test(m)) ? m : "";
const api = d => fetch(C.backend, { method: "POST", body: JSON.stringify(d) }).then(r => r.json());
let ultimo = 0;
const fin = (t, h) => { $("#hoja").innerHTML = `<div class="hh" style="margin:0"><span></span>${CERRAR}</div><div class="fin-ok"><h2>${t}</h2>${h}</div>`; $("#hoja").scrollTop = 0; foco("#hoja"); };
const espera = m => { $("#hoja").innerHTML = `<div class="fin-ok" role="status" style="padding:60px 0"><div class="gira"></div><p>${esc(m)}</p></div>`; foco("#hoja"); };
function stems(code) {
  if (!M.item.stems) return "";
  const m = `Hola HEY BLESS! Compré ${M.item.titulo}. Pedido ${code}. Nombre: ${M.nombre}. Correo: ${M.correo}. ¿Me envías los stems?`;
  return `<p>Tu licencia incluye stems. Mándame este mensaje por Instagram y te los envío:</p><div class="msj">${esc(m)}</div><button class="btn claro" data-copia="${esc(m)}">Copiar mensaje</button><a class="btn" href="${IG}" target="_blank" rel="noopener">Abrir Instagram</a>`;
}
const recibido = () => fin("¡Pedido recibido!", `<p>Gracias, <b>${esc(M.nombre)}</b>. Tu pedido <b class="codigo">${esc(M.code)}</b> ya está en la cocina.</p><p>Apenas confirme tu pago en PayPal, tus archivos${M.item.tipo === "beat" ? " y tu licencia en PDF" : ""} te llegan a <b>${esc(M.correo)}</b>. Revisa también la carpeta de spam.</p>${stems(M.code) || '<button class="btn" data-cerrar>Seguir escuchando</button>'}`);
const fallo = m => { ultimo = 0; fin("Algo falló", `<p>${esc(publico(m) || "No pudimos enviar tu pedido.")}</p><p>Si ya pagaste, tu pago está a salvo: escríbeme por Instagram con el código <b class="codigo">${esc(M.code)}</b> y lo resolvemos.</p><button class="btn" data-reintentar>Volver a intentar</button><a class="btn claro" href="${IG}" target="_blank" rel="noopener">Escribir por Instagram</a>`); };
async function enviar() {
  if (!datosOk()) return;
  if (Date.now() - ultimo < 30000) { aviso("Espera unos segundos antes de reenviar"); return; }
  const ab = antibot(); if (ab.hp) { recibido(); return; }   // es un bot: no se manda nada
  ultimo = Date.now(); enviando = true; espera("Enviando tu pedido…");
  const it = M.item, d = { action: "pedido", tipo: it.tipo, id: it.id, licId: it.licId || "", regaloId: it.regaloId || "", nombre: M.nombre, artista: M.artista, correo: M.correo, code: M.code, ...ab };
  try { const r = await api(d); enviando = false; r.ok ? recibido() : fallo(r.error); } catch { enviando = false; fallo(); }
}
// botones de PayPal: solo si algún día se llena paypalClientId en config.js
async function montarPayPal() {
  try { if (!window.paypal) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(C.paypalClientId)}&currency=USD&intent=capture`; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  catch { const b = $("#pp"); if (b) b.innerHTML = '<p class="chico">No se pudo cargar PayPal. Recarga la página o escríbeme por Instagram.</p>'; return; }
  const caja = $("#pp"); if (!caja) return; caja.innerHTML = ""; const it = M.item, code = M.code;
  paypal.Buttons({ style: { layout: "vertical", color: "black", shape: "pill", label: "pay", height: 50 },
    onClick: (d, a) => datosOk() ? a.resolve() : a.reject(),
    createOrder: (d, a) => a.order.create({ purchase_units: [{ amount: { currency_code: "USD", value: total(it.precio).toFixed(2) }, description: `${it.titulo} (HEY BLESS!)`.slice(0, 127), custom_id: `${it.tipo}|${it.id}|${it.licId || ""}|${code}`.slice(0, 127) }], application_context: { shipping_preference: "NO_SHIPPING" } }),
    onApprove: async (d, a) => { const ab = antibot(); espera("Verificando tu pago…"); try { await a.order.capture(); const r = await api({ action: "paypal", orderId: d.orderID, nombre: M.nombre, artista: M.artista, correo: M.correo, ...ab });
      r.ok ? fin("¡Listo!", `<p>Gracias, <b>${esc(M.nombre)}</b>. Tu pedido <b class="codigo">${esc(r.code || code)}</b> está confirmado.</p>${(r.links || []).map(k => `<a class="btn" href="${esc(k.url)}" target="_blank" rel="noopener">Descargar ${esc(k.label)}</a>`).join("")}<p style="margin-top:14px">También te lo enviamos a <b>${esc(M.correo)}</b>.</p>${stems(r.code || code)}`) : fallo(r.error); } catch { fallo(); } },
    onError: () => fallo("PayPal no pudo procesar el pago. No se hizo ningún cobro.") }).render(caja);
}

/* ---------- eventos ---------- */
function elegirLic(id) {
  M.lic = LIC.find(l => l.id === id) || M.lic;
  if (abierta()) { pasoLicencia(); foco(`#hoja [data-lic="${id}"]`); }
  if (vista) { $$("#un-beat .op").forEach(o => o.setAttribute("aria-pressed", o.dataset.lic === M.lic.id)); if ($("#b-p")) { $("#b-p").innerHTML = pagoTxt(M.lic); $("#b-f").innerHTML = `<b>${usd2(total(M.lic.precio))}</b><small>${esc(corto(M.lic))}, con comisión</small>`; } }
}
// copia el texto; si el navegador no deja (pasa dentro de Instagram), usa el método antiguo y, si tampoco, lo muestra para copiarlo a mano
function copiar(x, b) {
  const viejo = () => { let ok = false; const a = document.createElement("textarea"); a.value = x; a.readOnly = true; a.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; b.after(a); a.select(); a.setSelectionRange(0, x.length); try { ok = document.execCommand("copy"); } catch {} a.remove(); b.focus({ preventScroll: true }); ok ? aviso("Copiado") : prompt("Copia este texto:", x); };
  try { navigator.clipboard.writeText(x).then(() => aviso("Copiado"), viejo); } catch { viejo(); }
}
document.addEventListener("click", e => {
  if (e.target === $("#velo")) return cerrar();
  const t = e.target.closest("[data-play],[data-pedir],[data-kit],[data-curso],[data-abre],[data-gen],[data-limpiar],[data-lic],[data-sigue],[data-pagar],[data-licencias],[data-paypal],[data-enviar],[data-reintentar],[data-cerrar],[data-copia],[data-arte],.onda"); if (!t) return;
  const d = t.dataset;
  if (d.play !== undefined) tocar(d.play, undefined, !!t.closest("#carta"));
  else if (d.pedir !== undefined) pedir(d.pedir);
  else if (d.kit !== undefined) pedirKit(d.kit);
  else if (d.curso !== undefined) irCurso(+d.curso);
  else if (d.abre !== undefined) { abiertos.add(+d.abre); pintarCarta(); }
  else if (d.gen !== undefined) { genero = d.gen; $$("#gens button").forEach(b => b.setAttribute("aria-pressed", b.dataset.gen === genero)); pintarLista(); alTope(); if (movil.matches) { const g = $("#gens"); g.scrollTo({ left: t.offsetLeft - g.clientWidth / 2 + t.clientWidth / 2, behavior: "smooth" }); } }
  else if (d.limpiar !== undefined) { genero = ""; $("#q").value = ""; pintarGeneros(); pintarLista(); foco("#q"); }
  else if (d.lic !== undefined) elegirLic(d.lic);
  else if (d.sigue !== undefined) { M.beat = vista; M.item = null; if (PROMO && M.lic.exclusiva && REMATE.length) pasoLicencia(); else { armarBeat(); pasoPago(); } abrir(); }
  else if (d.pagar !== undefined) { const g = $("#f-regalo"); if (g && !g.value) { marcar("f-regalo", "Elige tu beat de regalo."); g.focus(); return; } armarBeat(); pasoPago(); abrir(); }
  else if (d.licencias !== undefined) { pasoLicencia(); abrir(); }
  else if (d.paypal !== undefined) { if (!datosOk()) e.preventDefault(); else { $("#a-pp").classList.add("claro"); $("#a-ya").className = "btn rojo"; } }
  else if (d.enviar !== undefined) enviar();
  else if (d.reintentar !== undefined) { const c = M.code; pasoPago(); M.code = c; $(".codigo").textContent = c; abrir(); }
  else if (d.cerrar !== undefined) cerrar();
  else if (d.copia !== undefined) copiar(d.copia, t);
  else if (d.arte !== undefined) { const k = t.closest(".kit"); k.querySelector(".arte").src = d.arte; k.querySelectorAll("[data-arte]").forEach(b => b.setAttribute("aria-pressed", b === t)); }
  else if (t.matches(".onda")) { const r = t.getBoundingClientRect(); e.clientX ? tocar(d.k, Math.min(.999, Math.max(0, (e.clientX - r.left) / r.width))) : tocar(d.k); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); atrapar(e); });
$("#rep-play").addEventListener("click", () => suena && tocar(suena));
if ($("#rep-todo")) $("#rep-todo").addEventListener("click", completo);
$("#rep-pide").addEventListener("click", () => { const t = PISTAS[suena]; if (t) t.kit ? pedirKit(t.kit.id) : pedir(suena); });

/* links: #beat-<id> (los de YouTube) y secciones */
function ruta(alCargar) {
  if (PAGE !== "inicio") return;
  let h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (h.startsWith("beat-")) { const b = BEATS.find(x => x.id === h.slice(5)); if (b) return verBeat(b); cerrarBeat(); aviso("Ese beat ya no está en la carta"); return; }
  const era = vista; cerrarBeat();
  if (era || alCargar) { const s = h && document.getElementById(h); if (s) s.scrollIntoView({ behavior: "instant" }); else if (era) scrollTo({ top: h ? 0 : volverY, behavior: "instant" }); }
}
addEventListener("hashchange", () => { if (abierta()) cerrar(); ruta(); });

/* ---------- arranque ---------- */
if (DESC && PAGE === "inicio") {
  const d = document.createElement("div"); d.className = "oferta"; d.setAttribute("role", "note");
  d.innerHTML = `<b>${DESC.pct}% de descuento</b><span>${esc(DESC.texto || "En Licencia Exclusiva, Beats personalizados y Mix & Master.")}</span>`;
  document.body.prepend(d);
}
$("#anio").textContent = new Date().getFullYear();
$("#redes").innerHTML = [["Instagram", "https://instagram.com/" + C.ig], ["Spotify", R.spotify], ["YouTube", R.youtube]].filter(x => x[1]).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`).join("");
if (PAGE === "inicio") {
  if (!BEATS_JSON) $("#lista").innerHTML = '<p class="nada">No se pudo cargar la carta. Recarga la página en un momento.</p>';
  pintarCarta(); gestos(); pintarGeneros(); pintarLista(); pintarInicio(); pintarPreguntas(T.faq);
  $("#q").addEventListener("input", () => { pintarLista(); alTope(); }); $("#orden").addEventListener("change", pintarLista);
  movil.addEventListener("change", () => { pintarCarta(); verRep(); });
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { altoCarta(); titulo(); }, 120); });
  if (document.fonts) document.fonts.load('40px "Pinyon Script"').then(() => { altoCarta(); titulo(); });
} else { pintarKits(); pintarPreguntas(T.faqKits); }
sync(); ruta(true); mira();
if (PAGE === "inicio") (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { altoCarta(); titulo(); if (!vista && location.hash && scrollY) ruta(true); requestAnimationFrame(() => $("#carta").classList.add("lista-ya")); });
fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store" }).then(r => r.json()).then(j => { if (j.rates && j.rates.PEN) { tasa = +j.rates.PEN; tasaHoy = true; } }).catch(() => {});
})();
