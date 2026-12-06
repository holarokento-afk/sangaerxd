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
    pez: 10,           // peces dorados = puntos
  },

  // --- Puntos ---
  puntos: { pez: 100, huevo: 500, llave: 200, enemigo: 300, nivel: 1000 },

  // --- Velocidades (casillas por segundo) ---
  velocidadPinguino: 4.6,
  velocidadEnemigoBase: 2.4,
  subidaPorNivel: 0.18,       // cuánto más rápidos van los enemigos en cada nivel
  velocidadEnemigoMax: 4.3,

  // --- Enemigos al empezar cada nivel ---
  enemigosAlEmpezar: (nivel) => Math.min(nivel, 6),   // uno más en cada nivel (máximo 6)

  // --- Tipos de enemigo (aparecen según el glaciar) ---
  //   persigue: probabilidad de ir a por ti en cada cruce (0 a 1)
  //   velocidad: multiplicador de su velocidad
  //   listo: true = busca el camino más corto hacia ti
  enemigos: {
    morsacho:  { nombre: "Morsacho",   desdeGlaciar: 1, persigue: 0.55, velocidad: 0.95, listo: false },
    kraken:    { nombre: "Kraken Jr.", desdeGlaciar: 2, persigue: 0.45, velocidad: 1.0,  listo: false, turbo: 1.4 },
    ninja:     { nombre: "Foca Ninja", desdeGlaciar: 3, persigue: 0.85, velocidad: 1.05, listo: true },
  },

  // --- Colores ---
  colores: {
    fondo: "#0D2340", nieve: "#F2FAFF", nieveSombra: "#D6ECF7", huella: "#8FB3CC",
    hielo: "#A8E4FA", hieloClaro: "#E2F7FF", hieloOscuro: "#5BB6DE", tinta: "#1B1038",
    naranja: "#FF8A1F", amarillo: "#FFD23F", rosa: "#FF4FA3",
  },
};
