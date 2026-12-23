/* =========================================================
   SANGAER: FUGA HELADA · personajes e iconos
   Cada función dibuja centrada en (0,0). "t" es el tamaño
   de una casilla. Estilo: cabezones, contorno grueso, colores
   fuertes. Todos los diseños son originales.
   ========================================================= */
const TINTA = "#1B1038";
const LOGO = new Image(); LOGO.src = "logo.png"; // logo del canal SANGAER

function trazo(ctx, t, color) {
  ctx.lineWidth = Math.max(1.2, t * 0.048); ctx.strokeStyle = TINTA; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  ctx.stroke();
}
function elipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function ojos(ctx, t, dx, mirada, ancho = 0.13, alto = 0.15, sep = 0.17, y = -0.12, enfado = 0) {
  for (const s of [-1, 1]) {
    elipse(ctx, (s * sep + dx * 0.05) * t, y * t, ancho * t, alto * t); trazo(ctx, t, "#fff");
    elipse(ctx, (s * sep + dx * 0.05 + mirada[0] * 0.04) * t, (y + 0.02 + mirada[1] * 0.03) * t, ancho * 0.5 * t, alto * 0.55 * t);
    ctx.fillStyle = TINTA; ctx.fill();
    if (enfado) {
      ctx.beginPath(); ctx.moveTo((s * sep - s * 0.13) * t, (y - 0.2) * t); ctx.lineTo((s * sep + s * 0.12) * t, (y - 0.13) * t);
      ctx.lineWidth = t * 0.07; ctx.strokeStyle = TINTA; ctx.stroke();
    }
  }
}
const MIRADA = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] };

const Personajes = {
  // ---------- El pingüino de SANGAER ----------
  pinguino(ctx, t, mira = "abajo", paso = 0, muerto = false, navidad = false) {
    const m = MIRADA[mira] || [0, 1];
    const bal = Math.sin(paso) * 0.12;
    ctx.save(); ctx.rotate(muerto ? Math.PI * 0.5 : bal);
    // pies
    for (const s of [-1, 1]) { elipse(ctx, s * 0.16 * t, 0.42 * t + (s * Math.sin(paso) * 0.03 * t), 0.12 * t, 0.06 * t); trazo(ctx, t, "#FF8A1F"); }
    // alas
    for (const s of [-1, 1]) { elipse(ctx, s * 0.36 * t, 0.08 * t, 0.09 * t, 0.2 * t, s * (0.35 + Math.sin(paso * 2) * 0.15)); trazo(ctx, t, "#2B1D55"); }
    // cuerpo
    elipse(ctx, 0, 0.05 * t, 0.36 * t, 0.42 * t); trazo(ctx, t, "#2B1D55");
    elipse(ctx, m[0] * 0.04 * t, 0.13 * t, 0.24 * t, 0.3 * t); ctx.fillStyle = "#fff"; ctx.fill();
    if (mira !== "arriba") {
      ojos(ctx, t, m[0], m, 0.09, 0.11, 0.12, -0.12);
      ctx.beginPath(); ctx.moveTo((m[0] * 0.08 - 0.08) * t, 0.0); ctx.lineTo((m[0] * 0.08 + 0.08) * t, 0.0); ctx.lineTo(m[0] * 0.12 * t, 0.11 * t); ctx.closePath(); trazo(ctx, t, "#FF8A1F");
      for (const s of [-1, 1]) { elipse(ctx, s * 0.22 * t, 0.03 * t, 0.05 * t, 0.03 * t); ctx.fillStyle = "rgba(255,79,163,.6)"; ctx.fill(); }
    }
    if (navidad) {
      // gorro de Papá Noel, con la punta caída hacia un lado
      const cae = Math.sin(paso) * 0.03;
      ctx.beginPath(); ctx.moveTo(-0.3 * t, -0.27 * t); ctx.quadraticCurveTo(-0.08 * t, -0.86 * t, (0.4 + cae) * t, -0.62 * t);
      ctx.quadraticCurveTo(0.2 * t, -0.5 * t, 0.3 * t, -0.27 * t); ctx.closePath(); trazo(ctx, t, "#E8283A");
      ctx.beginPath(); ctx.roundRect(-0.35 * t, -0.35 * t, 0.7 * t, 0.14 * t, 0.07 * t); trazo(ctx, t, "#FFFFFF");
      elipse(ctx, (0.42 + cae) * t, -0.6 * t, 0.09 * t, 0.09 * t); trazo(ctx, t, "#FFFFFF");
    } else {
      // gorro naranja
      ctx.beginPath(); ctx.moveTo(-0.3 * t, -0.27 * t); ctx.quadraticCurveTo(0, -0.72 * t, 0.3 * t, -0.27 * t); ctx.closePath(); trazo(ctx, t, "#FF8A1F");
      ctx.beginPath(); ctx.roundRect(-0.33 * t, -0.33 * t, 0.66 * t, 0.12 * t, 0.06 * t); trazo(ctx, t, "#FFD23F");
      elipse(ctx, 0, -0.58 * t, 0.08 * t, 0.08 * t); trazo(ctx, t, "#FFD23F");
    }
    ctx.restore();
  },

  // ---------- Morsacho: morsa grandota con gorra al revés ----------
  morsacho(ctx, t, mira = "abajo", paso = 0) {
    const m = MIRADA[mira] || [0, 1], b = Math.abs(Math.sin(paso)) * 0.04;
    ctx.save(); ctx.translate(0, -b * t);
    for (const s of [-1, 1]) { elipse(ctx, s * 0.3 * t, 0.4 * t, 0.15 * t, 0.07 * t, s * 0.3); trazo(ctx, t, "#7A4A2E"); }
    elipse(ctx, 0, 0.06 * t, 0.46 * t, 0.42 * t); trazo(ctx, t, "#A8673F");
    elipse(ctx, 0, 0.18 * t, 0.3 * t, 0.22 * t); ctx.fillStyle = "#C98A5E"; ctx.fill();
    // gorra al revés
    ctx.beginPath(); ctx.arc(0, -0.2 * t, 0.3 * t, Math.PI, 0); ctx.closePath(); trazo(ctx, t, "#E8343A");
    const visera = m[0] < 0 ? 0.0 : -0.4; // la visera mira hacia atrás
    ctx.beginPath(); ctx.roundRect(visera * t, -0.27 * t, 0.4 * t, 0.09 * t, 0.04 * t); trazo(ctx, t, "#B8222A");
    if (mira !== "arriba") {
      ojos(ctx, t, m[0], m, 0.08, 0.08, 0.15, -0.08, 1);
      // morro y bigotes
      for (const s of [-1, 1]) { elipse(ctx, s * 0.1 * t, 0.12 * t, 0.12 * t, 0.09 * t); trazo(ctx, t, "#C98A5E"); }
      elipse(ctx, 0, 0.05 * t, 0.06 * t, 0.04 * t); ctx.fillStyle = TINTA; ctx.fill();
      // colmillos de oro
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.07 * t, 0.18 * t); ctx.lineTo(s * 0.13 * t, 0.18 * t); ctx.lineTo(s * 0.1 * t, 0.42 * t); ctx.closePath(); trazo(ctx, t, "#fff");
        ctx.beginPath(); ctx.moveTo(s * 0.085 * t, 0.33 * t); ctx.lineTo(s * 0.115 * t, 0.33 * t); ctx.lineTo(s * 0.1 * t, 0.42 * t); ctx.closePath(); ctx.fillStyle = "#FFC93C"; ctx.fill();
      }
    }
    ctx.restore();
  },

  // ---------- Mini Yeti: bolita de pelo de las nieves con cuernitos (sale de las cajas) ----------
  yeti(ctx, t, mira = "abajo", paso = 0) {
    const m = MIRADA[mira] || [0, 1], b = Math.abs(Math.sin(paso)) * 0.05;
    ctx.save(); ctx.translate(0, -b * t);
    // pies y brazos
    for (const s of [-1, 1]) {
      elipse(ctx, s * 0.17 * t, 0.43 * t, 0.12 * t, 0.07 * t); trazo(ctx, t, "#A31F1F");
      elipse(ctx, s * 0.42 * t, (0.12 + Math.sin(paso + s) * 0.05) * t, 0.1 * t, 0.17 * t, s * 0.4); trazo(ctx, t, "#FF3B3B");
    }
    // cuernitos
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 0.1 * t, -0.34 * t); ctx.quadraticCurveTo(s * 0.3 * t, -0.4 * t, s * 0.32 * t, -0.54 * t); ctx.quadraticCurveTo(s * 0.34 * t, -0.36 * t, s * 0.26 * t, -0.3 * t); ctx.closePath(); trazo(ctx, t, "#FFD98A");
    }
    // cuerpo peludo (borde con picos)
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const a = (k / 24) * Math.PI * 2, r = (k % 2 ? 0.4 : 0.45) * t;
      ctx.lineTo(Math.cos(a) * r, 0.02 * t + Math.sin(a) * r * 1.02);
    }
    ctx.closePath(); trazo(ctx, t, "#FF3B3B");
    if (mira !== "arriba") {
      // cara azul
      elipse(ctx, m[0] * 0.04 * t, -0.04 * t, 0.27 * t, 0.24 * t); trazo(ctx, t, "#FFD1C2");
      ojos(ctx, t, m[0], m, 0.07, 0.085, 0.11, -0.1, 1);
      // bocaza con dientes
      ctx.beginPath(); ctx.ellipse(m[0] * 0.04 * t, 0.08 * t, 0.14 * t, 0.07 * t, 0, 0, Math.PI); ctx.closePath(); trazo(ctx, t, "#5A1F3A");
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo((m[0] * 0.04 + s * 0.09) * t, 0.08 * t); ctx.lineTo((m[0] * 0.04 + s * 0.06) * t, 0.13 * t); ctx.lineTo((m[0] * 0.04 + s * 0.03) * t, 0.08 * t); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); }
    } else {
      for (const [x, y] of [[-0.15, -0.05], [0.12, 0.1], [0, -0.2]]) { elipse(ctx, x * t, y * t, 0.05 * t, 0.03 * t); ctx.fillStyle = "#FF8A8A"; ctx.fill(); }
    }
    ctx.restore();
  },

  // ---------- Kraken Jr.: pulpito con gafas de esquí ----------
  kraken(ctx, t, mira = "abajo", paso = 0) {
    const m = MIRADA[mira] || [0, 1];
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const x = (-0.3 + k * 0.15) * t, o = Math.sin(paso * 1.5 + k) * 0.06 * t;
      ctx.beginPath(); ctx.moveTo(x, 0.1 * t); ctx.quadraticCurveTo(x + o, 0.32 * t, x - o, 0.46 * t);
      ctx.lineWidth = t * 0.16; ctx.strokeStyle = TINTA; ctx.stroke();
      ctx.lineWidth = t * 0.09; ctx.strokeStyle = "#9B5CFF"; ctx.stroke();
    }
    elipse(ctx, 0, -0.05 * t, 0.4 * t, 0.38 * t); trazo(ctx, t, "#9B5CFF");
    for (const [x, y, r] of [[-0.2, -0.28, 0.05], [0.18, -0.3, 0.04], [0.26, -0.12, 0.035]]) { elipse(ctx, x * t, y * t, r * t, r * t); ctx.fillStyle = "#C9A4FF"; ctx.fill(); }
    if (mira !== "arriba") {
      // gafas de esquí
      ctx.beginPath(); ctx.roundRect(-0.36 * t, -0.17 * t, 0.72 * t, 0.2 * t, 0.1 * t); trazo(ctx, t, "#3BE0FF");
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(-0.28 * t, -0.13 * t, 0.16 * t, 0.04 * t);
      for (const s of [-1, 1]) { elipse(ctx, (s * 0.15 + m[0] * 0.05) * t, (-0.07 + m[1] * 0.02) * t, 0.04 * t, 0.04 * t); ctx.fillStyle = TINTA; ctx.fill(); }
      ctx.beginPath(); ctx.arc(0.02 * t, 0.12 * t, 0.07 * t, 0.15, Math.PI - 0.15); ctx.lineWidth = t * 0.05; ctx.strokeStyle = TINTA; ctx.stroke();
    } else {
      ctx.fillStyle = "#3BE0FF"; ctx.fillRect(-0.4 * t, -0.1 * t, 0.8 * t, 0.06 * t);
    }
    ctx.restore();
  },

  // ---------- Foca Ninja: foca con bandana roja ----------
  ninja(ctx, t, mira = "abajo", paso = 0) {
    const m = MIRADA[mira] || [0, 1];
    ctx.save(); ctx.rotate(Math.sin(paso) * 0.06);
    // colas de la bandana
    for (const s of [0, 1]) {
      ctx.beginPath(); ctx.moveTo(0.28 * t, -0.18 * t);
      ctx.quadraticCurveTo(0.5 * t, (-0.3 + s * 0.15 + Math.sin(paso * 2 + s) * 0.05) * t, 0.62 * t, (-0.12 + s * 0.14) * t);
      ctx.lineWidth = t * 0.14; ctx.strokeStyle = TINTA; ctx.stroke(); ctx.lineWidth = t * 0.07; ctx.strokeStyle = "#E8343A"; ctx.stroke();
    }
    for (const s of [-1, 1]) { elipse(ctx, s * 0.32 * t, 0.3 * t, 0.12 * t, 0.07 * t, s * 0.6); trazo(ctx, t, "#7C8AA0"); }
    elipse(ctx, 0, 0.05 * t, 0.36 * t, 0.42 * t); trazo(ctx, t, "#A9B6C8");
    elipse(ctx, 0, 0.2 * t, 0.22 * t, 0.2 * t); ctx.fillStyle = "#D5DEEA"; ctx.fill();
    for (const [x, y] of [[-0.2, 0.25], [0.22, 0.05], [-0.1, 0.38]]) { elipse(ctx, x * t, y * t, 0.03 * t, 0.025 * t); ctx.fillStyle = "#7C8AA0"; ctx.fill(); }
    // bandana
    ctx.beginPath(); ctx.roundRect(-0.37 * t, -0.24 * t, 0.74 * t, 0.15 * t, 0.06 * t); trazo(ctx, t, "#E8343A");
    if (mira !== "arriba") {
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo((s * 0.06 + m[0] * 0.04) * t, -0.18 * t); ctx.lineTo((s * 0.25 + m[0] * 0.04) * t, -0.2 * t); ctx.lineTo((s * 0.23 + m[0] * 0.04) * t, -0.12 * t); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill();
        elipse(ctx, (s * 0.16 + m[0] * 0.06) * t, -0.16 * t, 0.025 * t, 0.025 * t); ctx.fillStyle = TINTA; ctx.fill();
      }
      elipse(ctx, m[0] * 0.04 * t, 0.02 * t, 0.05 * t, 0.035 * t); ctx.fillStyle = TINTA; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.06 * t, 0.1 * t); ctx.lineTo(0.06 * t, 0.1 * t); ctx.lineWidth = t * 0.04; ctx.strokeStyle = TINTA; ctx.stroke();
    }
    ctx.restore();
  },
};

// Colores de las pegatinas de meme según la rareza
const RAREZA = {
  comun: { fondo: "#FFFFFF", texto: "#1B1038", borde: "#1B1038" },
  raro: { fondo: "#5BC0FF", texto: "#FFFFFF", borde: "#1B1038" },
  epico: { fondo: "#B15CFF", texto: "#FFFFFF", borde: "#1B1038" },
  legendario: { fondo: "#FFD23F", texto: "#1B1038", borde: "#1B1038" },
};
function pegatinaMeme(ctx, m, w, h, tiempo) {
  // Pegatina de meme centrada en (0,0), de tamaño w x h
  const c = RAREZA[m.rareza] || RAREZA.comun;
  // Las pegatinas bailan: saltitos al ritmo, balanceo y estirones
  const fase = m.texto.length * 0.7, golpe = Math.abs(Math.sin(tiempo * 5 + fase));
  ctx.save(); ctx.translate(0, -golpe * h * 0.14); ctx.rotate(Math.sin(tiempo * 5 + fase) * 0.14);
  ctx.scale(1 + (1 - golpe) * 0.06, 1 - (1 - golpe) * 0.06);
  if (m.especial) { // FAAH: late y tiene rayos morados detrás
    const lat = 1 + 0.08 * Math.sin(tiempo * 9); ctx.scale(lat, lat);
    ctx.save(); ctx.rotate(-tiempo * 1.5); ctx.fillStyle = "rgba(177,92,255,.5)";
    for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.72, -w * 0.1); ctx.lineTo(w * 0.72, w * 0.1); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  if (m.rareza === "legendario") {
    // rayos girando detrás
    ctx.save(); ctx.rotate(tiempo * 1.2); ctx.fillStyle = "rgba(255,210,63,.45)";
    for (let k = 0; k < 10; k++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.75, -w * 0.09); ctx.lineTo(w * 0.75, w * 0.09); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  if (m.rareza === "epico" || m.rareza === "legendario") { ctx.shadowColor = c.fondo; ctx.shadowBlur = h * (0.35 + 0.15 * Math.sin(tiempo * 6)); }
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.22);
  ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, h * 0.07); ctx.strokeStyle = c.borde; ctx.stroke();
  const p = h * 0.09;
  ctx.beginPath(); ctx.roundRect(-w / 2 + p, -h / 2 + p, w - p * 2, h - p * 2, h * 0.15); ctx.fillStyle = c.fondo; ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let fs = h * (m.icono ? 0.3 : 0.55);
  ctx.font = `${Math.round(fs)}px "Lilita One", sans-serif`;
  while (ctx.measureText(m.texto).width > w * 0.86 && fs > 6) { fs *= 0.9; ctx.font = `${Math.round(fs)}px "Lilita One", sans-serif`; }
  const ty = m.icono ? h * 0.24 : h * 0.03;
  ctx.lineJoin = "round"; ctx.lineWidth = fs * 0.22; ctx.strokeStyle = c.texto === "#FFFFFF" ? "#1B1038" : "#FFFFFF";
  ctx.strokeText(m.texto, 0, ty); ctx.fillStyle = c.texto; ctx.fillText(m.texto, 0, ty);
  if (m.icono) { ctx.font = `${Math.round(h * 0.42)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.fillStyle = "#000"; ctx.fillText(m.icono, 0, -h * 0.13); }
  ctx.restore();
}

const Iconos = {
  meme(ctx, t, tiempo, b) {
    if (b && b.meme) pegatinaMeme(ctx, b.meme, t * 1.25, t * 0.82, tiempo);
  },
  pez(ctx, t, tiempo) {
    ctx.save(); ctx.rotate(Math.sin(tiempo * 3) * 0.12);
    ctx.beginPath(); ctx.moveTo(0.2 * t, 0); ctx.lineTo(0.38 * t, -0.14 * t); ctx.lineTo(0.38 * t, 0.14 * t); ctx.closePath(); trazo(ctx, t, "#FFB020");
    elipse(ctx, -0.04 * t, 0, 0.28 * t, 0.16 * t); trazo(ctx, t, "#FFD23F");
    elipse(ctx, -0.18 * t, -0.03 * t, 0.035 * t, 0.035 * t); ctx.fillStyle = TINTA; ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.7)"; elipse(ctx, -0.02 * t, -0.07 * t, 0.12 * t, 0.03 * t); ctx.fill();
    ctx.restore();
  },
  llave(ctx, t, tiempo) {
    ctx.save(); ctx.rotate(-0.5 + Math.sin(tiempo * 2) * 0.1);
    ctx.beginPath(); ctx.roundRect(-0.05 * t, -0.1 * t, 0.42 * t, 0.1 * t, 0.03 * t); trazo(ctx, t, "#FFC93C");
    ctx.beginPath(); ctx.rect(0.22 * t, 0, 0.06 * t, 0.12 * t); ctx.rect(0.31 * t, 0, 0.06 * t, 0.08 * t); trazo(ctx, t, "#FFC93C");
    elipse(ctx, -0.16 * t, -0.05 * t, 0.16 * t, 0.16 * t); trazo(ctx, t, "#FFD23F");
    elipse(ctx, -0.16 * t, -0.05 * t, 0.06 * t, 0.06 * t); ctx.fillStyle = "#123459"; ctx.fill(); ctx.stroke();
    ctx.restore();
  },
  huevo(ctx, t, tiempo, b) {
    // El objeto especial es el logo de SANGAER (si no carga, se dibuja un huevo dorado)
    if (LOGO.complete && LOGO.naturalWidth) {
      const s = t * 0.7;
      ctx.save(); ctx.rotate(Math.sin(tiempo * 2.5) * 0.15);
      if (b) { // dentro del bloque: rayos dorados girando detrás
        ctx.save(); ctx.rotate(tiempo * 1.5); ctx.fillStyle = "rgba(255,210,63,.55)";
        for (let k = 0; k < 12; k++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 1.15, -s * 0.12); ctx.lineTo(s * 1.15, s * 0.12); ctx.closePath(); ctx.fill(); }
        ctx.restore(); const lat = 1 + 0.07 * Math.sin(tiempo * 7); ctx.scale(lat, lat);
      }
      ctx.shadowColor = "#FFD23F"; ctx.shadowBlur = t * (0.5 + Math.sin(tiempo * 4) * 0.25);
      ctx.beginPath(); ctx.arc(0, 0, s / 2 + t * 0.03, 0, Math.PI * 2); ctx.fillStyle = "#FFD23F"; ctx.fill();
      ctx.shadowBlur = 0; ctx.drawImage(LOGO, -s / 2, -s / 2, s, s);
      ctx.restore(); return;
    }
    ctx.save(); ctx.shadowColor = "#FFD23F"; ctx.shadowBlur = t * (0.4 + Math.sin(tiempo * 4) * 0.2);
    ctx.beginPath(); ctx.moveTo(0, -0.3 * t);
    ctx.bezierCurveTo(0.22 * t, -0.3 * t, 0.26 * t, 0.06 * t, 0.24 * t, 0.12 * t);
    ctx.bezierCurveTo(0.2 * t, 0.32 * t, -0.2 * t, 0.32 * t, -0.24 * t, 0.12 * t);
    ctx.bezierCurveTo(-0.26 * t, 0.06 * t, -0.22 * t, -0.3 * t, 0, -0.3 * t); trazo(ctx, t, "#FFC93C");
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(-0.22 * t, 0.02 * t); for (let k = 0; k < 6; k++) ctx.lineTo((-0.22 + (k + 1) * 0.074) * t, (k % 2 ? 0.02 : 0.08) * t);
    ctx.lineWidth = t * 0.05; ctx.strokeStyle = "#E39B1A"; ctx.stroke();
    elipse(ctx, -0.08 * t, -0.15 * t, 0.05 * t, 0.08 * t, -0.3); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fill();
    ctx.restore();
  },
  reloj(ctx, t, tiempo) {
    // Reloj de hielo que congela el tiempo
    const r = 0.3 * t;
    ctx.save(); ctx.rotate(Math.sin(tiempo * 3) * 0.08);
    ctx.shadowColor = "#8FE6FF"; ctx.shadowBlur = t * (0.3 + 0.15 * Math.sin(tiempo * 5));
    ctx.beginPath(); ctx.roundRect(-r * 0.22, -r * 1.32, r * 0.44, r * 0.26, r * 0.08); trazo(ctx, t, "#BFF3FF");
    ctx.beginPath(); ctx.roundRect(-r * 0.1, -r * 1.12, r * 0.2, r * 0.2, 2); trazo(ctx, t, "#BFF3FF");
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); trazo(ctx, t, "#BFF3FF"); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fillStyle = "#F2FCFF"; ctx.fill();
    ctx.strokeStyle = TINTA; ctx.lineCap = "round";
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, l = k % 3 ? 0.66 : 0.58; ctx.lineWidth = Math.max(1, t * (k % 3 ? 0.012 : 0.025)); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * l, Math.sin(a) * r * l); ctx.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); ctx.stroke(); }
    const ag = tiempo * 2; ctx.lineWidth = Math.max(1.5, t * 0.035);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ag - Math.PI / 2) * r * 0.55, Math.sin(ag - Math.PI / 2) * r * 0.55); ctx.stroke();
    ctx.strokeStyle = "#3B8BFF"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ag / 12 - Math.PI / 2) * r * 0.38, Math.sin(ag / 12 - Math.PI / 2) * r * 0.38); ctx.stroke();
    elipse(ctx, 0, 0, r * 0.07, r * 0.07); ctx.fillStyle = TINTA; ctx.fill();
    // escarcha
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (const [x, y, s] of [[-0.75, -0.55, 0.12], [0.8, 0.4, 0.1], [0.55, -0.85, 0.08]]) {
      ctx.save(); ctx.translate(x * r, y * r); ctx.rotate(tiempo * 2); ctx.fillRect(-s * r, -s * r * 0.2, s * r * 2, s * r * 0.4); ctx.fillRect(-s * r * 0.2, -s * r, s * r * 0.4, s * r * 2); ctx.restore();
    }
    ctx.restore();
  },
  bolaNieve(ctx, t, tiempo) {
    // Bola de nieve con relieve, escarcha y copos girando alrededor
    const r = 0.31 * t;
    ctx.save();
    elipse(ctx, 0, r * 1.05, r * 0.85, r * 0.22); ctx.fillStyle = "rgba(10,26,46,.35)"; ctx.fill();
    ctx.shadowColor = "#8FE6FF"; ctx.shadowBlur = t * (0.25 + 0.12 * Math.sin(tiempo * 4));
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#E6F7FF"); g.addColorStop(1, "#9FD3F0");
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = Math.max(1.5, t * 0.035); ctx.strokeStyle = TINTA; ctx.stroke();
    // textura de nieve
    ctx.fillStyle = "rgba(120,180,220,.45)";
    for (const [x, y, s] of [[0.3, 0.25, 0.09], [-0.25, 0.4, 0.07], [0.45, -0.1, 0.06], [-0.05, 0.55, 0.05], [0.1, 0.05, 0.05]]) { ctx.beginPath(); ctx.arc(x * r, y * r, s * r, 0, Math.PI * 2); ctx.fill(); }
    // brillo
    elipse(ctx, -r * 0.38, -r * 0.42, r * 0.26, r * 0.16, -0.6); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
    // copos girando
    for (let k = 0; k < 4; k++) {
      const a = tiempo * 1.6 + k * Math.PI / 2, cx = Math.cos(a) * r * 1.55, cy = Math.sin(a) * r * 1.2, s = r * 0.26;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a * 2); ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = Math.max(1.2, t * 0.022); ctx.lineCap = "round";
      ctx.shadowColor = "#8FE6FF"; ctx.shadowBlur = t * 0.08;
      ctx.beginPath(); for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; ctx.moveTo(-Math.cos(b) * s, -Math.sin(b) * s); ctx.lineTo(Math.cos(b) * s, Math.sin(b) * s); } ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  },
  enemigo(ctx, t) {
    // agujero en el hielo del que ha salido un enemigo
    elipse(ctx, 0, 0.05 * t, 0.32 * t, 0.16 * t); trazo(ctx, t, "#0A1A2E");
    ctx.font = `${Math.round(t * 0.32)}px "Lilita One", sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "#FF4FA3"; ctx.fillText("!", 0, -0.12 * t);
  },
  vacio(ctx, t) {
    for (const [x, y, r] of [[-0.12, 0.05, 0.1], [0.08, 0.08, 0.08], [0.02, -0.06, 0.07]]) { elipse(ctx, x * t, y * t, r * t, r * t * 0.8); ctx.fillStyle = "#3D6A93"; ctx.fill(); }
  },
};
