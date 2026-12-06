/* =========================================================
   SANGAER · lógica de la web
   Lee videos.json (lo actualiza el robot de GitHub cada 3 horas)
   ========================================================= */
{
// ---------- AJUSTES (puedes cambiarlos sin miedo) ----------
const CONFIG = {
  canal: "https://www.youtube.com/@SANGAERXD?sub_confirmation=1",
  mensajeSorpresa: "Esta web es tu regalo.\nSigue subiendo vídeos, que lo haces de lujo.\n¡A por los 1.000 pingüinitos! 🐧🔥",
  porPagina: 24,
  diasNuevo: 7,
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = new Intl.NumberFormat("es-ES");
const corto = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " M"
  : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(".", ",").replace(",0", "") + " K" : String(n);
const reduceMov = matchMedia("(prefers-reduced-motion: reduce)").matches;

$$("[data-canal]").forEach((a) => (a.href = CONFIG.canal));

// ---------- Cabecera que se vuelve sólida al bajar ----------
const nav = $("#nav");
const onScroll = () => nav.classList.toggle("pegada", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- El pingüino te sigue con la mirada ----------
const ojos = $(".pingu-ojos");
if (ojos && !reduceMov) addEventListener("pointermove", (e) => {
  const dx = (e.clientX / innerWidth - 0.5) * 8, dy = (e.clientY / innerHeight - 0.5) * 6;
  ojos.style.transform = `translate(${dx}px,${dy}px)`;
}, { passive: true });

// ---------- Datos ----------
let VIDEOS = [], TOP = new Set();
const estado = { tipo: "todo", cat: "Todas", orden: "nuevos", q: "", mostrados: CONFIG.porPagina };
let listaActual = [];

const hace = (iso) => {
  if (!iso) return "";
  const d = (Date.now() - new Date(iso)) / 864e5;
  if (d < 1) return "hoy";
  if (d < 2) return "ayer";
  if (d < 30) return `hace ${Math.floor(d)} días`;
  if (d < 365) { const m = Math.floor(d / 30); return `hace ${m} ${m === 1 ? "mes" : "meses"}`; }
  const a = Math.floor(d / 365); return `hace ${a} ${a === 1 ? "año" : "años"}`;
};
const mmss = (s) => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "";
const esNuevo = (v) => v.fecha && (Date.now() - new Date(v.fecha)) / 864e5 <= CONFIG.diasNuevo;
const COLORES = [["#FF8A1F", "#FF9F45"], ["#FF4FA3", "#FF6CB4"], ["#3BB6E8", "#5CC6F0"], ["#7A5CFF", "#8F76FF"], ["#22C27A", "#3DD68E"]];

function tarjeta(v, extra = "") {
  const short = v.tipo === "short";
  const [c1, c2] = COLORES[v.id.charCodeAt(0) % COLORES.length];
  const img = short ? `https://i.ytimg.com/vi/${v.id}/oardefault.jpg` : `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  const etq = [
    esNuevo(v) ? `<span class="etq etq-nuevo">Nuevo</span>` : "",
    TOP.has(v.id) ? `<span class="etq etq-top">Top 3</span>` : "",
    short ? `<span class="etq etq-short">Short</span>` : "",
  ].join("");
  const meta = [`${corto(v.visitas)} visitas`, hace(v.fecha)].filter(Boolean).join(" · ");
  return `<button type="button" class="tarjeta ${short ? "es-short" : "es-video"}" data-id="${esc(v.id)}" ${extra}>
    <div class="mini" style="--c1:${c1};--c2:${c2}">
      <div class="sin-img">${esc(v.categoria)}</div>
      <img src="${img}" alt="" loading="lazy" data-alt="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg">
      <div class="etiquetas">${etq}</div>
      ${!short && v.duracion ? `<span class="dur">${mmss(v.duracion)}</span>` : ""}
      <span class="play"></span>
    </div>
    <p class="t-titulo">${esc(v.titulo)}</p>
    <p class="t-meta">${esc(meta)}</p>
  </button>`;
}

// Si la miniatura vertical no existe, prueba la normal; si tampoco, deja el cartel de color
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName !== "IMG" || !img.closest(".mini")) return;
  if (img.dataset.alt && img.src !== img.dataset.alt) { img.src = img.dataset.alt; img.dataset.alt = ""; }
  else img.remove();
}, true);
// YouTube devuelve una imagen gris de 120px cuando no hay miniatura: también la descartamos
document.addEventListener("load", (e) => {
  const img = e.target;
  if (img.tagName === "IMG" && img.closest(".mini") && img.naturalWidth === 120) {
    if (img.dataset.alt) { img.src = img.dataset.alt; img.dataset.alt = ""; } else img.remove();
  }
}, true);

// ---------- Contadores animados ----------
function cuenta(el, fin, formato) {
  if (reduceMov) { el.textContent = formato(fin); return; }
  const t0 = performance.now(), dur = 1600;
  const paso = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = formato(Math.round(fin * e));
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// ---------- Pintar secciones ----------
function pintarUltimo() {
  const lista = [...VIDEOS].sort(ordenar("nuevos")).slice(0, 5);
  $("#ultimo-grid").innerHTML = lista.map((v) => tarjeta(v)).join("");
}
function pintarPodio() {
  const top = [...VIDEOS].sort(ordenar("vistos")).slice(0, 3);
  $("#podio-grid").innerHTML = top.map((v, i) => `<div class="escalon p${i + 1}">
      <span class="visitas-podio">${esc(corto(v.visitas))} visitas</span>
      ${tarjeta(v)}
      <div class="bloque">${i + 1}</div>
    </div>`).join("");
}
function pintarChips() {
  const cuentas = {};
  VIDEOS.filter((v) => estado.tipo === "todo" || v.tipo === estado.tipo)
    .forEach((v) => (cuentas[v.categoria] = (cuentas[v.categoria] || 0) + 1));
  const total = Object.values(cuentas).reduce((a, b) => a + b, 0);
  const cats = ["Todas", ...Object.keys(cuentas).sort((a, b) => cuentas[b] - cuentas[a])];
  if (!cats.includes(estado.cat)) estado.cat = "Todas";
  $("#chips").innerHTML = cats.map((c) => `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === estado.cat}">
    ${esc(c)}<small>${c === "Todas" ? total : cuentas[c]}</small></button>`).join("");
}
function ordenar(modo) {
  const t = (v) => (v.fecha ? new Date(v.fecha).getTime() : -v.orden);
  return {
    nuevos: (a, b) => t(b) - t(a),
    antiguos: (a, b) => t(a) - t(b),
    vistos: (a, b) => b.visitas - a.visitas,
    likes: (a, b) => (b.likes ?? -1) - (a.likes ?? -1) || b.visitas - a.visitas,
  }[modo];
}
const quitarTildes = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function pintarRejilla() {
  const q = quitarTildes(estado.q.trim());
  listaActual = VIDEOS.filter((v) =>
    (estado.tipo === "todo" || v.tipo === estado.tipo) &&
    (estado.cat === "Todas" || v.categoria === estado.cat) &&
    (!q || quitarTildes(v.titulo).includes(q))
  ).sort(ordenar(estado.orden));
  const vis = listaActual.slice(0, estado.mostrados);
  $("#rejilla").innerHTML = vis.map((v) => tarjeta(v)).join("");
  $("#vacio").hidden = listaActual.length > 0;
  const btn = $("#cargar-mas");
  btn.hidden = listaActual.length <= estado.mostrados;
  btn.textContent = `Cargar más vídeos (quedan ${listaActual.length - vis.length})`;
  $("#contador").textContent = listaActual.length === VIDEOS.length
    ? `${VIDEOS.length} vídeos y contando.`
    : `${listaActual.length} de ${VIDEOS.length} vídeos.`;
  try { localStorage.setItem("sangaer-filtros", JSON.stringify({ tipo: estado.tipo, orden: estado.orden })); } catch {}
}

// ---------- Filtros ----------
$$(".segm button").forEach((b) => b.addEventListener("click", () => {
  estado.tipo = b.dataset.tipo; estado.mostrados = CONFIG.porPagina;
  $$(".segm button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  pintarChips(); pintarRejilla();
}));
$("#chips").addEventListener("click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  estado.cat = c.dataset.cat; estado.mostrados = CONFIG.porPagina;
  $$(".chip").forEach((x) => x.setAttribute("aria-pressed", x === c));
  pintarRejilla();
});
$("#orden").addEventListener("change", (e) => { estado.orden = e.target.value; estado.mostrados = CONFIG.porPagina; pintarRejilla(); });
let temp;
$("#buscar").addEventListener("input", (e) => { clearTimeout(temp); temp = setTimeout(() => { estado.q = e.target.value; estado.mostrados = CONFIG.porPagina; pintarRejilla(); }, 150); });
$("#cargar-mas").addEventListener("click", () => { estado.mostrados += CONFIG.porPagina; pintarRejilla(); });
$("#limpiar").addEventListener("click", () => {
  Object.assign(estado, { tipo: "todo", cat: "Todas", q: "", mostrados: CONFIG.porPagina });
  $("#buscar").value = ""; $$(".segm button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tipo === "todo"));
  pintarChips(); pintarRejilla();
});

// ---------- Reproductor ----------
const visor = $("#visor");
let colaVisor = [], posVisor = 0;
function abrir(id, origen) {
  colaVisor = origen && origen.closest("#rejilla") ? listaActual : [...VIDEOS].sort(ordenar("nuevos"));
  posVisor = Math.max(0, colaVisor.findIndex((v) => v.id === id));
  mostrar();
  if (!visor.open) visor.showModal();
}
function mostrar() {
  const v = colaVisor[posVisor]; if (!v) return;
  const short = v.tipo === "short";
  $(".visor-caja").classList.toggle("vertical", short);
  $("#visor-marco").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&playsinline=1"
    title="${esc(v.titulo)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  $("#visor-titulo").textContent = v.titulo;
  $("#visor-yt").href = short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
}
const moverVisor = (d) => { posVisor = (posVisor + d + colaVisor.length) % colaVisor.length; mostrar(); };
document.addEventListener("click", (e) => { const t = e.target.closest(".tarjeta"); if (t) abrir(t.dataset.id, t); });
$("#visor-cerrar").addEventListener("click", () => visor.close());
$("#visor-ant").addEventListener("click", () => moverVisor(-1));
$("#visor-sig").addEventListener("click", () => moverVisor(1));
visor.addEventListener("close", () => ($("#visor-marco").innerHTML = ""));
visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
visor.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") moverVisor(1); if (e.key === "ArrowLeft") moverVisor(-1); });

// ---------- Confeti y lluvia de pingüinos ----------
const lienzo = $("#confeti"), ctx = lienzo.getContext("2d");
let piezas = [], animando = false;
const PINGU = new Image();
PINGU.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">${$("#pingu-mini").innerHTML}</svg>`);
function lanzar(n, pingus = false) {
  if (reduceMov) return;
  const dpr = devicePixelRatio || 1;
  lienzo.width = innerWidth * dpr; lienzo.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ["#FF8A1F", "#FFD23F", "#FF4FA3", "#8FE6FF", "#fff"];
  for (let i = 0; i < n; i++) piezas.push({
    x: pingus ? Math.random() * innerWidth : innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: pingus ? -60 - Math.random() * innerHeight : innerHeight * 0.75,
    vx: pingus ? (Math.random() - 0.5) * 2 : (Math.random() - 0.5) * 16,
    vy: pingus ? 2 + Math.random() * 3 : -10 - Math.random() * 12,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    t: pingus ? 34 + Math.random() * 30 : 8 + Math.random() * 8,
    c: cols[i % cols.length], p: pingus, vida: 0,
  });
  if (!animando) { animando = true; requestAnimationFrame(frame); }
}
function frame() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  piezas = piezas.filter((p) => p.y < innerHeight + 80 && p.vida < 600);
  for (const p of piezas) {
    p.vida++; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    if (!p.p) { p.vy += 0.35; p.vx *= 0.99; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
    if (p.p) ctx.drawImage(PINGU, -p.t / 2, -p.t / 2, p.t, p.t * 1.1);
    else { ctx.fillStyle = p.c; ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2); }
    ctx.restore();
  }
  if (piezas.length) requestAnimationFrame(frame); else { animando = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}

// ---------- Botón NO PULSAR ----------
const sorpresa = $("#sorpresa");
let pulsaciones = 0;
$("#sorpresa-msg").textContent = CONFIG.mensajeSorpresa;
$("#no-pulsar").addEventListener("click", () => {
  pulsaciones++;
  $("#sorpresa-titulo").textContent = pulsaciones === 1 ? "¡Te dije que no lo pulsaras!" : `¡Otra vez! Ya van ${pulsaciones} 😂`;
  lanzar(160); lanzar(14, true);
  sorpresa.showModal();
});
$("#sorpresa-cerrar").addEventListener("click", () => sorpresa.close());

// ---------- Código secreto: ↑ ↑ ↓ ↓ ← → ← → B A ----------
const SECRETO = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let progreso = 0;
addEventListener("keydown", (e) => {
  if (visor.open || e.target.matches("input,select")) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  progreso = k === SECRETO[progreso] ? progreso + 1 : (k === SECRETO[0] ? 1 : 0);
  if (progreso === SECRETO.length) { progreso = 0; lanzar(60, true); }
});
// En el móvil: tocar 5 veces seguidas el pingüino de la portada
let toques = 0, tToques;
$(".titular-caja").addEventListener("click", (e) => {
  if (!e.target.closest(".pingu")) return;
  toques++; clearTimeout(tToques); tToques = setTimeout(() => (toques = 0), 1200);
  if (toques >= 5) { toques = 0; lanzar(60, true); }
});
$(".pingu").style.pointerEvents = "auto";

// ---------- Arranque ----------
try { const g = JSON.parse(localStorage.getItem("sangaer-filtros") || "{}");
  if (g.tipo) { estado.tipo = g.tipo; $$(".segm button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tipo === g.tipo)); }
  if (g.orden) { estado.orden = g.orden; $("#orden").value = g.orden; }
} catch {}

fetch("videos.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((d) => {
    VIDEOS = d.videos || [];
    TOP = new Set([...VIDEOS].sort(ordenar("vistos")).slice(0, 3).map((v) => v.id));
    const c = d.canal || {};
    const visitas = c.visitas || VIDEOS.reduce((a, v) => a + v.visitas, 0);
    cuenta($('[data-cuenta="suscriptores"]'), c.suscriptores || 0, (n) => nf.format(n));
    cuenta($('[data-cuenta="videos"]'), VIDEOS.length, (n) => nf.format(n));
    cuenta($('[data-cuenta="visitas"]'), visitas, corto);
    if (!VIDEOS.some((v) => v.likes != null)) $('#orden option[value="likes"]').remove();
    if (estado.orden === "likes" && !$('#orden option[value="likes"]')) estado.orden = "nuevos";
    if (d.actualizado) $("#actualizado").textContent = "Vídeos actualizados " + hace(d.actualizado).replace(/^hoy$/, "hoy");
    pintarUltimo(); pintarPodio(); pintarChips(); pintarRejilla();
  })
  .catch(() => {
    $("#contador").textContent = "No se han podido cargar los vídeos. Recarga la página en un momento.";
  });
}


// ---------- Ranking del juego ----------
(async function pintarRanking() {
  const lista = document.getElementById("ranking-lista"), rec = document.getElementById("record-top");
  if (!lista || typeof Ranking === "undefined") return;
  const limpio = (t) => String(t).replace(/[<>&"]/g, "");
  try {
    const top = await Ranking.top(10);
    if (!top.length) { lista.innerHTML = '<li class="ranking-vacio">Todavía no hay puntuaciones. ¡Sé el primero!</li>'; return; }
    rec.hidden = false;
    rec.innerHTML = `<small>Récord actual</small><b>${top[0].puntos.toLocaleString("es-ES")}</b> · ${limpio(top[0].nombre)}`;
    const med = ["🥇", "🥈", "🥉"];
    lista.innerHTML = top.map((r, k) => `<li><span class="pos">${med[k] || k + 1}</span><span class="nom">${limpio(r.nombre)}<small>Nivel ${r.nivel}</small></span><span class="pts">${r.puntos.toLocaleString("es-ES")}</span></li>`).join("");
  } catch {
    lista.innerHTML = '<li class="ranking-vacio">No se ha podido cargar el ranking ahora mismo.</li>';
  }
})();
