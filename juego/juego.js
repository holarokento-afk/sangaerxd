/* =========================================================
   SANGAER: FUGA HELADA · motor del juego
   Inspirado en la mecánica de los clásicos de 8 bits:
   rodea los bloques de hielo con tus huellas para abrirlos,
   encuentra la llave y el huevo dorado y escapa por la puerta.
   Todo se dibuja con código (no hay imágenes).
   ========================================================= */
(() => {
"use strict";
const A = AJUSTES, C = A.colores;

// ---------- Mapa ----------
// Fila 0 = muro superior con la puerta. Debajo, pasillos y bloques.
const BW = A.anchoBloque, BH = A.altoBloque, NX = A.bloquesAncho, NY = A.bloquesAlto;
const W = NX * (BW + 1) + 1;
const H = 1 + NY * (BH + 1) + 1;
const PUERTA_X = (NX % 2 === 0) ? (NX / 2) * (BW + 1) : Math.floor(NX / 2) * (BW + 1);
const INICIO = { x: PUERTA_X, y: 1 };
const DIRS = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] };
const OPUESTA = { arriba: "abajo", abajo: "arriba", izquierda: "derecha", derecha: "izquierda" };

const rotas = new Set(); // casillas de bloques de esquina que se han roto (se puede pasar por encima)
const esPasillo = (x, y) => y >= 1 && y < H && x >= 0 && x < W &&
  (x % (BW + 1) === 0 || (y - 1) % (BH + 1) === 0 || rotas.has(x + "," + y));

// Bloques con su perímetro
const BLOQUES = [];
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const x0 = i * (BW + 1) + 1, y0 = 1 + j * (BH + 1) + 1;
  const borde = [];
  for (let x = x0 - 1; x <= x0 + BW; x++) { borde.push([x, y0 - 1]); borde.push([x, y0 + BH]); }
  for (let y = y0; y < y0 + BH; y++) { borde.push([x0 - 1, y]); borde.push([x0 + BW, y]); }
  BLOQUES.push({ i, j, x0, y0, borde });
}
// Para cada casilla de pasillo, qué bloques toca (para comprobar rápido)
const BLOQUES_DE = {};
BLOQUES.forEach((b, n) => b.borde.forEach(([x, y]) => ((BLOQUES_DE[x + "," + y] ||= []).push(n))));

// ---------- Estado ----------
let estado = "titulo";      // titulo | jugando | pausa | muerto | nivelOK | fin
let nivel = 1, puntos = 0, vidas = A.vidas, record = leerRecord();
let huellas, bloques, jugador, enemigos, tieneLlave, tieneHuevo, tieneBola, puertaAbierta;
let tiempo = 0, temporizador = 0, invulnerable = 0, particulas = [], textos = [], sacudida = 0;
let voladores = [], aviso = 0, bonusNivel = 0, caminoPuerta = [], destello = 0, ondas = [], destelloMorado = 0, congelado = 0, enBonus = false, tiempoBonus = 0, vidaGanada = false, monedas = [], anillos = [], combo = 0, comboT = 0, imanT = 0, monedaX2 = false, rachaCajas = 0, ultimaCaja = -9;
const teclas = []; // direcciones pulsadas, la última manda

const glaciar = () => Math.ceil(nivel / A.nivelesPorGlaciar);
const nivelEnGlaciar = () => ((nivel - 1) % A.nivelesPorGlaciar) + 1;
const esNavidad = () => { const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 7); };
const listaMundos = () => (esNavidad() && A.mundosNavidad
  ? [A.mundosNavidad[0], ...A.mundos.slice(0, 2), A.mundosNavidad[1], ...A.mundos.slice(2)] : A.mundos);
const mundo = () => { const l = listaMundos(); return l[(nivel - 1) % l.length]; };
function aplicarMundo() {
  // Cambia los colores del tablero y del fondo de la página al mundo de este nivel
  const mu = mundo(); Object.assign(C, mu); C.navidad = !!mu.navidad;
  document.body.style.background = `radial-gradient(circle at 50% 0, ${C.muro[1]}, ${C.fondo} 60%)`;
}
const velEnemigo = () => Math.min(A.velocidadEnemigoBase + (nivel - 1) * A.subidaPorNivel, A.velocidadEnemigoMax);

function leerRecord() { try { return +localStorage.getItem("fugaHelada.record") || 0; } catch { return 0; } }
function guardarRecord() { try { localStorage.setItem("fugaHelada.record", record); } catch {} }

function barajar(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function prepararNivel() {
  huellas = Array.from({ length: H }, () => Array(W).fill(0));
  const bolsa = [];
  for (const [tipo, n] of Object.entries(A.contenido)) for (let k = 0; k < n; k++) bolsa.push(tipo);
  while (bolsa.length < BLOQUES.length) bolsa.push("vacio");
  bolsa.length = BLOQUES.length;
  barajar(bolsa);
  bloques = BLOQUES.map((b, n) => ({ ...b, dentro: bolsa[n], abierto: false, anim: 0, rompe: 0, meme: bolsa[n] === "meme" ? memeAlAzar() : null }));
  // Los memes marcados con "siempre" se turnan: un nivel sale FAAH, el siguiente SIX SEVEN, y así
  const fijos = A.memes.filter((m) => m.siempre).sort((a, b) => !!b.especial - !!a.especial), cajas = bloques.filter((b) => b.dentro === "meme");
  if (fijos.length && cajas.length) cajas[Math.floor(Math.random() * cajas.length)].meme = fijos[(nivel - 1) % fijos.length];
  // Desde el nivel 3, una caja vacía guarda el reloj que congela el tiempo
  if (nivel >= A.relojDesdeNivel) {
    const v = barajar(bloques.filter((b) => b.dentro === "vacio")), n = nivel >= 5 ? A.relojesDesdeNivel5 : 1;
    v.slice(0, n).forEach((b) => (b.dentro = "reloj"));
  }
  congelado = 0; rotas.clear(); monedas = [];
  // 3 bloques al azar (cualquiera) se convierten en túnel al abrirlos
  barajar(bloques.slice()).slice(0, A.atajosPorNivel).forEach((b) => (b.atajo = true));
  tieneLlave = tieneHuevo = tieneBola = puertaAbierta = false;
  particulas = []; textos = []; voladores = []; caminoPuerta = []; aviso = 0;
  colocarPersonajes(true);
}

function memeAlAzar() {
  // Elige un meme del banco según la probabilidad de su rareza
  const peso = (m) => (m.siempre ? 0 : A.probMeme[m.rareza] || 1);
  let r = Math.random() * A.memes.reduce((s, m) => s + peso(m), 0);
  for (const m of A.memes) { r -= peso(m); if (r <= 0) return m; }
  return A.memes[0];
}

function colocarPersonajes(nuevoNivel) {
  jugador = { x: INICIO.x, y: INICIO.y, dir: null, prog: 0, mira: "abajo", paso: 0, vel: A.velocidadPinguino };
  huellas[INICIO.y][INICIO.x] = 1;
  const cuantos = nuevoNivel ? A.enemigosAlEmpezar(nivel) : enemigos.length;
  const tipos = nuevoNivel ? tiposDelNivel(cuantos) : enemigos.map((e) => e.tipo);
  enemigos = [];
  const sitios = barajar(casillasLejanas(INICIO.x, INICIO.y, 9));
  tipos.forEach((t, k) => enemigos.push(crearEnemigo(t, sitios[k % sitios.length], 0.9 + k * 0.6)));
  invulnerable = 1.2;
}

function tiposDelNivel(cuantos) {
  // Bichos variados: siempre una morsa y el resto se reparte entre los demás disponibles
  const otros = barajar(Object.keys(A.enemigos).filter((k) => (k !== "morsacho" || nivel >= 4) && !A.enemigos[k].soloCaja && A.enemigos[k].desdeNivel <= nivel));
  const lista = ["morsacho"];
  for (let k = 1; k < cuantos; k++) {
    let t = otros.length ? otros[(k - 1) % otros.length] : "morsacho";
    if (t === "ninja" && lista.includes("ninja")) t = A.enemigos.kraken.desdeNivel <= nivel ? "kraken" : "morsacho"; // solo una Foca Ninja a la vez
    lista.push(t);
  }
  return lista;
}
function casillasLejanas(px, py, minDist) {
  const r = [];
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++)
    if (esPasillo(x, y) && Math.abs(x - px) + Math.abs(y - py) >= minDist) r.push([x, y]);
  return r;
}
function crearEnemigo(tipo, [x, y], espera) {
  return { tipo, x, y, dir: null, prog: 0, mira: "abajo", paso: Math.random() * 6, espera, aparece: 0, congelado: 0 };
}

// ---------- Movimiento en rejilla ----------
const libre = (x, y, esJugador) => esPasillo(x, y) || (esJugador && puertaAbierta && x === PUERTA_X && y === 0);
const posicion = (e) => {
  if (!e.dir) return [e.x, e.y];
  const [dx, dy] = DIRS[e.dir];
  return [e.x + dx * e.prog, e.y + dy * e.prog];
};

function mover(e, dist, decidir, alEntrar) {
  let seguridad = 8;
  while (dist > 0 && seguridad--) {
    if (e.prog === 0) {
      const d = decidir(e);
      if (!d) { e.dir = null; return; }
      e.dir = d; e.mira = d;
    }
    e.prog += dist;
    if (e.prog >= 1) {
      dist = e.prog - 1;
      const [dx, dy] = DIRS[e.dir];
      e.x += dx; e.y += dy; e.prog = 0;
      alEntrar && alEntrar(e);
      if (estado !== "jugando") return;
    } else dist = 0;
  }
}

function decidirJugador(e) {
  const ok = (d) => { const [dx, dy] = DIRS[d]; return libre(e.x + dx, e.y + dy, true); };
  const quiere = teclas[teclas.length - 1];
  // Giro anticipado: si vas lanzado y pides un giro (o inclinas el joystick hacia él), gira en el primer cruce
  if (e.dir) {
    for (let k = teclas.length - 1; k >= 0; k--) {
      const d = teclas[k];
      if (d !== e.dir && d !== OPUESTA[e.dir] && ok(d)) return d;
    }
  }
  for (let k = teclas.length - 1; k >= 0; k--) if (ok(teclas[k])) return teclas[k];
  // Si el giro todavía no cabe, sigue recto hasta el siguiente cruce
  if (e.dir && quiere !== OPUESTA[e.dir] && ok(e.dir)) return e.dir;
  return null;
}

function decidirEnemigo(e) {
  const cfg = A.enemigos[e.tipo];
  const opciones = Object.keys(DIRS).filter((d) => { const [dx, dy] = DIRS[d]; return libre(e.x + dx, e.y + dy, false); });
  let validas = opciones.filter((d) => d !== OPUESTA[e.dir]);
  if (!validas.length) validas = opciones;
  if (!validas.length) return null;
  if (Math.random() < cfg.persigue) {
    if (cfg.listo) { const d = primerPasoHacia(e.x, e.y, jugador.x, jugador.y); if (d && validas.includes(d)) return d; }
    validas.sort((a, b) => distTras(e, a) - distTras(e, b));
    return validas[0];
  }
  return validas[Math.floor(Math.random() * validas.length)];
}
const distTras = (e, d) => { const [dx, dy] = DIRS[d]; return Math.abs(e.x + dx - jugador.x) + Math.abs(e.y + dy - jugador.y); };

function camino(sx, sy, tx, ty) {
  const previo = new Map([[sx + "," + sy, null]]), cola = [[sx, sy]];
  while (cola.length) {
    const [x, y] = cola.shift();
    if (x === tx && y === ty) { const r = []; let k = x + "," + y; while (k) { r.push(k.split(",").map(Number)); k = previo.get(k); } return r.reverse(); }
    for (const d in DIRS) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = nx + "," + ny; if (!previo.has(k) && esPasillo(nx, ny)) { previo.set(k, x + "," + y); cola.push([nx, ny]); } }
  }
  return [];
}

function primerPasoHacia(sx, sy, tx, ty) {
  const vistos = new Set([sx + "," + sy]), cola = [[sx, sy, null]];
  while (cola.length) {
    const [x, y, primero] = cola.shift();
    if (x === tx && y === ty) return primero;
    for (const d in DIRS) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = nx + "," + ny;
      if (!vistos.has(k) && esPasillo(nx, ny)) { vistos.add(k); cola.push([nx, ny, primero || d]); }
    }
  }
  return null;
}

// ---------- Reglas ----------
function alEntrarJugador(e) {
  if (e.y === 0 && e.x === PUERTA_X) { ganarNivel(); return; }
  if (!huellas[e.y][e.x]) { huellas[e.y][e.x] = 1; }
  Sonido.paso();
  for (const n of BLOQUES_DE[e.x + "," + e.y] || []) {
    const b = bloques[n];
    if (!b.abierto && b.borde.every(([x, y]) => huellas[y][x])) abrirBloque(b);
  }
  // Con la puerta abierta, basta con volver a la casilla del iglú
  if (estado === "jugando" && puertaAbierta && e.x === PUERTA_X && e.y === 1) ganarNivel();
}

function romperBloque(b) {
  if (b.roto || !bloques.includes(b)) return;
  b.roto = true;
  for (let y = b.y0; y < b.y0 + BH; y++) for (let x = b.x0; x < b.x0 + BW; x++) rotas.add(x + "," + y);
  esquirlas(b); Sonido.crack(); sacudida = Math.max(sacudida, 0.2);
  texto(b.x0 + BW / 2 - 0.5, b.y0 + BH / 2 - 0.5, "¡ATAJO!", C.hieloClaro);
}

function abrirBloque(b) {
  b.abierto = true; b.anim = 0; b.rompe = 0.22;
  // Los bloques atajo se convierten en túnel al poco de abrirlos: se puede pasar por dentro
  if (b.atajo) setTimeout(() => romperBloque(b), 1400);
  const cx = b.x0 + BW / 2 - 0.5, cy = b.y0 + BH / 2 - 0.5;
  rachaCajas = tiempo - ultimaCaja < 5 ? rachaCajas + 1 : 0; ultimaCaja = tiempo;
  Sonido.abrir(rachaCajas); sacudida = Math.max(sacudida, 0.18);
  setTimeout(() => esquirlas(b), 220);
  const despues = (f) => setTimeout(f, 230);
  switch (b.dentro) {
    case "pinata": case "iman": case "x2": {
      // Cajas del bonus: piñatas de hielo que lanzan monedas
      confeti(cx, cy, 30); chispas(cx, cy, C.amarillo, 20); sacudida = Math.max(sacudida, 0.3); despues(Sonido.pinata);
      sumar(A.puntosPinata * glaciar(), cx, cy, b.dentro === "pinata" ? "¡PIÑATA!" : null);
      const huecos = barajar(b.borde.filter(([x, y]) => !monedas.some((mm) => mm.x === x && mm.y === y))).slice(0, A.monedasPinata);
      huecos.forEach(([x, y], q) => monedas.push({ x, y, fase: Math.random() * 6, fx: cx, fy: cy, vuelo: -q * 0.06 }));
      if (b.dentro === "iman") { imanT = A.segundosIman; Sonido.iman(); mostrarAviso("¡IMÁN!", "Todas las monedas vienen hacia ti", 1.1); }
      if (b.dentro === "x2") { monedaX2 = true; destello = Math.max(destello, 0.3); mostrarAviso("¡MONEDAS x2!", "Cada moneda vale el doble", 1.1); }
      break;
    }
    case "meme": {
      const m = b.meme, pts = (A.puntosMeme[m.rareza] || 100) * glaciar();
      sumar(pts, cx, cy, `¡${m.texto}!`);
      if (m.rareza === "legendario") {
        despues(Sonido.llave); destello = Math.max(destello, 0.4); sacudida = Math.max(sacudida, 0.3);
        chispas(cx, cy, C.amarillo, 40); confeti(cx, cy, 40); mostrarAviso("¡MEME LEGENDARIO!", `${m.texto} · +${pts.toLocaleString("es-ES")} puntos`, 1.8);
      } else if (m.especial) {
        // FAAH: grito, ondas moradas, pantalla morada, temblor y confeti
        despues(Sonido.faah); destelloMorado = 0.55; sacudida = Math.max(sacudida, 0.6);
        for (let k = 0; k < 3; k++) ondas.push({ x: cx, y: cy, r: 0, retraso: k * 0.15 });
        chispas(cx, cy, "#B15CFF", 50); confeti(cx, cy, 40);
        mostrarAviso("¡FAAAAH!", `Meme épico · +${pts.toLocaleString("es-ES")} puntos`, 1.8);
      } else if (m.rareza === "epico") { despues(Sonido.objeto); chispas(cx, cy, "#B15CFF", 24); }
      else despues(Sonido.pez);
      break;
    }
    case "llave": tieneLlave = true; sumar(A.puntos.llave, cx, cy, "¡LLAVE!"); despues(Sonido.llave); volar("llave", cx, cy); break;
    case "huevo":
      tieneHuevo = true; sumar(A.puntos.huevo, cx, cy, "¡LOGO SANGAER!"); despues(Sonido.llave); volar("huevo", cx, cy);
      destello = Math.max(destello, 0.45); sacudida = Math.max(sacudida, 0.3); chispas(cx, cy, C.amarillo, 50); confeti(cx, cy, 50);
      if (!tieneLlave) mostrarAviso("¡LOGO SANGAER!", "Ahora busca la llave", 1.8);
      break;
    case "reloj":
      congelado = A.segundosCongelado; despues(Sonido.congelar);
      destello = Math.max(destello, 0.35); chispas(cx, cy, "#8FE6FF", 40);
      for (let k = 0; k < 2; k++) ondas.push({ x: cx, y: cy, r: 0, retraso: k * 0.15, color: "#BFF3FF", sombra: "#3BE0FF" });
      mostrarAviso("¡TIEMPO CONGELADO!", `Los bichos no te pueden tocar durante ${A.segundosCongelado} segundos`, 2.2);
      break;
    case "bolaNieve":
      tieneBola = true; texto(cx, cy, "¡BOLA DE NIEVE!", C.hieloClaro); despues(Sonido.objeto); volar("bolaNieve", cx, cy);
      chispas(cx, cy, "#BFF3FF", 30); mostrarAviso("¡PROTEGIDO!", "Choca con un bicho para congelarlo", 2.2);
      break;
    case "enemigo": {
      const sitio = b.borde.slice().sort((p, q) => dist2(q, jugador) - dist2(p, jugador))[0];
      enemigos.push(crearEnemigo("yeti", sitio, 0.6));
      texto(cx, cy, "¡UN MINI YETI!", C.rosa); Sonido.alarma(); sacudida = 0.35;
      break;
    }
    default: despues(Sonido.vacio); if (!b.atajo) b.gif = Gifs.siguiente(); // las cajas vacías enseñan un GIF
  }
  if (tieneLlave && tieneHuevo && !puertaAbierta) {
    puertaAbierta = true; setTimeout(Sonido.puerta, 500);
    chispas(PUERTA_X, 0.5, C.amarillo, 30); setTimeout(() => { destello = 0.7; sacudida = Math.max(sacudida, 0.25); chispas(PUERTA_X, 1, C.amarillo, 40); }, 450);
    mostrarAviso("¡Puerta abierta!", "Vuelve al iglú para pasar de nivel", 2.6);
    if (jugador.x === PUERTA_X && jugador.y === 1 && jugador.prog === 0) setTimeout(() => estado === "jugando" && ganarNivel(), 600);
  }
}

function confeti(x, y, n) {
  const cols = [C.naranja, C.amarillo, C.rosa, "#8FE6FF", "#FFFFFF"];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 5;
    particulas.push({ forma: "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, vida: 1.2 + Math.random() * 0.6,
      color: cols[k % cols.length], t: 0.16 + Math.random() * 0.1, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, g: 0.7 });
  }
}

function esquirlas(b) {
  for (let k = 0; k < 18; k++) {
    const x = b.x0 - 0.5 + Math.random() * BW, y = b.y0 - 0.5 + Math.random() * BH;
    const a = Math.random() * Math.PI * 2, v = 2.5 + Math.random() * 4;
    particulas.push({ forma: "esquirla", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, vida: 0.6 + Math.random() * 0.4,
      color: Math.random() < 0.5 ? C.hielo : C.hieloClaro, t: 0.18 + Math.random() * 0.22, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14 });
  }
  chispas(b.x0 + BW / 2 - 0.5, b.y0 + BH / 2 - 0.5, "#FFFFFF", 10);
}

// El objeto vuela desde el bloque hasta su casilla del marcador
function volar(tipo, x, y) {
  const chip = document.getElementById({ llave: "obj-llave", huevo: "obj-huevo", bolaNieve: "obj-bola" }[tipo]);
  const rc = chip.getBoundingClientRect(), rl = lienzo.getBoundingClientRect();
  const tx = (rc.left + rc.width / 2 - rl.left - OX - T / 2) / T, ty = (rc.top + rc.height / 2 - rl.top - OY - T / 2) / T;
  voladores.push({ tipo, x0: x, y0: y, tx, ty, t: -0.25, chip });
}

function mostrarAviso(t, s, seg) { mostrarBanner(t, s); aviso = Math.min(seg, 1.1); }
const dist2 = ([x, y], j) => (x - j.x) ** 2 + (y - j.y) ** 2;

function sumar(n, x, y, etiqueta) {
  puntos += n;
  texto(x, y, etiqueta ? `${etiqueta} +${n}` : `+${n}`, C.amarillo);
  if (puntos > record) { record = puntos; guardarRecord(); }
  actualizarHUD();
}
function texto(x, y, t, color) { textos.push({ x, y, t, color, vida: 0.9 }); }
function chispas(x, y, color, n) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 4;
    particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, vida: 0.5 + Math.random() * 0.5, color, t: 0.08 + Math.random() * 0.1 });
  }
}

function choques() {
  if (invulnerable > 0 || congelado > 0) return;
  const [jx, jy] = posicion(jugador);
  for (let k = enemigos.length - 1; k >= 0; k--) {
    const e = enemigos[k];
    if (e.espera > 0) continue;
    const [ex, ey] = posicion(e);
    if (Math.abs(ex - jx) < 0.62 && Math.abs(ey - jy) < 0.62) {
      if (tieneBola) {
        tieneBola = false; enemigos.splice(k, 1);
        chispas(ex, ey, C.hieloClaro, 26); sumar(A.puntos.enemigo, ex, ey, "¡CONGELADO!");
        for (let q = 0; q < 16; q++) { const a = (q / 16) * Math.PI * 2, v = 3 + Math.random() * 3;
          particulas.push({ forma: "esquirla", x: jx, y: jy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, vida: 0.7, color: "#D6F6FF", t: 0.16, rot: a, vr: 8 }); }
        Sonido.golpe(); Sonido.crack(); sacudida = 0.3; invulnerable = 0.4; destello = Math.max(destello, 0.25);
      } else { perderVida(); }
      return;
    }
  }
}

function perderVida() {
  vidas--; actualizarHUD(); Sonido.muerte(); sacudida = 0.5;
  const [jx, jy] = posicion(jugador); chispas(jx, jy, C.rosa, 30);
  if (vidas <= 0) { cambiarEstado("fin"); return; }
  cambiarEstado("muerto"); temporizador = 1.6;
}

function ganarNivel() {
  if (estado !== "jugando") return;
  bonusNivel = A.puntos.nivel * glaciar();
  vidaGanada = nivel % A.vidaExtraCada === 0 && vidas < 9; if (vidaGanada) vidas++;
  puntos += bonusNivel; if (puntos > record) { record = puntos; guardarRecord(); }
  actualizarHUD();
  Musica.parar(); Sonido.nivel(); cambiarEstado("nivelOK"); temporizador = 3.2;
  mostrarBanner("¡Nivel superado!", "+0 puntos");
  for (let k = 0; k < 90; k++) {
    const cols = [C.naranja, C.amarillo, C.rosa, "#8FE6FF", "#FFFFFF"];
    particulas.push({ forma: "confeti", x: Math.random() * W - 0.5, y: -1 - Math.random() * 4, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3,
      vida: 3 + Math.random(), color: cols[k % cols.length], t: 0.18 + Math.random() * 0.12, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, g: 0.6 });
  }
}

// ---------- Bucle ----------
let ultimo = performance.now();
function bucle(ahora) {
  const dt = Math.min((ahora - ultimo) / 1000, 0.05); ultimo = ahora;
  actualizar(dt); dibujar();
  requestAnimationFrame(bucle);
}

function actualizar(dt) {
  tiempo += dt;
  if (congelado > 0 && estado === "jugando" && (congelado -= dt) <= 0) { congelado = 0; Sonido.descongelar(); texto(jugador.x, jugador.y - 0.6, "¡SE ACABÓ!", C.hieloClaro); }
  sacudida = Math.max(0, sacudida - dt); destello = Math.max(0, destello - dt * 1.4); destelloMorado = Math.max(0, destelloMorado - dt * 0.9);
  for (const o of ondas) { if (o.retraso > 0) o.retraso -= dt; else o.r += dt * 9; }
  ondas = ondas.filter((o) => o.r < 9);
  anillos = anillos.filter((o) => (o.vida -= dt) > 0);
  particulas = particulas.filter((p) => (p.vida -= dt) > 0);
  particulas.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * (p.g ?? 1) * dt; if (p.vr) p.rot += p.vr * dt; });
  voladores = voladores.filter((v) => {
    v.t += dt / 0.75;
    if (v.t >= 1) { v.chip.classList.remove("llega"); void v.chip.offsetWidth; v.chip.classList.add("llega"); Sonido.ting(); return false; }
    return true;
  });
  textos = textos.filter((t) => (t.vida -= dt) > 0);
  textos.forEach((t) => (t.y -= dt * 0.9));
  if (bloques) bloques.forEach((b) => {
    if (!b.abierto) return;
    if (b.rompe > 0) b.rompe = Math.max(0, b.rompe - dt); else b.anim = Math.min(1, b.anim + dt * 3);
  });
  if (estado === "nivelOK" && !enBonus) $("#banner-s").textContent = `+${Math.round(bonusNivel * Math.min(1, (3.2 - temporizador) / 1.2)).toLocaleString("es-ES")} puntos` + (vidaGanada ? " · +1 ❤️ vida extra" : "");
  if (aviso > 0 && estado === "jugando") { aviso -= dt; if (aviso <= 0) $("#banner").hidden = true; }

  if (estado === "intro") {
    temporizador -= dt;
    if (cuentaAtras) $("#banner-s").textContent = temporizador > 0.2 ? `¡Prepárate! ${Math.ceil(temporizador)}` : "¡YA!";
    if (temporizador <= 0) { cuentaAtras = false; cambiarEstado("jugando"); }
    return;
  }
  if (estado === "muerto" || estado === "nivelOK") {
    temporizador -= dt;
    if (temporizador <= 0) {
      if (estado === "muerto") { colocarPersonajes(false); cambiarEstado("jugando"); }
      else if (!enBonus && nivel % A.bonusCada === 0) empezarBonus();
      else { enBonus = false; nivel++; empezarNivel(); }
    }
    return;
  }
  if (estado !== "jugando") return;

  invulnerable = Math.max(0, invulnerable - dt);
  if (enBonus && ((tiempoBonus -= dt) <= 0 || bonusCompleto())) { acabarBonus(); return; }
  if (enBonus) actualizarMonedas(dt);
  // Jugador: si sueltas, se para al llegar al centro de la casilla
  if (teclas.length || jugador.prog > 0) {
    if (jugador.prog > 0 && jugador.dir && teclas.length && teclas[teclas.length - 1] === OPUESTA[jugador.dir]) {
      const [dx, dy] = DIRS[jugador.dir]; jugador.x += dx; jugador.y += dy;
      jugador.prog = 1 - jugador.prog; jugador.dir = OPUESTA[jugador.dir]; jugador.mira = jugador.dir;
    }
    const antes = jugador.x * 100 + jugador.y + jugador.prog;
    mover(jugador, jugador.vel * (enBonus ? A.velocidadBonus : congelado > 0 ? A.velocidadCongelado : 1) * dt, (e) => teclas.length ? decidirJugador(e) : null, alEntrarJugador);
    if (jugador.x * 100 + jugador.y + jugador.prog !== antes) {
      jugador.paso += dt * 10;
      if (enBonus || congelado > 0) { // estela de nieve a toda velocidad
        const [x, y] = posicion(jugador);
        particulas.push({ x: x + (Math.random() - 0.5) * 0.4, y: y + 0.25 + (Math.random() - 0.5) * 0.3, vx: 0, vy: -0.3, g: 0, vida: 0.35, color: Math.random() < 0.5 ? "#FFFFFF" : C.hieloClaro, t: 0.1 + Math.random() * 0.12 });
      }
    }
  }
  if (estado !== "jugando") return;

  const v = velEnemigo();
  for (const e of enemigos) {
    if (e.espera > 0) { e.espera -= dt; e.aparece = 1 - Math.max(0, e.espera); continue; }
    e.aparece = 1;
    if (congelado > 0) continue; // tiempo congelado: no se mueven
    const cfg = A.enemigos[e.tipo];
    let vel = v * cfg.velocidad;
    if (cfg.turbo && e.dir && e.prog > 0) vel *= (e.recto ? cfg.turbo : 1);
    const dirAntes = e.dir;
    mover(e, vel * dt, (en) => { const d = decidirEnemigo(en); en.recto = d === dirAntes; return d; });
    e.paso += dt * 8;
  }
  choques();
}

// ---------- Dibujo ----------
const lienzo = document.getElementById("lienzo"), ctx = lienzo.getContext("2d");
let T = 24, OX = 0, OY = 0, DPR = 1;
function ajustarTamano() {
  const caja = lienzo.parentElement.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  T = Math.max(12, Math.floor(Math.min(caja.width / W, caja.height / (H + 0.6))));
  const ancho = T * W, alto = Math.round(T * (H + 0.6));
  lienzo.style.width = ancho + "px"; lienzo.style.height = alto + "px";
  lienzo.width = ancho * DPR; lienzo.height = alto * DPR;
  OX = 0; OY = Math.round(T * 0.6);
}
const px = (x) => OX + x * T + T / 2, py = (y) => OY + y * T + T / 2;

function dibujar() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = C.fondo; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  if (!bloques) return;
  ctx.save();
  if (sacudida > 0) ctx.translate((Math.random() - 0.5) * 8 * sacudida, (Math.random() - 0.5) * 8 * sacudida);
  dibujarMuro();
  dibujarSuelo();
  dibujarAlfombra();
  bloques.forEach(dibujarBloque);
  if (enBonus) {
    monedas.forEach(dibujarMoneda);
    for (const o of anillos) { // destello dorado al coger una moneda
      const k = 1 - o.vida / 0.4;
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = C.amarillo; ctx.lineWidth = T * 0.12 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(px(o.x), py(o.y), T * (0.3 + k * 0.9), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (imanT > 0) { // aura del imán alrededor del pingüino
      const [jx, jy] = posicion(jugador);
      ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(tiempo * 20); ctx.strokeStyle = C.rosa; ctx.lineWidth = T * 0.08;
      ctx.beginPath(); ctx.arc(px(jx), py(jy), T * (0.7 + 0.15 * Math.sin(tiempo * 12)), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  Gifs.colocar();
  if (puertaAbierta && estado === "jugando") dibujarIndicadorPuerta();
  enemigos.forEach(dibujarEnemigo);
  if (estado !== "fin") dibujarJugador();
  particulas.forEach((p) => {
    ctx.globalAlpha = Math.min(1, p.vida * 2); ctx.fillStyle = p.color; const s = p.t * T;
    if (p.forma) {
      ctx.save(); ctx.translate(px(p.x), py(p.y)); ctx.rotate(p.rot);
      if (p.forma === "esquirla") { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.6); ctx.lineTo(-s * 0.6, s * 0.4); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = C.tinta; ctx.stroke(); }
      else ctx.fillRect(-s / 2, -s / 4, s, s / 2);
      ctx.restore();
    } else ctx.fillRect(px(p.x) - s / 2, py(p.y) - s / 2, s, s);
  });
  ctx.globalAlpha = 1;
  voladores.forEach((v) => {
    const t = Math.max(0, v.t), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const x = v.x0 + (v.tx - v.x0) * e, y = v.y0 + (v.ty - v.y0) * e - Math.sin(t * Math.PI) * 2.2;
    ctx.save(); ctx.translate(px(x), py(y)); const esc = 1.5 - t * 0.6; ctx.scale(esc, esc);
    Iconos[v.tipo](ctx, T * 1.15, tiempo); ctx.restore();
  });
  ctx.globalAlpha = 1;
  textos.forEach((t) => {
    ctx.globalAlpha = Math.min(1, t.vida * 1.5);
    ctx.font = `${Math.round(T * 0.62)}px "Lilita One", sans-serif`; ctx.textAlign = "center";
    ctx.lineWidth = Math.max(3, T * 0.18); ctx.strokeStyle = C.tinta; ctx.strokeText(t.t, px(t.x), py(t.y));
    ctx.fillStyle = t.color; ctx.fillText(t.t, px(t.x), py(t.y));
  });
  ctx.globalAlpha = 1;
  ctx.restore();
  if (C.navidad) dibujarNevada();
  if (destello > 0) { ctx.fillStyle = `rgba(255,236,160,${destello})`; ctx.fillRect(0, 0, lienzo.width, lienzo.height); }
  if (enBonus && (estado === "jugando" || estado === "intro")) {
    ctx.save(); const fs = Math.round(T * 0.7); ctx.font = `${fs}px "Lilita One", sans-serif`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const txt = `BONUS ${Math.ceil(Math.max(0, tiempoBonus))}`, xx = OX + W * T - T * 0.3, yy = OY + T * 0.45;
    ctx.lineWidth = fs * 0.2; ctx.strokeStyle = C.tinta; ctx.strokeText(txt, xx, yy); ctx.fillStyle = tiempoBonus < 5 ? C.rosa : C.amarillo; ctx.fillText(txt, xx, yy); ctx.restore();
  }
  if (congelado > 0) {
    ctx.fillStyle = "rgba(143,230,255,.12)"; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    // cuenta atrás en la franja de arriba
    ctx.save(); const fs = Math.round(T * 0.7); ctx.font = `${fs}px "Lilita One", sans-serif`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const txt = `⏱ ${Math.ceil(congelado)}`, xx = OX + W * T - T * 0.3, yy = OY + T * 0.45;
    ctx.lineWidth = fs * 0.2; ctx.strokeStyle = C.tinta; ctx.strokeText(txt, xx, yy); ctx.fillStyle = "#BFF3FF"; ctx.fillText(txt, xx, yy); ctx.restore();
  }
  if (destelloMorado > 0) { ctx.fillStyle = `rgba(177,92,255,${destelloMorado})`; ctx.fillRect(0, 0, lienzo.width, lienzo.height); }
  for (const o of ondas) {
    if (o.retraso > 0) continue;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - o.r / 9); ctx.strokeStyle = o.color || "#D29BFF"; ctx.lineWidth = T * 0.25;
    ctx.shadowColor = o.sombra || "#B15CFF"; ctx.shadowBlur = T * 0.6;
    ctx.beginPath(); ctx.arc(px(o.x), py(o.y), o.r * T, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

function dibujarMuro() {
  // Acantilado de hielo superior
  const y0 = 0, alto = OY + T;
  const g = ctx.createLinearGradient(0, y0, 0, alto);
  g.addColorStop(0, C.muro[0]); g.addColorStop(1, C.muro[1]);
  ctx.fillStyle = g; ctx.fillRect(0, y0, T * W, alto);
  dibujarCielo(alto);
  ctx.fillStyle = "rgba(255,255,255,.18)";
  for (let x = 0; x < W; x += 2) ctx.fillRect(OX + x * T + T * 0.2, OY + T * 0.15, T * 0.9, T * 0.12);
  // Puerta (iglú)
  const cx = px(PUERTA_X), base = OY + T, r = T * 0.95;
  ctx.fillStyle = C.nieve; ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(2, T * 0.1);
  ctx.beginPath(); ctx.arc(cx, base, r * 1.35, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (C.navidad) { // guirnalda de luces en el iglú
    for (let k = 0; k < 9; k++) {
      const an = Math.PI + (k + 0.5) * (Math.PI / 9), x = cx + Math.cos(an) * r * 1.2, y = base + Math.sin(an) * r * 1.2;
      const col = COLORES_LUCES[k % COLORES_LUCES.length], on = Math.sin(tiempo * 5 + k * 1.3) > -0.2;
      ctx.save(); ctx.globalAlpha = on ? 1 : 0.4; if (on) { ctx.shadowColor = col; ctx.shadowBlur = T * 0.4; }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, T * 0.09, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(2, T * 0.1);
  }
  ctx.fillStyle = puertaAbierta ? C.amarillo : "#2A4D6E";
  if (puertaAbierta) { ctx.shadowColor = C.amarillo; ctx.shadowBlur = T * (0.6 + Math.sin(tiempo * 6) * 0.3); }
  ctx.beginPath(); ctx.arc(cx, base, r * 0.7, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  if (!puertaAbierta) {
    ctx.strokeStyle = C.hieloClaro; ctx.lineWidth = Math.max(2, T * 0.09);
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + k * r * 0.3, base); ctx.lineTo(cx + k * r * 0.3, base - r * 0.6 * Math.cos(k * 0.5)); ctx.stroke(); }
  }
  // Cartel de SALIDA
  const fs = Math.max(11, Math.round(T * 0.52));
  ctx.font = `${fs}px "Lilita One", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const tw = ctx.measureText("SALIDA").width + T * 0.4, sx = cx + r * 1.35 + T * 0.25 + tw / 2, sy = OY + T * 0.35;
  ctx.fillStyle = puertaAbierta ? C.amarillo : "#E2F7FF"; ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(1.5, T * 0.07);
  ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - fs * 0.7, tw, fs * 1.4, T * 0.15); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.tinta; ctx.fillText("SALIDA", sx, sy + 1);
  ctx.beginPath(); ctx.moveTo(sx - tw / 2 - T * 0.05, sy); ctx.lineTo(sx - tw / 2 - T * 0.3, sy - fs * 0.35); ctx.lineTo(sx - tw / 2 - T * 0.3, sy + fs * 0.35); ctx.closePath();
  ctx.fillStyle = puertaAbierta ? C.amarillo : "#E2F7FF"; ctx.fill(); ctx.stroke();
  ctx.textBaseline = "alphabetic";
}

function dibujarCielo(alto) {
  // Decoración del cielo según el mundo
  const ancho = T * W;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ancho, alto); ctx.clip();
  if (C.cielo === "aurora") {
    for (const [col, fase, alt] of [["rgba(90,255,180,.35)", 0, 0.35], ["rgba(190,110,255,.3)", 2, 0.6]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, alto);
      for (let x = 0; x <= ancho; x += T / 2) ctx.lineTo(x, alto * alt + Math.sin(x / (T * 1.7) + tiempo * 0.8 + fase) * alto * 0.2);
      ctx.lineTo(ancho, alto); ctx.closePath(); ctx.fill();
    }
  } else if (C.cielo === "sol") {
    const sx = ancho * 0.12, sy = alto * 1.05, r = alto * 0.75;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.8);
    g.addColorStop(0, "rgba(255,214,120,.9)"); g.addColorStop(0.45, "rgba(255,150,90,.5)"); g.addColorStop(1, "rgba(255,120,90,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, ancho, alto);
    ctx.fillStyle = "#FFD98A"; ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, Math.PI, 0); ctx.fill();
  } else if (C.cielo === "estrellas") {
    for (let k = 0; k < 26; k++) {
      const x = ((k * 97.3) % 100) / 100 * ancho, y = ((k * 53.7) % 100) / 100 * alto * 0.85;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(tiempo * 1.5 + k)); ctx.fillStyle = "#FFFFFF";
      const s = T * (k % 3 === 0 ? 0.09 : 0.05); ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  } else if (C.cielo === "guirnalda") {
    // Polo Norte: dos guirnaldas de luces cruzando el cielo
    dibujarLuces(0, alto * 0.12, ancho, alto * 0.2, 9, 0, alto * 0.35);
    dibujarLuces(0, alto * 0.45, ancho, alto * 0.38, 7, 2, alto * 0.25);
  } else if (C.cielo === "estrella") {
    // Noche de Navidad: estrellitas y una gran estrella dorada que brilla
    for (let k = 0; k < 22; k++) {
      const x = ((k * 97.3) % 100) / 100 * ancho, y = ((k * 53.7) % 100) / 100 * alto * 0.85;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(tiempo * 1.5 + k)); ctx.fillStyle = "#FFF4D6";
      const s = T * (k % 3 === 0 ? 0.09 : 0.05); ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    const ex = ancho * 0.85, ey = alto * 0.4, er = alto * (0.28 + 0.03 * Math.sin(tiempo * 3));
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.sin(tiempo) * 0.08); ctx.shadowColor = "#FFD23F"; ctx.shadowBlur = T * 0.8;
    ctx.fillStyle = "#FFD23F"; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const rr = k % 2 ? er * 0.42 : er, an = -Math.PI / 2 + (k * Math.PI) / 5; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  } else if (C.cielo === "cristales") {
    for (let k = 0; k < 9; k++) {
      const x = (k + 0.5) / 9 * ancho, h = alto * (0.35 + ((k * 37) % 5) / 10);
      ctx.fillStyle = k % 2 ? "rgba(130,240,235,.45)" : "rgba(210,255,252,.35)";
      ctx.beginPath(); ctx.moveTo(x - T * 0.35, 0); ctx.lineTo(x + T * 0.35, 0); ctx.lineTo(x, h); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function dibujarIndicadorPuerta() {
  // Flecha que bota y anillo en la casilla de entrada al iglú
  {
    const bote = Math.abs(Math.sin(tiempo * 5)) * T * 0.35, ax = px(PUERTA_X), ay = py(2) + bote;
    ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(tiempo * 8);
    ctx.strokeStyle = C.amarillo; ctx.lineWidth = T * 0.12; ctx.beginPath(); ctx.arc(px(PUERTA_X), py(1), T * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = C.amarillo; ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(2, T * 0.08);
    ctx.beginPath(); ctx.moveTo(ax, ay - T * 0.45); ctx.lineTo(ax + T * 0.35, ay); ctx.lineTo(ax + T * 0.13, ay); ctx.lineTo(ax + T * 0.13, ay + T * 0.4);
    ctx.lineTo(ax - T * 0.13, ay + T * 0.4); ctx.lineTo(ax - T * 0.13, ay); ctx.lineTo(ax - T * 0.35, ay); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function dibujarCamino() {
  // Puntos brillantes que marcan el camino de vuelta al iglú
  caminoPuerta.forEach(([x, y], k) => {
    if (k === 0) return;
    const a = 0.35 + 0.35 * Math.sin(tiempo * 8 - k * 0.5);
    ctx.globalAlpha = 0.45 + a * 0.6; ctx.fillStyle = C.amarillo; ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(1, T * 0.05);
    ctx.beginPath(); ctx.arc(px(x), py(y), T * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function dibujarAlfombra() {
  // Alfombra de SALIDA bajo el iglú: con candado mientras está cerrada, dorada y brillante al abrirse
  const X = OX + PUERTA_X * T, Y = OY + T, m = T * 0.06;
  ctx.save();
  if (puertaAbierta) { ctx.shadowColor = C.amarillo; ctx.shadowBlur = T * (0.6 + 0.4 * Math.sin(tiempo * 8)); }
  ctx.fillStyle = puertaAbierta ? C.amarillo : "#8FB3CC"; ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(1.5, T * 0.07);
  ctx.beginPath(); ctx.roundRect(X + m, Y + m, T - m * 2, T - m * 2, T * 0.18); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  const cx = X + T / 2, cy = Y + T / 2;
  if (!puertaAbierta) {
    ctx.fillStyle = C.tinta; ctx.fillRect(cx - T * 0.17, cy - T * 0.02, T * 0.34, T * 0.26);
    ctx.beginPath(); ctx.arc(cx, cy - T * 0.02, T * 0.12, Math.PI, 0); ctx.lineWidth = Math.max(1.5, T * 0.07); ctx.stroke();
  } else {
    ctx.fillStyle = C.tinta; ctx.beginPath(); ctx.moveTo(cx, cy - T * 0.26); ctx.lineTo(cx + T * 0.22, cy + T * 0.04); ctx.lineTo(cx - T * 0.22, cy + T * 0.04); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - T * 0.08, cy + T * 0.02, T * 0.16, T * 0.2);
  }
  ctx.restore();
}

function dibujarSuelo() {
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (!esPasillo(x, y)) continue;
    const X = OX + x * T, Y = OY + y * T;
    ctx.fillStyle = (x + y) % 2 ? C.nieve : C.nieveSombra; ctx.fillRect(X, Y, T + 0.5, T + 0.5);
    if (huellas[y][x]) {
      ctx.fillStyle = C.huella;
      const s = T * 0.13;
      ctx.beginPath(); ctx.ellipse(X + T * 0.36, Y + T * 0.38, s, s * 1.4, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(X + T * 0.64, Y + T * 0.64, s, s * 1.4, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

const EMOJI_CAJA = { pinata: "🪅", iman: "🧲", x2: "⭐" };
function dibujarMoneda(m) {
  let x = m.x, y = m.y, r = T * 0.3, giro = Math.max(0.15, Math.abs(Math.cos(tiempo * 3 + m.fase)));
  if (m.vuelo !== undefined && m.vuelo < 1) { // vuela en arco desde la piñata
    if (m.vuelo < 0) return;
    const t = m.vuelo; x = m.fx + (m.x - m.fx) * t; y = m.fy + (m.y - m.fy) * t - Math.sin(t * Math.PI) * 1.6; giro = Math.abs(Math.cos(t * 12));
  }
  if (monedaX2) r *= 1.12;
  ctx.save(); ctx.translate(px(x), py(y) + Math.sin(tiempo * 4 + m.fase) * T * 0.06); ctx.scale(giro, 1);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = "#FFC21A"; ctx.fill();
  ctx.lineWidth = Math.max(1.5, T * 0.07); ctx.strokeStyle = C.tinta; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.lineWidth = Math.max(1, T * 0.05); ctx.strokeStyle = "#E08A00"; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(-r * 0.45, -r * 0.5, r * 0.22, r * 0.6);
  ctx.restore();
}

function dibujarTunel(b) {
  // Bloque de esquina roto: queda un marco de hielo agrietado y se puede pasar por dentro
  const X = OX + b.x0 * T, Y = OY + b.y0 * T, Wb = BW * T, Hb = BH * T, m = T * 0.08, g = T * 0.3, r = T * 0.22;
  ctx.save();
  redondo(X + m + g / 2, Y + m + g / 2, Wb - m * 2 - g, Hb - m * 2 - g, r * 0.6);
  ctx.fillStyle = "rgba(191,243,255,.16)"; ctx.fill();
  ctx.lineWidth = g; ctx.strokeStyle = C.hielo; ctx.stroke();
  ctx.lineWidth = g * 0.35; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.stroke();
  ctx.lineWidth = Math.max(2, T * 0.1); ctx.strokeStyle = C.tinta;
  redondo(X + m, Y + m, Wb - m * 2, Hb - m * 2, r); ctx.stroke();
  redondo(X + m + g, Y + m + g, Wb - m * 2 - g * 2, Hb - m * 2 - g * 2, r * 0.4); ctx.stroke();
  // grietas que salen del marco hacia dentro
  ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = Math.max(1, T * 0.05); ctx.beginPath();
  const sem = b.i * 7 + b.j * 13;
  for (const [fx, fy, dx, dy] of [[0.2, 0, 0.12, 0.35], [0.75, 0, -0.1, 0.3], [1, 0.6, -0.3, 0.1], [0, 0.4, 0.28, -0.05], [0.5, 1, 0.08, -0.3]]) {
    const x0 = X + m + g + (Wb - m * 2 - g * 2) * fx, y0 = Y + m + g + (Hb - m * 2 - g * 2) * fy, k = 1 + (sem % 3) * 0.15;
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx * T * k, y0 + dy * T * k); ctx.lineTo(x0 + dx * T * k * 1.6, y0 + dy * T * k * 1.4 + T * 0.1);
  }
  ctx.stroke();
  // trocitos de hielo sueltos en el suelo
  ctx.fillStyle = C.hieloClaro; ctx.strokeStyle = C.tinta; ctx.lineWidth = 1;
  for (const [fx, fy] of [[0.3, 0.65], [0.62, 0.38], [0.7, 0.72]]) {
    const x0 = X + Wb * fx, y0 = Y + Hb * fy, s = T * 0.09;
    ctx.beginPath(); ctx.moveTo(x0, y0 - s); ctx.lineTo(x0 + s, y0 + s * 0.6); ctx.lineTo(x0 - s, y0 + s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

const COLORES_LUCES = ["#FF3B4E", "#FFD23F", "#3DDC84", "#4FC3FF", "#FF8AD8"];
function dibujarLuces(x0, y0, x1, y1, n, sem, caida) {
  // Guirnalda de bombillas de colores que parpadean (mundos de Navidad)
  ctx.save(); ctx.strokeStyle = "#1E3B1E"; ctx.lineWidth = Math.max(1, T * 0.05);
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let k = 1; k <= n; k++) { const xa = x0 + ((x1 - x0) * (k - 0.5)) / n, xb = x0 + ((x1 - x0) * k) / n; ctx.quadraticCurveTo(xa, y0 + caida, xb, y0 + ((y1 - y0) * k) / n); }
  ctx.stroke();
  for (let k = 0; k < n; k++) {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / n, y = y0 + ((y1 - y0) * (k + 0.5)) / n + caida * 0.5;
    const col = COLORES_LUCES[(k + sem) % COLORES_LUCES.length], on = Math.sin(tiempo * 4 + k * 1.7 + sem) > -0.3;
    ctx.globalAlpha = on ? 1 : 0.35;
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = T * 0.35; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + T * 0.06, T * 0.07, T * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#3A3A3A"; ctx.fillRect(x - T * 0.04, y - T * 0.04, T * 0.08, T * 0.06);
  }
  ctx.restore();
}
function dibujarNevada() {
  // Copos de nieve cayendo por toda la pantalla (mundos de Navidad)
  const ancho = lienzo.width / DPR, alto = lienzo.height / DPR;
  ctx.save(); ctx.fillStyle = "#FFFFFF";
  for (let k = 0; k < 45; k++) {
    const vel = 18 + (k % 5) * 9, s = 1.2 + (k % 4) * 0.8;
    const x = ((k * 73.13) % 100) / 100 * ancho + Math.sin(tiempo * 0.8 + k) * 12, y = ((tiempo * vel + k * 61.7) % (alto + 20)) - 10;
    ctx.globalAlpha = 0.5 + (k % 3) * 0.2; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function dibujarBloque(b) {
  if (b.roto) { dibujarTunel(b); return; }
  const X = OX + b.x0 * T, Y = OY + b.y0 * T, Wb = BW * T, Hb = BH * T, r = T * 0.22, m = T * 0.08;
  ctx.lineWidth = Math.max(2, T * 0.11); ctx.strokeStyle = C.tinta; ctx.lineJoin = "round";
  if (!b.abierto || b.rompe > 0) {
    const L = X + m, Tp = Y + m, Ab = Wb - m * 2, Al = Hb - m * 2, grosor = T * 0.24;
    // Base (el canto del bloque, más oscuro)
    redondo(L, Tp, Ab, Al, r); ctx.fillStyle = C.hieloOscuro; ctx.fill();
    // Cara de arriba con degradado
    const g = ctx.createLinearGradient(L, Tp, L + Ab * 0.6, Tp + Al);
    g.addColorStop(0, C.hieloClaro); g.addColorStop(0.55, C.hielo); g.addColorStop(1, C.hieloOscuro);
    redondo(L, Tp, Ab, Al - grosor, r); ctx.fillStyle = g; ctx.fill();
    ctx.save(); redondo(L, Tp, Ab, Al - grosor, r); ctx.clip();
    // Bisel: luz arriba e izquierda
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = T * 0.08;
    ctx.beginPath(); ctx.moveTo(L + T * 0.12, Tp + Al - grosor - T * 0.2); ctx.lineTo(L + T * 0.12, Tp + T * 0.12); ctx.lineTo(L + Ab - T * 0.2, Tp + T * 0.12); ctx.stroke();
    // Grietas suaves (siempre las mismas para cada bloque)
    const sem = b.i * 7 + b.j * 13;
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = Math.max(1, T * 0.04);
    const gx = L + Ab * (0.55 + (sem % 4) * 0.08), gy = Tp + Al * 0.15;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - T * 0.2, gy + T * 0.3); ctx.lineTo(gx - T * 0.05, gy + T * 0.55); ctx.moveTo(gx - T * 0.2, gy + T * 0.3); ctx.lineTo(gx - T * 0.45, gy + T * 0.38); ctx.stroke();
    // Destello diagonal que cruza el bloque de vez en cuando
    const fase = ((tiempo * 0.3 + sem * 0.137) % 2.2) - 0.3;
    if (fase > -0.2 && fase < 1.2) {
      const sx = L + fase * (Ab + Al);
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath();
      ctx.moveTo(sx, Tp); ctx.lineTo(sx + T * 0.35, Tp); ctx.lineTo(sx + T * 0.35 - Al, Tp + Al); ctx.lineTo(sx - Al, Tp + Al); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Brillito que parpadea
    const tw = Math.max(0, Math.sin(tiempo * 2.2 + sem));
    if (tw > 0.6) {
      const bx = L + Ab * (0.2 + (sem % 5) * 0.12), by = Tp + (Al - grosor) * 0.55, s = T * 0.16 * (tw - 0.6) * 2.5;
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.moveTo(bx, by - s); ctx.lineTo(bx + s * 0.25, by - s * 0.25); ctx.lineTo(bx + s, by);
      ctx.lineTo(bx + s * 0.25, by + s * 0.25); ctx.lineTo(bx, by + s); ctx.lineTo(bx - s * 0.25, by + s * 0.25); ctx.lineTo(bx - s, by); ctx.lineTo(bx - s * 0.25, by - s * 0.25); ctx.closePath(); ctx.fill();
    }
    // Línea que separa la cara del canto
    ctx.strokeStyle = "rgba(27,16,56,.35)"; ctx.lineWidth = Math.max(1, T * 0.05);
    ctx.beginPath(); ctx.moveTo(L + r * 0.6, Tp + Al - grosor); ctx.lineTo(L + Ab - r * 0.6, Tp + Al - grosor); ctx.stroke();
    // Marco
    ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(2, T * 0.11);
    redondo(L, Tp, Ab, Al, r); ctx.stroke();
    if (C.navidad && !b.abierto) dibujarLuces(L + r * 0.5, Tp + T * 0.02, L + Ab - r * 0.5, Tp + T * 0.02, 5, sem, T * 0.18);
    if (!b.abierto) dibujarMecha(b, L, Tp, Ab, Al);
    if (b.abierto) {
      // Grieta y destello mientras se rompe
      const k = 1 - b.rompe / 0.22;
      ctx.save(); ctx.strokeStyle = C.tinta; ctx.lineWidth = Math.max(1.5, T * 0.07); ctx.beginPath();
      const cx0 = X + Wb / 2, cy0 = Y + Hb / 2;
      for (const [dx, dy] of [[-0.45, -0.4], [0.4, -0.35], [0.45, 0.4], [-0.4, 0.42], [0.05, -0.5]]) {
        ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + dx * Wb * k * 0.6 + (dy * T * 0.3), cy0 + dy * Hb * k);
      }
      ctx.stroke();
      ctx.globalAlpha = k * 0.85; ctx.fillStyle = "#FFFFFF"; redondo(X + m, Y + m, Wb - m * 2, Hb - m * 2, r); ctx.fill();
      ctx.restore();
    }
    return;
  }
  // Bloque abierto
  redondo(X + m, Y + m, Wb - m * 2, Hb - m * 2, r); ctx.fillStyle = C.abierto; ctx.fill(); ctx.stroke();
  const esc = 0.5 + 0.5 * easeOutBack(b.anim);
  const cx = X + Wb / 2, cy = Y + Hb / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(esc, esc);
  if (Iconos[b.dentro]) Iconos[b.dentro](ctx, T * 2.1, tiempo, b);
  else if (EMOJI_CAJA[b.dentro]) { // cajas del bonus
    ctx.rotate(Math.sin(tiempo * 6 + b.i) * 0.15); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `${Math.round(T * 1.1)}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.fillText(EMOJI_CAJA[b.dentro], 0, 0);
  }
  ctx.restore();
}
function dibujarMecha(b, L, Tp, Ab, Al) {
  // El marco se va encendiendo por los lados que ya has rodeado, como una mecha
  const tx = Ab / BW, ty = Al / BH, c = T * 0.32, segs = [];
  for (const [x, y] of b.borde) {
    if (!huellas[y][x]) continue;
    const dx = x - b.x0, dy = y - b.y0, R = L + Ab, B = Tp + Al;
    const izq = dx < 0, der = dx >= BW, arr = dy < 0, aba = dy >= BH;
    if (arr && !izq && !der) segs.push([L + dx * tx, Tp, L + (dx + 1) * tx, Tp]);
    else if (aba && !izq && !der) segs.push([L + dx * tx, B, L + (dx + 1) * tx, B]);
    else if (izq && !arr && !aba) segs.push([L, Tp + dy * ty, L, Tp + (dy + 1) * ty]);
    else if (der && !arr && !aba) segs.push([R, Tp + dy * ty, R, Tp + (dy + 1) * ty]);
    else { // esquina
      const ex = izq ? L : R, ey = arr ? Tp : B;
      segs.push([ex, ey, ex + (izq ? c : -c), ey], [ex, ey, ex, ey + (arr ? c : -c)]);
    }
  }
  if (!segs.length) return;
  const hechas = b.borde.filter(([x, y]) => huellas[y][x]).length / b.borde.length;
  ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = C.amarillo;
  ctx.lineWidth = Math.max(2.5, T * 0.13); ctx.shadowColor = C.amarillo; ctx.shadowBlur = T * (0.3 + hechas * 0.6) * (0.8 + 0.2 * Math.sin(tiempo * 10));
  ctx.beginPath(); for (const [a, b2, c2, d] of segs) { ctx.moveTo(a, b2); ctx.lineTo(c2, d); } ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = Math.max(1, T * 0.04);
  ctx.beginPath(); for (const [a, b2, c2, d] of segs) { ctx.moveTo(a, b2); ctx.lineTo(c2, d); } ctx.stroke();
  ctx.restore();
}
const easeOutBack = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function redondo(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function dibujarJugador() {
  const [x, y] = posicion(jugador);
  const parpadeo = invulnerable > 0 && estado === "jugando" && Math.floor(tiempo * 12) % 2;
  if (parpadeo) return;
  ctx.save(); ctx.translate(px(x), py(y) - T * 0.08);
  Personajes.pinguino(ctx, T * 1.25, jugador.mira, jugador.paso, estado === "muerto", C.navidad);
  if (tieneBola && estado !== "muerto") dibujarEscudo();
  ctx.restore();
}
function dibujarEscudo() {
  // Burbuja de hielo alrededor del pingüino mientras tiene la bola de nieve
  const r = T * (0.92 + 0.05 * Math.sin(tiempo * 5));
  ctx.save();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, "rgba(255,255,255,.45)"); g.addColorStop(0.65, "rgba(150,225,255,.28)"); g.addColorStop(1, "rgba(90,190,255,.65)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = "#8FE6FF"; ctx.shadowBlur = T * (0.5 + 0.25 * Math.sin(tiempo * 8));
  ctx.lineWidth = Math.max(2.5, T * 0.13); ctx.strokeStyle = "#BFF3FF"; ctx.stroke();
  ctx.lineWidth = Math.max(1, T * 0.04); ctx.strokeStyle = "#1B1038"; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(0, 0, r + T * 0.07, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = Math.max(1.5, T * 0.06); ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  // copos que giran
  for (let k = 0; k < 3; k++) {
    const a = tiempo * 2.2 + k * (Math.PI * 2 / 3), cx = Math.cos(a) * r, cy = Math.sin(a) * r, s = T * 0.13;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-a * 2); ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = Math.max(1.2, T * 0.045);
    ctx.beginPath(); for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; ctx.moveTo(-Math.cos(b) * s, -Math.sin(b) * s); ctx.lineTo(Math.cos(b) * s, Math.sin(b) * s); } ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function dibujarEnemigo(e) {
  const [x, y] = posicion(e);
  ctx.save(); ctx.translate(px(x), py(y) - T * 0.08);
  if (e.espera > 0) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(tiempo * 14); ctx.scale(e.aparece, e.aparece); }
  if (congelado > 0) ctx.globalAlpha = congelado < 1.5 && Math.floor(tiempo * 8) % 2 ? 0.75 : 0.35; // transparentes; parpadean al final
  Personajes[e.tipo](ctx, T * 1.3, e.mira, 0);
  if (congelado > 0) { // escarcha encima
    ctx.globalAlpha = 0.9; ctx.strokeStyle = "#BFF3FF"; ctx.lineWidth = Math.max(1.5, T * 0.06); ctx.lineCap = "round";
    const s = T * 0.18; ctx.translate(0, -T * 0.62); ctx.rotate(tiempo);
    ctx.beginPath(); for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; ctx.moveTo(-Math.cos(b) * s, -Math.sin(b) * s); ctx.lineTo(Math.cos(b) * s, Math.sin(b) * s); } ctx.stroke();
  }
  ctx.restore();
}

// ---------- Interfaz ----------
const $ = (s) => document.querySelector(s);
function actualizarHUD() {
  $("#hud-puntos").textContent = puntos.toLocaleString("es-ES");
  $("#hud-record").textContent = record.toLocaleString("es-ES");
  $("#hud-nivel").textContent = `Nivel ${nivel}`;
  $("#hud-vidas").innerHTML = Array.from({ length: Math.max(vidas, 0) }, () => '<i class="vida"></i>').join("");
}
function actualizarObjetos() {
  $("#obj-llave").classList.toggle("on", !!tieneLlave);
  $("#obj-huevo").classList.toggle("on", !!tieneHuevo);
  $("#obj-bola").classList.toggle("on", !!tieneBola);
}
setInterval(() => estado === "jugando" && actualizarObjetos(), 120);

function cambiarEstado(n) {
  estado = n;
  $("#pantalla-titulo").hidden = n !== "titulo";
  $("#pantalla-pausa").hidden = n !== "pausa";
  $("#pantalla-fin").hidden = n !== "fin";
  if (n !== "nivelOK" && n !== "intro") $("#banner").hidden = true;
  if (n === "fin") {
    $("#fin-puntos").textContent = puntos.toLocaleString("es-ES");
    $("#fin-nivel").textContent = `Llegaste al nivel ${nivel} (${mundo().nombre})`;
    $("#fin-record").hidden = !(puntos > 0 && puntos >= record);
    prepararRanking();
    Musica.parar(); Sonido.finPartida();
  }
  if (n === "jugando" || n === "intro") Musica.sonar();
  if (n === "pausa") Musica.parar();
  if (n === "titulo") { if (Sonido.ctx) Musica.sonar("menu"); else Musica.parar(); }
  if (n !== "jugando" && n !== "intro") teclas.length = 0;
}
function mostrarBanner(t, s) { $("#banner-t").textContent = t; $("#banner-s").textContent = s; $("#banner").hidden = false; }

function empezarNivel() {
  aplicarMundo(); prepararNivel(); actualizarHUD(); actualizarObjetos();
  const nuevo = nivel > 1 ? Object.values(A.enemigos).find((en) => en.desdeNivel === nivel && !en.soloCaja) : null;
  cambiarEstado("intro"); temporizador = 1.8;
  const sub = nuevo ? `¡Nuevo enemigo: ${nuevo.nombre}!` : nivel > 1 ? "¡Ahora más rápido!" : "Encuentra la llave y el logo SANGAER";
  mostrarBanner(`Nivel ${nivel} · ${mundo().nombre}`, sub);
}
function empezarBonus() {
  // Nivel bonus: sin bichos, todas las cajas con memes y 20 segundos para coger los que puedas
  enBonus = true; aplicarMundo(); prepararNivel();
  bloques.forEach((b) => { b.dentro = "pinata"; b.meme = null; });
  const dos = barajar(bloques.slice()); dos[0].dentro = "iman"; dos[1].dentro = "x2";
  combo = 0; comboT = 0; imanT = 0; monedaX2 = false; anillos = [];
  enemigos = []; tiempoBonus = A.segundosBonus; actualizarHUD(); actualizarObjetos();
  const libres = [];
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (esPasillo(x, y) && !(x === INICIO.x && y === INICIO.y)) libres.push([x, y]);
  monedas = barajar(libres).slice(0, A.monedasBonus).map(([x, y]) => ({ x, y, fase: Math.random() * 6 }));
  cambiarEstado("intro"); temporizador = 1.8;
  mostrarBanner("¡NIVEL BONUS!", `¡Turbo! Rompe piñatas y coge monedas · ${A.segundosBonus} s`);
}
function acabarBonus() {
  if (estado !== "jugando") return;
  Musica.parar(); Sonido.nivel(); cambiarEstado("nivelOK"); temporizador = 2.4; bonusNivel = 0;
  mostrarBanner(bonusCompleto() ? "¡BONUS PERFECTO!" : "¡Bonus terminado!", "¡A por el siguiente nivel!");
}
function actualizarMonedas(dt) {
  comboT += dt; if (comboT > 0.8) combo = 0;
  if (imanT > 0) imanT -= dt;
  const [jx, jy] = posicion(jugador);
  for (let k = monedas.length - 1; k >= 0; k--) {
    const m = monedas[k];
    if (m.vuelo !== undefined && m.vuelo < 1) { m.vuelo += dt / 0.55; continue; } // aún vuela desde la piñata
    if (imanT > 0 && Math.hypot(jx - m.x, jy - m.y) < A.radioIman) { // el imán arrastra las cercanas hacia el pingüino
      const dx = jx - m.x, dy = jy - m.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, (8 + 10 * (1 - imanT / A.segundosIman)) * dt);
      m.x += (dx / d) * v; m.y += (dy / d) * v;
    }
    if (Math.abs(m.x - jx) < 0.6 && Math.abs(m.y - jy) < 0.6) cogerMoneda(k, m);
  }
}
function cogerMoneda(k, m) {
  monedas.splice(k, 1);
  combo++; comboT = 0;
  const nivelCombo = Math.min(1 + Math.floor((combo - 1) / 3), 5), mult = nivelCombo * (monedaX2 ? 2 : 1), pts = A.puntosMoneda * mult;
  Sonido.moneda(combo);
  anillos.push({ x: m.x, y: m.y, vida: 0.4 });
  chispas(m.x, m.y, C.amarillo, 12); chispas(m.x, m.y, "#FFFFFF", 5);
  sumar(pts, m.x, m.y - 0.3, nivelCombo >= 2 ? `COMBO x${nivelCombo}` : null);
  if (!monedas.length && bloques.every((b) => b.abierto)) {
    sumar(A.puntosTodasMonedas, m.x, m.y, "¡TODAS!"); confeti(m.x, m.y, 30);
  }
}

const bonusCompleto = () => !monedas.length && bloques.every((b) => b.abierto);

// ---------- GIFs de GIPHY (filtro "g": aptos para todos los públicos) ----------
// Sin internet o si GIPHY falla, no sale nada y quedan los memes que bailan
const Gifs = (() => {
  let lista = [], n = 0, ocultar = 0, pidiendo = false;
  async function cargar() {
    if (!A.giphyClave || pidiendo || navigator.onLine === false) return;
    pidiendo = true;
    try {
      const qs = barajar([...A.giphyBusquedas]).slice(0, 2);
      const res = await Promise.all(qs.map((q) => fetch(`https://api.giphy.com/v1/gifs/search?api_key=${A.giphyClave}&q=${encodeURIComponent(q)}&limit=15&offset=${Math.floor(Math.random() * 40)}&rating=g&lang=es`)
        .then((r) => (r.ok ? r.json() : { data: [] })).catch(() => ({ data: [] }))));
      const urls = res.flatMap((r) => (r.data || []).map((d) => d.images && d.images.fixed_height_small && (d.images.fixed_height_small.webp || d.images.fixed_height_small.url)).filter(Boolean));
      if (urls.length) { lista = urls.map((u) => { const im = new Image(); im.src = u; return im; }); n = 0; }
    } catch (e) { /* sin GIFs esta vez */ }
    pidiendo = false;
  }
  function siguiente() {
    const listos = lista.filter((im) => im.complete && im.naturalWidth);
    return listos.length ? listos[n++ % listos.length].src : null;
  }
  // Coloca cada GIF justo encima de su caja abierta (una <img> por caja, encima del lienzo)
  const capa = document.getElementById("gifs"), puestos = new Map();
  function colocar() {
    if (!capa) return;
    const vivos = new Set(), visible = bloques && (estado === "jugando" || estado === "intro" || estado === "nivelOK" || estado === "muerto" || estado === "pausa");
    if (visible) for (const b of bloques) {
      if (!b.gif || !b.abierto || b.rompe > 0 || b.roto) continue;
      vivos.add(b);
      let im = puestos.get(b);
      if (!im) { im = new Image(); im.src = b.gif; im.alt = ""; capa.appendChild(im); puestos.set(b, im); }
      const m = T * 0.2, pos = `${lienzo.offsetLeft + OX + b.x0 * T + m}px,${lienzo.offsetTop + OY + b.y0 * T + m}px,${BW * T - m * 2}px,${BH * T - m * 2}px`;
      if (im.dataset.pos !== pos) {
        const [l, t, w, h] = pos.split(",");
        Object.assign(im.style, { left: l, top: t, width: w, height: h }); im.dataset.pos = pos;
      }
    }
    for (const [b, im] of puestos) if (!vivos.has(b)) { im.remove(); puestos.delete(b); }
    capa.classList.toggle("con-gifs", puestos.size > 0);
  }
  return { cargar, siguiente, colocar };
})();

function pantallaCompleta() {
  // En el móvil: pantalla completa, sin la barra de Android ni la del navegador
  const d = document.documentElement;
  if (document.fullscreenElement || !d.requestFullscreen || !matchMedia("(pointer: coarse)").matches) return false;
  usaPantallaCompleta = true;
  d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("portrait").catch(() => {})).catch(() => {});
  return true;
}
let usaPantallaCompleta = false, cuentaAtras = false;
// Si se sale de pantalla completa jugando (botón atrás, otra app...), pausamos para recuperarla al seguir
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && usaPantallaCompleta && estado === "jugando") alternarPausa(); });
function empezarCuenta(titulo, seg) {
  // Cuenta atrás antes de jugar: da tiempo a que se vaya el aviso de pantalla completa de Android
  cambiarEstado("intro"); temporizador = seg; cuentaAtras = true;
  mostrarBanner(titulo, `¡Prepárate! ${Math.ceil(seg)}`);
}
function nuevaPartida() {
  enBonus = false; Gifs.cargar(); const entra = pantallaCompleta();
  nivel = 1; puntos = 0; vidas = A.vidas; Sonido.iniciar(); empezarNivel(); if (entra) { temporizador = 3; cuentaAtras = true; }
  $("#pantalla-titulo").hidden = true; $("#pantalla-fin").hidden = true;
}

// ---------- Controles ----------
const TECLAS = { ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izquierda", ArrowRight: "derecha", w: "arriba", s: "abajo", a: "izquierda", d: "derecha", W: "arriba", S: "abajo", A: "izquierda", D: "derecha" };
const jugable = () => estado === "jugando" || estado === "intro";
const pulsar = (d) => { const i = teclas.indexOf(d); if (i >= 0) teclas.splice(i, 1); teclas.push(d); };
const soltar = (d) => { const i = teclas.indexOf(d); if (i >= 0) teclas.splice(i, 1); };
addEventListener("keydown", (e) => {
  if (e.target && e.target.closest && e.target.closest("input, textarea")) return; // escribiendo el nombre
  if (TECLAS[e.key]) { e.preventDefault(); if (jugable()) pulsar(TECLAS[e.key]); return; }
  if (e.key === "Escape" || e.key === "p" || e.key === "P") alternarPausa();
  if ((e.key === "Enter" || e.key === " ") && (estado === "titulo" || estado === "fin")) { e.preventDefault(); nuevaPartida(); }
});
addEventListener("keyup", (e) => TECLAS[e.key] && soltar(TECLAS[e.key]));
addEventListener("blur", () => { teclas.length = 0; if (estado === "jugando") alternarPausa(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && estado === "jugando") alternarPausa(); });

// Joystick táctil: una bola que se arrastra dentro de un círculo.
// Recto: una dirección. Oblicuo: dos a la vez; manda la más inclinada y, si está bloqueada,
// el pingüino gira por la otra (así sigue avanzando o gira según dónde esté la bola).
(() => {
  const joy = $("#joystick"), bola = $("#joy-bola");
  if (!joy) return;
  let dedo = null, dirs = [];
  const marca = () => joy.querySelectorAll(".joy-marca").forEach((m) => m.classList.toggle("activa", dirs.some((d) => m.classList.contains("joy-" + d))));
  const ponerDirs = (nuevas) => {
    if (!jugable()) nuevas = [];
    if (nuevas.join() === dirs.join()) return;
    const cambia = nuevas[0] !== dirs[0];
    dirs.forEach(soltar);
    dirs = nuevas;
    for (let k = dirs.length - 1; k >= 0; k--) pulsar(dirs[k]); // la principal se pulsa la última: manda
    if (cambia && dirs.length) navigator.vibrate?.(40); // golpe de vibración claro en cada cambio
    marca();
  };
  const mover = (e) => {
    // Solo 4 direcciones (sin diagonales), con zona muerta amplia y "histéresis":
    // para cambiar de eje hay que inclinar claramente hacia el otro lado
    const r = joy.getBoundingClientRect(), radio = (r.width - bola.offsetWidth) / 2;
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy), ax = Math.abs(dx), ay = Math.abs(dy);
    if (dist < radio * 0.22) { // zona muerta: la bola apenas se mueve
      const k = 0.5; bola.style.setProperty("--x", dx * k + "px"); bola.style.setProperty("--y", dy * k + "px");
      return ponerDirs([]);
    }
    const actual = dirs[0], ejeActual = actual === "izquierda" || actual === "derecha" ? "h" : actual ? "v" : null;
    let eje = ax > ay ? "h" : "v";
    if (ejeActual === "h" && ay < ax * 1.25) eje = "h";
    else if (ejeActual === "v" && ax < ay * 1.25) eje = "v";
    const d = eje === "h" ? (dx > 0 ? "derecha" : "izquierda") : (dy > 0 ? "abajo" : "arriba");
    // La bola se queda encajada en el eje elegido: se ve claro hacia dónde vas
    const largo = Math.min(dist, radio);
    bola.style.setProperty("--x", (eje === "h" ? Math.sign(dx) * largo : 0) + "px");
    bola.style.setProperty("--y", (eje === "v" ? Math.sign(dy) * largo : 0) + "px");
    ponerDirs([d]);
  };
  const soltarJoy = () => {
    dedo = null; joy.classList.remove("activo");
    bola.style.setProperty("--x", "0px"); bola.style.setProperty("--y", "0px");
    ponerDirs([]);
  };
  joy.addEventListener("pointerdown", (e) => {
    e.preventDefault(); dedo = e.pointerId; joy.setPointerCapture?.(e.pointerId); joy.classList.add("activo"); mover(e);
  });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === dedo) mover(e); });
  joy.addEventListener("pointerup", soltarJoy); joy.addEventListener("pointercancel", soltarJoy); joy.addEventListener("lostpointercapture", soltarJoy);
  joy.addEventListener("contextmenu", (e) => e.preventDefault());
})();
// Arrastrar el dedo sobre el tablero = joystick
let toque = null;
lienzo.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { toque = { x: e.clientX, y: e.clientY, d: null }; lienzo.setPointerCapture(e.pointerId); } });
lienzo.addEventListener("pointermove", (e) => {
  if (!toque || !jugable()) return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
  if (Math.hypot(dx, dy) < 14) return;
  const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "derecha" : "izquierda") : (dy > 0 ? "abajo" : "arriba");
  if (d !== toque.d) { if (toque.d) soltar(toque.d); toque.d = d; pulsar(d); }
  toque.x = e.clientX - Math.sign(dx) * 8; toque.y = e.clientY - Math.sign(dy) * 8;
});
const finToque = () => { if (toque?.d) soltar(toque.d); toque = null; };
lienzo.addEventListener("pointerup", finToque); lienzo.addEventListener("pointercancel", finToque);

function alternarPausa() {
  if (estado === "jugando") cambiarEstado("pausa");
  else if (estado === "pausa") {
    // Al seguir, recupera la pantalla completa y da 3 segundos para prepararse
    if (pantallaCompleta()) empezarCuenta("¡Seguimos!", 3); else empezarCuenta("¡Seguimos!", 1.5);
  }
}
$("#btn-jugar").addEventListener("click", nuevaPartida);
$("#btn-otra").addEventListener("click", nuevaPartida);

// ---------- Ranking online ----------
const MEDALLAS = ["🥇", "🥈", "🥉"];
async function pintarTopFin(marcar) {
  try {
    const lista = await Ranking.top(5);
    $("#top-fin").innerHTML = lista.map((r, k) =>
      `<li class="${marcar && r.nombre === marcar.nombre && r.puntos === marcar.puntos ? "yo" : ""}"><span>${MEDALLAS[k] || (k + 1) + "."} ${r.nombre.replace(/[<>&]/g, "")}</span><b>${r.puntos.toLocaleString("es-ES")}</b></li>`).join("");
  } catch { $("#top-fin").innerHTML = ""; }
}
function prepararRanking() {
  const f = $("#form-ranking");
  f.hidden = !(puntos > 0); f.dataset.puntos = puntos; f.dataset.nivel = nivel;
  $("#btn-guardar").disabled = false; $("#nombre-ranking").disabled = false; $("#aviso-ranking").textContent = "";
  try { $("#nombre-ranking").value = localStorage.getItem("fugaHelada.nombre") || ""; } catch {}
  pintarTopFin();
}
$("#form-ranking").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.currentTarget, nombre = Ranking.limpiar($("#nombre-ranking").value), pts = +f.dataset.puntos, niv = +f.dataset.nivel;
  const fallo = Ranking.nombreValido(nombre);
  if (fallo) { $("#aviso-ranking").textContent = fallo; return; }
  $("#btn-guardar").disabled = true; $("#aviso-ranking").textContent = "Guardando…";
  try {
    const p = await Ranking.guardar(nombre, pts, niv);
    try { localStorage.setItem("fugaHelada.nombre", nombre); } catch {}
    $("#nombre-ranking").disabled = true;
    $("#aviso-ranking").textContent = p ? `¡Guardado! Estás en el puesto ${p} del ranking` : "¡Guardado en el ranking!";
    Sonido.ting(); pintarTopFin({ nombre, puntos: pts });
  } catch (err) { $("#aviso-ranking").textContent = err.message; $("#btn-guardar").disabled = false; }
});
$("#btn-pausa").addEventListener("click", alternarPausa);
$("#btn-seguir").addEventListener("click", alternarPausa);
$("#btn-salir").addEventListener("click", () => { cambiarEstado("titulo"); pintarTitulo(); });
$("#btn-sonido").addEventListener("click", () => { const on = Sonido.alternar(); $("#btn-sonido").setAttribute("aria-pressed", on); $("#btn-sonido").textContent = on ? "🔊" : "🔇"; if (on && estado === "jugando") Musica.sonar(); if (on && estado === "titulo") Musica.sonar("menu"); });
// La música del menú empieza con el primer toque (los navegadores no dejan sonar nada antes)
const arrancarAudio = () => { Sonido.iniciar(); if (estado === "titulo") Musica.sonar("menu"); };
addEventListener("pointerdown", arrancarAudio, { once: true });
addEventListener("keydown", arrancarAudio, { once: true });

function pintarTitulo() {
  $("#titulo-nombre").textContent = A.nombre;
  $("#titulo-record").textContent = record ? `Récord: ${record.toLocaleString("es-ES")}` : "¡Consigue el primer récord!";
  document.title = A.nombre;
}

// Solo lectura, para pruebas automáticas y para curiosos con la consola
window.__fuga = () => ({ estado, nivel, puntos, vidas, jugador: { ...jugador }, enemigos: enemigos.length,
  abiertos: bloques.filter((b) => b.abierto).length, tieneLlave, tieneHuevo, tieneBola, puertaAbierta, W, H, PUERTA_X });

// ---------- Arranque ----------
addEventListener("resize", ajustarTamano);
new ResizeObserver(ajustarTamano).observe(lienzo.parentElement);
pintarTitulo(); ajustarTamano();
if (!Sonido.activo) { $("#btn-sonido").textContent = "🔇"; $("#btn-sonido").setAttribute("aria-pressed", false); }
prepararNivel(); actualizarHUD(); // tablero de fondo en la pantalla de título
cambiarEstado("titulo");
requestAnimationFrame(bucle);
document.fonts?.ready.then(() => dibujar());
})();
