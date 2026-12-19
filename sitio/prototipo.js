import { parametros } from "./esquema.js";
export const MENSAJES = { bien: "Consulta procesada con éxito. Verifique los datos.", repetido: "Datos ya registrados.", mal: "Consulta no fue procesada con éxito.", vacio: "Consulta no arrojó algún resultado." };
function convertir(campo, v) {
  if (v == null || v === "") throw new Error(`${campo.nombre} está vacío.`); const t = String(v).trim();
  if (campo.clase === "entero") { if (!/^-?\d+$/.test(t)) throw new Error(`${campo.nombre} debe ser un número entero.`); return Number(t); }
  if (campo.clase === "decimal") { if (!/^-?\d+(\.\d+)?$/.test(t)) throw new Error(`${campo.nombre} debe ser un número.`); return Number(t); }
  if (campo.clase === "fecha") { const d = new Date(t + "T00:00:00Z"); if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== t) throw new Error(`${campo.nombre} debe ser una fecha válida.`); return t; }
  if (campo.largo && t.length > campo.largo) throw new Error(`${campo.nombre} admite ${campo.largo} caracteres.`); return t;
}
/** Base de datos en memoria con llaves primarias y foráneas, que se actualizan en cascada como en los esquemas del trabajo. */
export function crearBase(e) {
  const tabla = (n) => e.tablas.find((t) => t.nombre === n), filas = Object.fromEntries(e.tablas.map((t) => [t.nombre, []])), serie = {};
  const igual = (a, b, ca, cb = ca) => ca.every((c, i) => a[c] === b[cb[i]]);
  const referida = (t, f) => t.foraneas.every((k) => k.campos.some((c) => f[c] == null) || (k.tabla === t.nombre && igual(f, f, k.campos, k.destino)) || filas[k.tabla].some((d) => igual(f, d, k.campos, k.destino)));
  const hijos = (n) => e.tablas.flatMap((t) => t.foraneas.filter((k) => k.tabla === n).map((k) => [t, k]));
  function insertar(n, valores) {
    const t = tabla(n), f = {}; for (const c of t.campos) { if (c.serial && valores[c.nombre] == null) { serie[n + c.nombre] = (serie[n + c.nombre] ?? 0) + 1; f[c.nombre] = serie[n + c.nombre]; } else if (c.nulo && valores[c.nombre] == null) f[c.nombre] = null; else { f[c.nombre] = convertir(c, valores[c.nombre]); if (c.serial) serie[n + c.nombre] = Math.max(serie[n + c.nombre] ?? 0, f[c.nombre]); } }
    if (t.llave.length && filas[n].some((x) => igual(x, f, t.llave))) return { ok: false, mensaje: MENSAJES.repetido };
    if (!referida(t, f)) return { ok: false, mensaje: `${MENSAJES.mal} Falta el registro al que hace referencia.` }; filas[n].push(f); return { ok: true, mensaje: MENSAJES.bien };
  }
  const comparar = { "=": (a, b) => a === b, "<>": (a, b) => a !== b, "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b };
  /** AND se evalúa antes que OR, como en SQL. */
  const cumple = (f, donde, v) => { if (!donde.length) return true; const g = [[]]; donde.forEach((d, i) => { if (i && d.union === "or") g.push([]); g.at(-1).push(f[d.campo] != null && comparar[d.operador](f[d.campo], v[i])); }); return g.some((x) => x.every(Boolean)); };
  function ejecutar(n, i, valores = []) {
    const t = tabla(n), campo = (c) => t.campos.find((x) => x.nombre === c), p = parametros(i); let v;
    try {
      v = p.map((x, k) => convertir(campo(x.campo), valores[k])); if (i.tipo === "INSERT") return insertar(n, Object.fromEntries(i.campos.map((c, k) => [c, v[k]])));
    } catch (error) { return { ok: false, mensaje: `${MENSAJES.mal} ${error.message}` }; }
    const base = p.filter((x) => x.en === "valor").length, son = filas[n].filter((f) => cumple(f, i.donde, v.slice(base)));
    if (i.tipo === "SELECT") return { ok: true, columnas: i.campos, filas: son.map((f) => i.campos.map((c) => f[c])), mensaje: son.length ? `${son.length} ${son.length === 1 ? "registro" : "registros"}.` : MENSAJES.vacio };
    const cuantos = `${son.length} ${son.length === 1 ? "registro" : "registros"}`;
    if (i.tipo === "DELETE") { if (son.some((f) => hijos(n).some(([h, k]) => filas[h.nombre].some((x) => igual(x, f, k.campos, k.destino) && !(h.nombre === n && son.includes(x)))))) return { ok: false, mensaje: `${MENSAJES.mal} Otra tabla usa ese registro.` }; filas[n] = filas[n].filter((f) => !son.includes(f)); return { ok: true, mensaje: `${MENSAJES.bien} ${cuantos}.` }; }
    const copia = structuredClone(filas), cambios = son.map((f) => [f, { ...f }]); for (const f of son) i.campos.forEach((c, k) => { f[c] = v[k]; });
    for (const [f, antes] of cambios) cascada(n, f, antes);
    const repite = t.llave.length && new Set(filas[n].map((f) => JSON.stringify(t.llave.map((c) => f[c])))).size < filas[n].length;
    if (repite || !son.every((f) => referida(t, f))) { Object.assign(filas, copia); return { ok: false, mensaje: repite ? MENSAJES.repetido : `${MENSAJES.mal} Falta el registro al que hace referencia.` }; }
    return { ok: true, mensaje: `${MENSAJES.bien} ${cuantos}.` };
  }
  function cascada(n, f, antes) { for (const [h, k] of hijos(n)) if (!igual(f, antes, k.destino)) for (const x of filas[h.nombre]) if (x !== f && igual(x, antes, k.campos, k.destino)) { const a = { ...x }; k.campos.forEach((c, j) => { x[c] = f[k.destino[j]]; }); cascada(h.nombre, x, a); } }
  for (const x of e.inserciones) { let r; try { r = insertar(x.tabla, x.valores); } catch (error) { throw new Error(`INSERT en ${x.tabla}: ${error.message}`); } if (!r.ok) throw new Error(`INSERT en ${x.tabla}: ${r.mensaje}`); }
  return { filas, ejecutar };
}
