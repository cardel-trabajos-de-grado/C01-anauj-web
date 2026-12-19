/** Lee CREATE TABLE e INSERT de PostgreSQL. Los errores salen como Error con el motivo. */
const ID = /^[a-z_][a-z0-9_]*$/;
function sinComentarios(t) { let s = "", c = false; for (let i = 0; i < t.length; i++) { if (t[i] === "'") c = !c; if (!c && t.startsWith("/*", i)) { const fin = t.indexOf("*/", i + 2); i = fin < 0 ? t.length : fin + 1; s += " "; continue; } if (!c && t.startsWith("--", i)) { while (i < t.length && t[i] !== "\n") i++; s += "\n"; continue; } s += t[i]; } return s; }
/** Parte por un separador fuera de paréntesis y de comillas. */
export function partir(t, sep) { const l = []; let n = 0, c = false, a = ""; for (const x of t) { if (x === "'") c = !c; if (!c && x === "(") n++; if (!c && x === ")") n--; if (x === sep && !c && !n) { l.push(a.trim()); a = ""; } else a += x; } if (a.trim()) l.push(a.trim()); return l; }
const tabla = (n) => n.toLowerCase().split(".").at(-1), lista = (t) => t.split(",").map((x) => x.trim().toLowerCase());
export const clase = (tipo) => (/^(small|big)?(int|serial)|^integer|^serial/.test(tipo) ? "entero" : /^(real|double|numeric|decimal|float)/.test(tipo) ? "decimal" : /^date/.test(tipo) ? "fecha" : "texto");

export function leerEsquema(sql) {
  const e = { nombre: "public", tablas: [] }, sentencias = partir(sinComentarios(sql), ";"), insertar = [];
  for (const s of sentencias) {
    let m;
    if ((m = s.match(/^create\s+schema\s+(?:if\s+not\s+exists\s+)?([a-z_]\w*)$/i))) e.nombre = m[1].toLowerCase();
    else if ((m = s.match(/^create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.]+)\s*\(([\s\S]*)\)$/i))) e.tablas.push(leerTabla(m[1], m[2], e));
    else if (/^insert\s+into/i.test(s)) insertar.push(s);
    else throw new Error(`No se reconoce esta instrucción: ${s.slice(0, 60)}`);
  }
  if (!e.tablas.length) throw new Error("El esquema no tiene ninguna tabla.");
  for (const t of e.tablas) for (const f of t.foraneas) { const d = e.tablas.find((x) => x.nombre === f.tabla); if (!d) throw new Error(`La tabla ${t.nombre} hace referencia a ${f.tabla}, que no existe.`); if (!f.destino.length) f.destino = d.llave; if (f.destino.length !== f.campos.length) throw new Error(`La llave foránea de ${t.nombre} hacia ${f.tabla} no tiene los mismos campos.`); }
  e.inserciones = insertar.flatMap((s) => leerInsert(s, e)); return e;
}
function leerTabla(nombre, cuerpo, e) {
  const t = { nombre: tabla(nombre), campos: [], llave: [], foraneas: [] };
  if (!ID.test(t.nombre)) throw new Error(`El nombre de tabla ${nombre} no es válido.`); if (e.tablas.some((x) => x.nombre === t.nombre)) throw new Error(`La tabla ${t.nombre} aparece dos veces.`);
  for (const parte of partir(cuerpo, ",")) {
    let m; const p = parte.replace(/^constraint\s+[a-z_]\w*\s+/i, "");
    if ((m = p.match(/^primary\s+key\s*\(([^)]*)\)/i))) { t.llave = lista(m[1]); continue; }
    if ((m = p.match(/^foreign\s+key\s*\(([^)]*)\)\s*references\s+([\w.]+)\s*(?:\(([^)]*)\))?/i))) { t.foraneas.push({ campos: lista(m[1]), tabla: tabla(m[2]), destino: m[3] ? lista(m[3]) : [] }); continue; }
    if (/^(check|unique)\b/i.test(p)) continue;
    m = p.match(/^([a-z_]\w*)\s+(character\s+varying|double\s+precision|[a-z]+)\s*(?:\(\s*(\d+)[^)]*\))?\s*([\s\S]*)$/i); if (!m) throw new Error(`No se entiende este campo de ${t.nombre}: ${p.slice(0, 50)}`);
    const campo = { nombre: m[1].toLowerCase(), tipo: m[2].toLowerCase().replace(/\s+/g, " "), largo: m[3] ? +m[3] : null }; campo.clase = clase(campo.tipo); campo.serial = /serial/.test(campo.tipo);
    if (t.campos.some((c) => c.nombre === campo.nombre)) throw new Error(`El campo ${campo.nombre} aparece dos veces en ${t.nombre}.`);
    t.campos.push(campo); const resto = m[4]; campo.nulo = !campo.serial && !/not\s+null/i.test(resto); if (/primary\s+key/i.test(resto)) t.llave = [campo.nombre];
    const r = resto.match(/references\s+([\w.]+)\s*(?:\(([^)]*)\))?/i); if (r) t.foraneas.push({ campos: [campo.nombre], tabla: tabla(r[1]), destino: r[2] ? lista(r[2]) : [] });
  }
  if (!t.campos.length) throw new Error(`La tabla ${t.nombre} no tiene campos.`);
  for (const c of t.campos) if (t.llave.includes(c.nombre)) c.nulo = false;
  for (const c of [...t.llave, ...t.foraneas.flatMap((f) => f.campos)]) if (!t.campos.some((x) => x.nombre === c)) throw new Error(`La tabla ${t.nombre} usa el campo ${c}, que no existe.`);
  return t;
}
const literal = (x) => (/^null$/i.test(x) ? null : /^'[\s\S]*'$/.test(x) ? x.slice(1, -1).replaceAll("''", "'") : x);
function leerInsert(s, e) {
  const m = s.match(/^insert\s+into\s+([\w.]+)\s*(?:\(([^)]*)\))?\s*values\s*([\s\S]*)$/i); if (!m) throw new Error(`No se entiende este INSERT: ${s.slice(0, 60)}`);
  const t = e.tablas.find((x) => x.nombre === tabla(m[1])); if (!t) throw new Error(`Hay un INSERT en ${m[1]}, que no existe.`); const campos = m[2] ? lista(m[2]) : t.campos.map((c) => c.nombre);
  return partir(m[3], ",").map((g) => { const v = partir(g.replace(/^\(|\)$/g, ""), ",").map(literal); if (v.length !== campos.length) throw new Error(`Un INSERT en ${t.nombre} trae ${v.length} valores para ${campos.length} campos.`); return { tabla: t.nombre, valores: Object.fromEntries(campos.map((c, i) => [c, v[i]])) }; });
}

/** Cuatro instrucciones por tabla: consultar todo, insertar, y actualizar y borrar por la llave. */
export function configuracionInicial(e) {
  return Object.fromEntries(e.tablas.map((t) => {
    const todos = t.campos.map((c) => c.nombre), donde = t.llave.map((campo) => ({ campo, operador: "=", union: "and" })), fijos = t.campos.filter((c) => !t.llave.includes(c.nombre)).map((c) => c.nombre), i = [{ tipo: "SELECT", nombre: `select-all-${t.nombre}`, campos: todos, donde: [] }, { tipo: "INSERT", nombre: `insert-${t.nombre}`, campos: t.campos.filter((c) => !c.serial).map((c) => c.nombre), donde: [] }];
    if (donde.length) { if (fijos.length) i.push({ tipo: "UPDATE", nombre: `update-${t.nombre}`, campos: fijos, donde }); i.push({ tipo: "DELETE", nombre: `delete-${t.nombre}`, campos: [], donde }); }
    return [t.nombre, i];
  }));
}
/** Parámetros de una instrucción, en el orden de $1, $2, … */
export const parametros = (i) => [...(i.tipo === "SELECT" ? [] : i.campos.map((campo) => ({ campo, en: "valor" }))), ...i.donde.map((d, n) => ({ campo: d.campo, en: "condicion", n }))];
export function sql(e, t, i) {
  const n = i.tipo === "SELECT" || i.tipo === "DELETE" ? 0 : i.campos.length, q = `${e.nombre}.${t.nombre}`, w = i.donde.length ? " WHERE " + i.donde.map((d, k) => `${k ? ` ${d.union.toUpperCase()} ` : ""}${d.campo} ${d.operador} $${n + k + 1}`).join("") : "";
  return { SELECT: `SELECT ${i.campos.join(", ")} FROM ${q}${w}`, INSERT: !i.campos.length ? `INSERT INTO ${q} DEFAULT VALUES` : `INSERT INTO ${q} (${i.campos.join(", ")}) VALUES (${i.campos.map((_, k) => `$${k + 1}`).join(", ")})`, UPDATE: `UPDATE ${q} SET ${i.campos.map((c, k) => `${c} = $${k + 1}`).join(", ")}${w}`, DELETE: `DELETE FROM ${q}${w}` }[i.tipo];
}
