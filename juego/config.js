/* =========================================================
   SANGAER: FUGA HELADA · AJUSTES DEL JUEGO
   Cambia aquí lo que quieras: nombre, vidas, velocidades,
   qué sale de los bloques, puntos... No hace falta tocar
   nada más para personalizar el juego.
   ========================================================= */
const AJUSTES = {
  nombre: "SANGAER: Fuga Helada",

  // --- Partida ---
  vidas: 5,
  nivelesPorGlaciar: 5,

  // --- Tablero (bloques de hielo) ---
  bloquesAncho: 4,      // columnas de bloques
  bloquesAlto: 5,       // filas de bloques
  anchoBloque: 3,       // casillas de ancho de cada bloque
  altoBloque: 2,        // casillas de alto de cada bloque

  // --- Qué hay dentro de los bloques (el resto salen vacíos) ---
  contenido: {
    llave: 1,          // hace falta para abrir la salida
    huevo: 1,          // el logo de SANGAER: también hace falta
    bolaNieve: 1,      // te deja eliminar a un enemigo al chocar
    enemigo: 1,        // un enemigo dormido que se despierta
    meme: 10,          // memes al azar (ver lista de abajo) = puntos
  },

  // --- Banco de memes (salen al azar en los bloques) ---
  //   icono: un emoji (opcional) · texto: lo que pone · rareza: comun, raro, epico o legendario
  //   Los puntos salen de la rareza (ver "puntosMeme"). Puedes añadir, quitar o cambiar los que quieras.
  memes: [
    { icono: "🧠", texto: "BRAINROT", rareza: "comun" },
    { icono: "🦈", texto: "TRALALERO", rareza: "comun" },
    { icono: "🤡", texto: "PAYASO", rareza: "comun" },
    { icono: "", texto: "LOL", rareza: "comun" },
    { icono: "", texto: "OMG", rareza: "comun" },
    { icono: "", texto: "BRUH", rareza: "comun" },
    { icono: "😳", texto: "¿QUÉ?", rareza: "comun" },
    { icono: "🐊", texto: "BOMBARDIRO", rareza: "comun" },
    { icono: "🗿", texto: "MOAI", rareza: "raro" },
    { icono: "🥁", texto: "TUNG TUNG SAHUR", rareza: "raro" },
    { icono: "", texto: "GG", rareza: "raro" },
    { icono: "", texto: "F", rareza: "raro" },
    { icono: "", texto: "NOOB", rareza: "raro" },
    { icono: "", texto: "EZ", rareza: "raro" },
    { icono: "🤖", texto: "NPC", rareza: "raro" },
    { icono: "", texto: "POV", rareza: "raro" },
    { icono: "🤷", texto: "SIX SEVEN", rareza: "raro", siempre: true }, // se turna con FAAH: un nivel uno, el siguiente el otro
    { icono: "🐺", texto: "SIGMA", rareza: "epico" },
    { icono: "✨", texto: "+1000 AURA", rareza: "epico" },
    { icono: "😏", texto: "RIZZ", rareza: "epico" },
    { icono: "🔥", texto: "ON FIRE", rareza: "epico" },
    { icono: "👑", texto: "REY", rareza: "epico" },
    { icono: "☕", texto: "BALLERINA CAPPUCCINA", rareza: "epico" },
    { icono: "😩", texto: "FAAH", rareza: "epico", especial: true, siempre: true }, // se turna con SIX SEVEN, con efecto especial
    { icono: "", texto: "XD", rareza: "legendario" },
  ],
  puntosMeme: { comun: 100, raro: 250, epico: 500, legendario: 1000 },
  // Probabilidad de cada rareza (cuanto más alto, más sale)
  probMeme: { comun: 6, raro: 3, epico: 1.5, legendario: 0.5 },

  // --- Puntos ---
  puntos: { pez: 100, huevo: 500, llave: 200, enemigo: 300, nivel: 1000 },

  // --- Velocidades (casillas por segundo) ---
  velocidadPinguino: 4.6,
  velocidadEnemigoBase: 2.4,
  relojDesdeNivel: 3,         // desde este nivel, una caja tiene el reloj que congela el tiempo
  segundosCongelado: 5,       // cuánto dura el tiempo congelado
  subidaPorNivel: 0.09,       // cuánto más rápidos van los enemigos en cada nivel
  velocidadEnemigoMax: 3.6,
  relojesDesdeNivel5: 2,      // desde el nivel 5 hay 2 relojes
  vidaExtraCada: 2,           // una vida extra cada 2 niveles superados
  bonusCada: 3,               // después de cada 3 niveles, nivel bonus sin bichos
  segundosBonus: 20,
  atajosPorNivel: 3,          // bloques al azar que se convierten en túnel al rodearlos
  velocidadCongelado: 1.5,    // con el tiempo congelado, el pingüino va más rápido
  velocidadBonus: 2.2,        // en el bonus el pingüino va a más del doble de velocidad
  monedasBonus: 40,           // monedas repartidas por los pasillos al empezar el bonus
  monedasPinata: 5,           // monedas que lanza cada piñata del bonus
  puntosPinata: 100,
  segundosIman: 3,
  radioIman: 5,               // casillas alrededor del pingüino que alcanza el imán
  puntosMoneda: 50,
  puntosTodasMonedas: 500,

  // --- GIFs de GIPHY (solo aptos para todos los públicos: rating "g") ---
  giphyClave: "9tS39RV3Qw7rzIyngp2jWtPELTuHdQku",
  giphyBusquedas: ["dance party", "happy dance", "celebration", "funny animals", "penguin", "cat dance", "dog dance", "victory", "party time", "excited"],
  segundosGif: 1.6,

  // --- Enemigos al empezar cada nivel ---
  // hasta el nivel 4, uno más por nivel; después uno más cada 2 niveles (máximo 5)
  enemigosAlEmpezar: (nivel) => (nivel <= 4 ? Math.max(2, nivel) : nivel <= 6 ? nivel - 1 : 6),

  // --- Tipos de enemigo (aparecen según el glaciar) ---
  //   persigue: probabilidad de ir a por ti en cada cruce (0 a 1)
  //   velocidad: multiplicador de su velocidad
  //   listo: true = busca el camino más corto hacia ti
  enemigos: {
    //   desdeNivel: a partir de qué nivel puede salir · soloCaja: solo sale de dentro de un bloque
    morsacho:  { nombre: "Morsacho",      desdeNivel: 1, persigue: 0.55, velocidad: 0.95, listo: false },
    kraken:    { nombre: "Kraken Jr.",    desdeNivel: 2, persigue: 0.45, velocidad: 1.0,  listo: false, turbo: 1.4 },
    ninja:     { nombre: "Foca Ninja",    desdeNivel: 3, persigue: 0.85, velocidad: 1.05, listo: true },
    yeti:      { nombre: "Mini Yeti",     desdeNivel: 1, persigue: 0.7,  velocidad: 1.1,  listo: false, soloCaja: true },
  },

  // --- Mundos: cada nivel tiene sus colores (van rotando: 1º, 2º, 3º... y vuelta a empezar) ---
  //   cielo: decoración de arriba ("aurora", "sol", "estrellas", "cristales" o null)
  mundos: [
    { nombre: "Glaciar", cielo: null, fondo: "#0D2340", muro: ["#1D4A75", "#2D6B9E"],
      nieve: "#F2FAFF", nieveSombra: "#D6ECF7", huella: "#8FB3CC", hielo: "#A8E4FA", hieloClaro: "#E2F7FF", hieloOscuro: "#5BB6DE", abierto: "#123459" },
    { nombre: "Aurora boreal", cielo: "aurora", fondo: "#150D33", muro: ["#160F3E", "#30226B"],
      nieve: "#F0F8F4", nieveSombra: "#D2EBE1", huella: "#7FAE9E", hielo: "#9BF0CF", hieloClaro: "#DDFBEF", hieloOscuro: "#3DBF97", abierto: "#1E2350" },
    { nombre: "Atardecer polar", cielo: "sol", fondo: "#2A1236", muro: ["#5C2350", "#D9665A"],
      nieve: "#FFF5EE", nieveSombra: "#F7DECF", huella: "#D49A86", hielo: "#FFC9AD", hieloClaro: "#FFEDE2", hieloOscuro: "#EE8468", abierto: "#4A1E3C" },
    { nombre: "Noche estrellada", cielo: "estrellas", fondo: "#070B1F", muro: ["#070C26", "#1A2760"],
      nieve: "#E1E8F7", nieveSombra: "#C6D1E9", huella: "#7D8BB0", hielo: "#9DB4F5", hieloClaro: "#D9E2FC", hieloOscuro: "#5470D0", abierto: "#0E1638" },
    { nombre: "Cueva de cristal", cielo: "cristales", fondo: "#062A2E", muro: ["#08343A", "#13666F"],
      nieve: "#ECFBFA", nieveSombra: "#CBEFEC", huella: "#6FB5B0", hielo: "#86ECE7", hieloClaro: "#D8FBF9", hieloOscuro: "#22B3AC", abierto: "#0B3A3F" },
  ],
  // Mundos de Navidad: salen del 1 de diciembre al 7 de enero (niveles 1 y 4 de cada vuelta)
  mundosNavidad: [
    { nombre: "Polo Norte", cielo: "guirnalda", navidad: true, fondo: "#2E0A12", muro: ["#4A0F1C", "#1E5634"],
      nieve: "#FFF8F5", nieveSombra: "#F2DEDE", huella: "#C99191", hielo: "#9FE6B8", hieloClaro: "#E3FAEC", hieloOscuro: "#3FAE6E", abierto: "#3A1018" },
    { nombre: "Noche de Navidad", cielo: "estrella", navidad: true, fondo: "#080E2C", muro: ["#0A1238", "#24326F"],
      nieve: "#EEF2FF", nieveSombra: "#D3DBF2", huella: "#8C97BD", hielo: "#F5D98A", hieloClaro: "#FFF4D6", hieloOscuro: "#D4A63A", abierto: "#121A44" },
  ],

  // --- Colores ---
  colores: {
    fondo: "#0D2340", nieve: "#F2FAFF", nieveSombra: "#D6ECF7", huella: "#8FB3CC",
    hielo: "#A8E4FA", hieloClaro: "#E2F7FF", hieloOscuro: "#5BB6DE", tinta: "#1B1038",
    abierto: "#123459", muro: ["#1D4A75", "#2D6B9E"], cielo: null,
    naranja: "#FF8A1F", amarillo: "#FFD23F", rosa: "#FF4FA3",
  },
};
