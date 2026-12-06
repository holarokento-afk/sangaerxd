/* =========================================================
   SANGAER: FUGA HELADA · RANKING ONLINE
   Las puntuaciones se guardan en Supabase (base de datos gratuita).
   La clave de abajo es pública a propósito: solo permite LEER el
   ranking y AÑADIR puntuaciones. Borrar o cambiar solo se puede
   desde el panel de Supabase.
   ========================================================= */
const Ranking = (() => {
  const URL_BASE = "https://bfqdumxytkprkmlyoida.supabase.co/rest/v1/puntuaciones";
  const CLAVE = "sb_publishable_8mm550csC1JrbHNgOgKUEA_x3XpReRd";
  const cabeceras = { apikey: CLAVE, Authorization: `Bearer ${CLAVE}`, "Content-Type": "application/json" };

  // Palabras que no se pueden usar en el nombre (se comprueban sin tildes y en minúsculas)
  const PROHIBIDAS = ["puta", "puto", "mierda", "joder", "polla", "coño", "follar", "cabron", "gilipollas", "imbecil", "subnormal",
    "maricon", "zorra", "nazi", "hitler", "fuck", "shit", "bitch", "porn"];

  function limpiar(nombre) {
    return String(nombre || "").replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 _.\-]/g, "").replace(/\s+/g, " ").trim().slice(0, 12);
  }
  function nombreValido(nombre) {
    const n = limpiar(nombre);
    if (n.length < 2) return "El nombre tiene que tener al menos 2 letras";
    const plano = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "")
      .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
    if (PROHIBIDAS.some((p) => plano.includes(p.normalize("NFD").replace(/[̀-ͯ]/g, "")))) return "Ese nombre no está permitido";
    return "";
  }

  async function top(n = 10) {
    const r = await fetch(`${URL_BASE}?select=nombre,puntos,nivel,creado&order=puntos.desc,creado.asc&limit=${n}`, { headers: cabeceras });
    if (!r.ok) throw new Error("No se pudo cargar el ranking");
    return r.json();
  }
  async function puesto(puntos) {
    const r = await fetch(`${URL_BASE}?select=id&puntos=gt.${Math.floor(puntos)}`, { headers: { ...cabeceras, Prefer: "count=exact", Range: "0-0" } });
    const total = +(r.headers.get("content-range") || "").split("/")[1];
    return Number.isFinite(total) ? total + 1 : null;
  }
  async function guardar(nombre, puntos, nivel) {
    const fallo = nombreValido(nombre);
    if (fallo) throw new Error(fallo);
    const r = await fetch(URL_BASE, {
      method: "POST", headers: { ...cabeceras, Prefer: "return=minimal" },
      body: JSON.stringify({ nombre: limpiar(nombre), puntos: Math.floor(puntos), nivel: Math.floor(nivel) }),
    });
    if (!r.ok) throw new Error("No se pudo guardar. Prueba otra vez en un momento");
    return puesto(puntos);
  }
  return { top, guardar, limpiar, nombreValido };
})();
