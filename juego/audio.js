/* =========================================================
   SANGAER: FUGA HELADA · sonido y música
   Todo se genera en directo con Web Audio (sin archivos).
   La melodía es original, al estilo de los 8 bits.
   ========================================================= */
const Sonido = (() => {
  let ac = null, maestro = null, activo = true;
  try { activo = localStorage.getItem("fugaHelada.sonido") !== "0"; } catch {}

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
      try { localStorage.setItem("fugaHelada.sonido", activo ? "1" : "0"); } catch {}
      if (maestro) maestro.gain.value = activo ? 0.5 : 0;
      return activo;
    },
    paso() { const t = performance.now(); if (t - ultimoPaso < 110) return; ultimoPaso = t; ruido(0.03, 0.05); },
    pez() { nota(988, 0.07, "square", 0.12); nota(1319, 0.12, "square", 0.12, 0.07); },
    objeto() { [523, 659, 784, 1047].forEach((f, k) => nota(f, 0.12, "square", 0.13, k * 0.07)); },
    vacio() { nota(220, 0.12, "triangle", 0.2, 0, 0.6); },
    alarma() { for (let k = 0; k < 3; k++) { nota(880, 0.1, "sawtooth", 0.1, k * 0.14); nota(660, 0.1, "sawtooth", 0.1, k * 0.14 + 0.07); } },
    puerta() { [392, 523, 659, 784, 1047, 1319].forEach((f, k) => nota(f, 0.16, "triangle", 0.22, k * 0.06)); },
    golpe() { ruido(0.18, 0.3); nota(180, 0.25, "square", 0.2, 0, 0.3); },
    muerte() { nota(660, 0.6, "square", 0.18, 0, 0.15); ruido(0.3, 0.2, 0.05); },
    nivel() { [523, 659, 784, 659, 784, 1047].forEach((f, k) => nota(f, 0.18, "square", 0.14, k * 0.11)); nota(262, 0.7, "triangle", 0.2, 0); },
    finPartida() { [392, 349, 311, 262].forEach((f, k) => nota(f, 0.3, "square", 0.15, k * 0.25)); },
    nota,
  };
})();

const Musica = (() => {
  // Melodía original en La menor (16 pasos por compás, 4 compases)
  const N = { _: 0, A3: 220, C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, G5: 784, A5: 880 };
  const melodia = [
    "A4","_","C5","_","E5","_","D5","C5","B4","_","G4","_","A4","_","_","_",
    "A4","_","C5","_","E5","_","G5","E5","D5","_","B4","_","C5","_","_","_",
    "F4","_","A4","_","C5","_","A4","C5","E4","_","G4","_","B4","_","G4","_",
    "A4","C5","E5","A5","G5","E5","D5","B4","C5","_","B4","_","A4","_","_","_",
  ];
  const bajo = ["A3","A3","E4","A3", "C4","C4","G4","C4", "F4","F4","C5","F4", "E4","E4","B4","E4"];
  let reloj = null, paso = 0, siguiente = 0;
  const TEMPO = 0.13; // segundos por paso

  function programar() {
    const ac = Sonido.ctx; if (!ac) return;
    while (siguiente < ac.currentTime + 0.25) {
      const cuando = siguiente - ac.currentTime;
      const m = melodia[paso % melodia.length];
      if (m !== "_") Sonido.nota(N[m], TEMPO * 1.6, "square", 0.05, cuando);
      if (paso % 4 === 0) Sonido.nota(N[bajo[Math.floor(paso / 4) % bajo.length]] / 2, TEMPO * 3, "triangle", 0.13, cuando);
      if (paso % 4 === 2) Sonido.nota(4000, 0.02, "square", 0.012, cuando);
      paso++; siguiente += TEMPO;
    }
  }
  return {
    sonar() {
      Sonido.iniciar(); const ac = Sonido.ctx;
      if (!ac || reloj) return;
      siguiente = ac.currentTime + 0.05; reloj = setInterval(programar, 60);
    },
    parar() { clearInterval(reloj); reloj = null; },
  };
})();
