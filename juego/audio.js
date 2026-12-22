/* =========================================================
   SANGAER: FUGA HELADA · sonido y música
   Todo se genera en directo con Web Audio (sin archivos).
   Música de partida: "The Streets of Cairo" (dominio público).
   ========================================================= */
const Sonido = (() => {
  let ac = null, maestro = null, activo = true;
  // Sonido activado por defecto (la clave nueva ignora preferencias guardadas de versiones antiguas)
  try { activo = localStorage.getItem("fugaHelada.sonido2") !== "0"; localStorage.removeItem("fugaHelada.sonido"); } catch {}

  function iniciar() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); maestro = ac.createGain(); maestro.gain.value = activo ? 0.5 : 0; maestro.connect(ac.destination);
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
    crack() { ruido(0.09, 0.32); nota(1800, 0.06, "square", 0.08, 0, 0.4); nota(900, 0.08, "square", 0.06, 0.03, 0.5); },
    llave() { [1047, 1319, 1568, 2093].forEach((f, k) => nota(f, 0.14, "square", 0.12, k * 0.06)); nota(2637, 0.3, "triangle", 0.1, 0.24); },
    ting() { nota(2093, 0.12, "triangle", 0.14); nota(3136, 0.2, "triangle", 0.08, 0.05); },
    moneda(combo = 1) { const k = Math.pow(2, Math.min(combo - 1, 12) / 12); nota(1319 * k, 0.05, "square", 0.1); nota(1976 * k, 0.12, "square", 0.1, 0.05); },
    pinata() { ruido(0.12, 0.35); [784, 988, 1175, 1568].forEach((f, i) => nota(f, 0.1, "square", 0.1, 0.05 + i * 0.05)); },
    iman() { nota(220, 0.5, "sawtooth", 0.08, 0, 4); nota(330, 0.5, "triangle", 0.08, 0.05, 3); },
    pez() { nota(988, 0.07, "square", 0.12); nota(1319, 0.12, "square", 0.12, 0.07); },
    objeto() { [523, 659, 784, 1047].forEach((f, k) => nota(f, 0.12, "square", 0.13, k * 0.07)); },
    vacio() { nota(220, 0.12, "triangle", 0.2, 0, 0.6); },
    alarma() { for (let k = 0; k < 3; k++) { nota(880, 0.1, "sawtooth", 0.1, k * 0.14); nota(660, 0.1, "sawtooth", 0.1, k * 0.14 + 0.07); } },
    puerta() {
      [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, k) => nota(f, 0.18, "square", 0.12, k * 0.07));
      [523, 659, 784].forEach((f) => nota(f, 0.6, "triangle", 0.12, 0.5));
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
    golpe() { ruido(0.18, 0.3); nota(180, 0.25, "square", 0.2, 0, 0.3); },
    muerte() { nota(660, 0.6, "square", 0.18, 0, 0.15); ruido(0.3, 0.2, 0.05); },
    nivel() {
      // Fanfarria de nivel superado (unos 2 segundos)
      const m = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72], [1319, 0.96], [1568, 1.2]];
      m.forEach(([f, t]) => nota(f, 0.22, "square", 0.13, t));
      nota(2093, 0.8, "square", 0.1, 1.44);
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
