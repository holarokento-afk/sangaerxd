/* =========================================================
   SANGAER: FUGA HELADA · sonido y música
   Todo se genera en directo con Web Audio (sin archivos).
   Música de partida: "The Streets of Cairo" (dominio público).
   ========================================================= */
const Sonido = (() => {
  let ac = null, maestro = null, eco = null, activo = true;
  // Sonido activado por defecto (la clave nueva ignora preferencias guardadas de versiones antiguas)
  try { activo = localStorage.getItem("fugaHelada.sonido2") !== "0"; localStorage.removeItem("fugaHelada.sonido"); } catch {}

  function iniciar() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); maestro = ac.createGain(); maestro.gain.value = activo ? 0.5 : 0; maestro.connect(ac.destination);
    // Eco de sala (reverberación) para que los efectos suenen con cuerpo
    try {
      const n = Math.floor(ac.sampleRate * 1.3), imp = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
      eco = ac.createConvolver(); eco.buffer = imp; const ge = ac.createGain(); ge.gain.value = 0.7; eco.connect(ge); ge.connect(maestro);
    } catch { eco = null; }
  }
  // Voz sintetizada con ataque suave, deslizamiento, filtro y eco
  function voz(freq, dur, { tipo = "sine", vol = 0.2, cuando = 0, desliz = 0, ataque = 0.006, filtro = 0, reverb = 0.25 } = {}) {
    if (!ac || !activo) return;
    const t0 = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t0);
    if (desliz) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * desliz), t0 + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let nodo = o;
    if (filtro) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtro; o.connect(f); nodo = f; }
    nodo.connect(g); g.connect(maestro);
    if (reverb && eco) { const s = ac.createGain(); s.gain.value = reverb; g.connect(s); s.connect(eco); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // Campanita brillante (parciales inarmónicos, como una campana de verdad)
  function campana(freq, dur, vol, cuando = 0) {
    voz(freq, dur, { vol, cuando, reverb: 0.4 });
    voz(freq * 2.76, dur * 0.55, { vol: vol * 0.35, cuando, reverb: 0.4 });
    voz(freq * 5.4, dur * 0.3, { vol: vol * 0.15, cuando, reverb: 0.4 });
  }
  // "Fiuuu": ruido filtrado que barre de grave a agudo
  function soplo(dur, vol, desde, hasta, cuando = 0) {
    if (!ac || !activo) return;
    const t0 = ac.currentTime + cuando, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.8; f.frequency.setValueAtTime(desde, t0); f.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(maestro); if (eco) { const e = ac.createGain(); e.gain.value = 0.2; g.connect(e); e.connect(eco); }
    s.start(t0); s.stop(t0 + dur + 0.02);
  }
  function nota(freq, dur, tipo = "square", vol = 0.2, cuando = 0, desliz = 0) {
    if (!ac || !activo) return;
    const t0 = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t0);
    if (desliz) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * desliz), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(maestro); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function ruido(dur, vol = 0.2, cuando = 0) {
    if (!ac || !activo) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = vol;
    s.connect(g); g.connect(maestro); s.start(ac.currentTime + cuando);
  }
  let ultimoPaso = 0;
  return {
    iniciar,
    get activo() { return activo; },
    get ctx() { return ac; }, get salida() { return maestro; },
    alternar() {
      iniciar(); activo = !activo;
      try { localStorage.setItem("fugaHelada.sonido2", activo ? "1" : "0"); } catch {}
      if (maestro) maestro.gain.value = activo ? 0.5 : 0;
      return activo;
    },
    paso() { const t = performance.now(); if (t - ultimoPaso < 110) return; ultimoPaso = t; ruido(0.03, 0.05); },
    crack() { ruido(0.08, 0.28); voz(160, 0.14, { vol: 0.35, desliz: 0.4, reverb: 0.1 }); voz(1400, 0.06, { tipo: "triangle", vol: 0.08, desliz: 0.5 }); },
    // Rodear una caja: "fiuuu" que sube + "pop" con cuerpo + brillo. Cajas seguidas suenan cada vez más agudas
    abrir(racha = 0) {
      const k = Math.pow(2, (Math.min(racha, 10) * 2) / 12);
      soplo(0.16, 0.22, 400, 3800);
      voz(240, 0.16, { vol: 0.5, desliz: 0.3, cuando: 0.13, reverb: 0.1 });
      voz(720 * k, 0.12, { tipo: "triangle", vol: 0.16, cuando: 0.13, desliz: 1.5 });
      campana(1568 * k, 0.55, 0.11, 0.17); campana(2349 * k, 0.6, 0.08, 0.23);
    },
    llave() {
      [1047, 1319, 1568, 2093, 2637].forEach((f, j) => campana(f, 0.6, 0.11, j * 0.055));
      [523, 659, 784].forEach((f) => voz(f, 0.9, { tipo: "triangle", vol: 0.06, cuando: 0.1, ataque: 0.06, reverb: 0.5 }));
      soplo(0.4, 0.06, 3000, 9000, 0.05);
    },
    ting() { campana(2093, 0.5, 0.14); campana(3136, 0.6, 0.08, 0.06); },
    moneda(combo = 1) {
      const k = Math.pow(2, Math.min(combo - 1, 12) / 12);
      voz(1319 * k, 0.06, { tipo: "square", vol: 0.07, filtro: 5000, reverb: 0.05 });
      campana(1976 * k, 0.35, 0.12, 0.05);
    },
    pinata() { ruido(0.12, 0.35); [784, 988, 1175, 1568].forEach((f, i) => nota(f, 0.1, "square", 0.1, 0.05 + i * 0.05)); },
    iman() { nota(220, 0.5, "sawtooth", 0.08, 0, 4); nota(330, 0.5, "triangle", 0.08, 0.05, 3); },
    pez() { voz(988, 0.1, { tipo: "triangle", vol: 0.16 }); campana(1319, 0.4, 0.12, 0.07); },
    objeto() {
      [523, 659, 784, 1047].forEach((f, j) => voz(f, 0.16, { tipo: "sawtooth", vol: 0.09, filtro: 2400, cuando: j * 0.07, ataque: 0.015 }));
      campana(2093, 0.7, 0.13, 0.3);
    },
    vacio() { voz(330, 0.2, { vol: 0.25, desliz: 0.55, reverb: 0.2 }); },
    alarma() { for (let k = 0; k < 3; k++) { nota(880, 0.1, "sawtooth", 0.1, k * 0.14); nota(660, 0.1, "sawtooth", 0.1, k * 0.14 + 0.07); } },
    puerta() {
      // Fanfarria de "¡puerta abierta!": metales + acorde + campanas
      [392, 523, 659, 784].forEach((f, j) => voz(f, 0.2, { tipo: "sawtooth", vol: 0.1, filtro: 2200, cuando: j * 0.1, ataque: 0.02, reverb: 0.3 }));
      [523, 659, 784, 1047].forEach((f) => voz(f, 1.0, { tipo: "sawtooth", vol: 0.06, filtro: 2600, cuando: 0.45, ataque: 0.03, reverb: 0.5 }));
      campana(2093, 0.9, 0.12, 0.45); campana(2637, 0.9, 0.08, 0.55); soplo(0.5, 0.07, 2000, 8000, 0.4);
    },
    congelar() {
      // "Tiempo congelado": campanitas que bajan y un zumbido helado
      [2637, 2349, 2093, 1760, 1568, 1319, 1175, 1047].forEach((f, k) => nota(f, 0.25, "triangle", 0.1, k * 0.05));
      nota(330, 0.9, "sine", 0.12, 0.1, 0.5); ruido(0.4, 0.06, 0.05);
    },
    descongelar() { [1047, 1319, 1568].forEach((f, k) => nota(f, 0.12, "square", 0.08, k * 0.06)); },
    faah() {
      // "FAAAH": un grito que baja de tono con vibrato, filtrado para que suene a voz
      if (!ac || !activo) return;
      const t0 = ac.currentTime, o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(420, t0); o.frequency.linearRampToValueAtTime(470, t0 + 0.15); o.frequency.exponentialRampToValueAtTime(150, t0 + 1.1);
      lfo.frequency.value = 6; lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
      f.type = "bandpass"; f.frequency.setValueAtTime(1100, t0); f.frequency.exponentialRampToValueAtTime(600, t0 + 1.1); f.Q.value = 2.5;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.45, t0 + 0.06); g.gain.setValueAtTime(0.45, t0 + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15);
      o.connect(f); f.connect(g); g.connect(maestro); o.start(t0); lfo.start(t0); o.stop(t0 + 1.2); lfo.stop(t0 + 1.2);
      ruido(0.12, 0.12);
    },
    golpe() { ruido(0.16, 0.28); voz(150, 0.3, { vol: 0.45, desliz: 0.3, reverb: 0.15 }); },
    muerte() {
      // "Uoooo" de dibujos animados que se cae, y un "bonk" al final
      voz(520, 0.9, { tipo: "sawtooth", vol: 0.16, filtro: 1400, desliz: 0.25, ataque: 0.02, reverb: 0.3 });
      voz(530, 0.9, { tipo: "triangle", vol: 0.1, desliz: 0.26, ataque: 0.02 });
      voz(95, 0.25, { vol: 0.5, desliz: 0.5, cuando: 0.85, reverb: 0.1 }); ruido(0.08, 0.2, 0.85);
    },
    nivel() {
      // Fanfarria de nivel superado (unos 2 segundos)
      const m = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72], [1319, 0.96], [1568, 1.2]];
      m.forEach(([f, t]) => voz(f, 0.24, { tipo: "square", vol: 0.1, filtro: 3500, cuando: t, reverb: 0.25 }));
      campana(2093, 1.2, 0.14, 1.44); campana(3136, 1.0, 0.07, 1.5);
      [[262, 0], [392, 0.36], [523, 0.72], [523, 1.44]].forEach(([f, t]) => nota(f, 0.5, "triangle", 0.2, t));
      [0.36, 0.72, 1.08, 1.44].forEach((t) => ruido(0.05, 0.08, t));
    },
    finPartida() { [392, 349, 311, 262].forEach((f, k) => nota(f, 0.3, "square", 0.15, k * 0.25)); },
    nota,
  };
})();

const Musica = (() => {
  // Melodía de la partida: "The Streets of Cairo" (1895, dominio público), la misma
  // melodía en la que se basa la música de Oh Mummy. Notas sacadas de la partitura
  // tradicional, pasadas a La menor. Cada paso es una corchea; "-" alarga la nota anterior.
  // Melodía del menú: original, en La menor (16 pasos por compás).
  const N = { _: 0, E3: 165, G3: 196, A3: 220, B3: 247, C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, Gs4: 415, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880 };
  const cairo = [
    "A4","B4","C5","-","B4","B4","A4","-",  "A4","B4","C5","E5","B4","C5","A4","-",
    "A4","B4","C5","-","B4","-","A4","-",   "A4","B4","C5","E5","B4","C5","A4","-",
    "_","_","E5","E5","E5","F5","E5","D5",  "B4","C5","D5","D5","D5","E5","D5","C5",
    "A4","B4","C5","C5","C5","D5","C5","B4","A4","B4","C5","-","B4","B4","A4","-",
  ];
  // Acordes por compás (la melodía empieza dos corcheas antes del compás 1)
  const acordesCairo = [["A3","E4"],["A3","E4"],["A3","E4"],["A3","E4"],["E3","B3"],["D4","A4"],["A3","E4"],["A3","E4"]];
  const melodia = [
    "A4","_","C5","_","E5","_","D5","C5","B4","_","G4","_","A4","_","_","_",
    "A4","_","C5","_","E5","_","G5","E5","D5","_","B4","_","C5","_","_","_",
    "F4","_","A4","_","C5","_","A4","C5","E4","_","G4","_","B4","_","G4","_",
    "A4","C5","E5","A5","G5","E5","D5","B4","C5","_","B4","_","A4","_","_","_",
  ];
  const bajo = ["A3","A3","E4","A3", "C4","C4","G4","C4", "F4","F4","C5","F4", "E4","E4","B4","E4"];
  let reloj = null, paso = 0, siguiente = 0, tema = "juego";
  const TEMPO = { juego: 0.19, menu: 0.13 }; // segundos por paso

  function programar() {
    const ac = Sonido.ctx; if (!ac) return;
    const dt = TEMPO[tema] || 0.15;
    while (siguiente < ac.currentTime + 0.25) {
      const cuando = siguiente - ac.currentTime;
      if (tema === "juego") {
        const s = paso % cairo.length, m = cairo[s];
        if (m !== "_" && m !== "-") {
          let dur = 1; while (cairo[(s + dur) % cairo.length] === "-" && dur < 8) dur++;
          Sonido.nota(N[m], dt * (dur - 0.15), "square", 0.06, cuando);
        }
        const t16 = 12 + s * 2 - 16, compas = Math.floor(t16 / 16), pulso = ((t16 % 16) + 16) % 16;
        if (pulso % 4 === 0) {
          const ac2 = acordesCairo[((compas % 8) + 8) % 8], n = ac2[(pulso / 4) % 2];
          Sonido.nota(N[n] / 2, dt * 1.6, "triangle", 0.14, cuando);
        }
        if (pulso % 4 === 2) Sonido.nota(4000, 0.02, "square", 0.012, cuando);
      } else {
        const m = melodia[paso % melodia.length];
        if (m !== "_") Sonido.nota(N[m], dt * 1.6, "square", 0.055, cuando);
        if (paso % 4 === 0) Sonido.nota(N[bajo[Math.floor(paso / 4) % bajo.length]] / 2, dt * 3, "triangle", 0.13, cuando);
        if (paso % 4 === 2) Sonido.nota(4000, 0.02, "square", 0.012, cuando);
      }
      paso++; siguiente += dt;
    }
  }
  return {
    sonar(t = "juego") {
      if (t !== tema) { this.parar(); tema = t; paso = 0; }
      Sonido.iniciar(); const ac = Sonido.ctx;
      if (!ac || reloj) return;
      siguiente = ac.currentTime + 0.05; reloj = setInterval(programar, 60);
    },
    parar() { clearInterval(reloj); reloj = null; },
  };
})();
