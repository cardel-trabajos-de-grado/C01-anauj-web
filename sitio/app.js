import { $, crear, boton, enfocar, vistas } from "./comun.js";
import { EJEMPLOS } from "./esquemas.js"; import { configuracionInicial, leerEsquema, parametros, sql } from "./esquema.js"; import { crearBase } from "./prototipo.js"; import { generar } from "./generador.js";
let e, conf, base, archivos;
const TIPOS = { entero: "number", decimal: "number", fecha: "date", texto: "text" };
const opciones = (s, l) => s.replaceChildren(...l.map((x) => new Option(x, x)));
for (const n of Object.keys(EJEMPLOS)) $("ejemplo").append(new Option(n, n));
const tablaDe = (id) => e.tablas.find((t) => t.nombre === $(id).value);

function leer() {
  try { const nuevo = leerEsquema($("sql").value), b = crearBase(nuevo); e = nuevo; base = b; conf = configuracionInicial(e); }
  catch (error) { $("lectura").textContent = error.message; return false; }
  $("lectura").textContent = `Esquema ${e.nombre}: ${e.tablas.length} tablas y ${e.inserciones.length} registros.`;
  $("tablas").replaceChildren(...e.tablas.map((t) => crear("div", { className: "caja" }, crear("h3", {}, t.nombre), crear("ul", {}, ...t.campos.map((c) => { const f = t.foraneas.find((k) => k.campos.includes(c.nombre)); return crear("li", {}, crear("code", {}, c.nombre), ` ${c.tipo}${c.largo ? `(${c.largo})` : ""}`, t.llave.includes(c.nombre) ? crear("strong", {}, " llave") : "", f ? crear("span", { className: "suave" }, ` de ${f.tabla}`) : ""); })))));
  for (const s of ["c-tabla", "p-tabla"]) opciones($(s), e.tablas.map((t) => t.nombre)); formulario(); configuracion(); codigo(); prototipo(); return true;
}
$("ejemplo").onchange = () => { $("sql").value = EJEMPLOS[$("ejemplo").value]; leer(); }; $("leer").onclick = leer;

function configuracion() {
  const t = tablaDe("c-tabla");
  $("instrucciones").replaceChildren(...conf[t.nombre].map((i) => { const q = boton("Quitar", () => { conf[t.nombre] = conf[t.nombre].filter((x) => x !== i); cambio(`Se quitó ${i.nombre}.`); enfocar($("c-aviso")); }); q.setAttribute("aria-label", `Quitar ${i.nombre}`); return crear("li", { className: "caja" }, crear("div", { className: "fila entre" }, crear("strong", {}, i.nombre), q), crear("pre", {}, sql(e, t, i))); }));
}
const cambio = (m) => { $("c-aviso").textContent = m; configuracion(); codigo(); prototipo(); };
function condicion() {
  const t = tablaDe("c-tabla"), f = crear("div", { className: "fila cond" }), union = crear("select", {}, new Option("and", "and"), new Option("or", "or")), campo = crear("select", {}, ...t.campos.map((c) => new Option(c.nombre, c.nombre))), op = crear("select", {}, ...["=", "<>", "<", ">", "<=", ">="].map((o) => new Option(o, o)));
  union.setAttribute("aria-label", "Unión con la condición anterior"); campo.setAttribute("aria-label", "Campo de la condición"); op.setAttribute("aria-label", "Operador"); union.hidden = !$("condiciones").children.length;
  f.append(union, campo, op, boton("Quitar condición", () => { f.remove(); const p = $("condiciones").firstElementChild?.firstElementChild; if (p) p.hidden = true; $("mas-cond").focus(); })); $("condiciones").append(f);
}
function formulario() {
  const t = tablaDe("c-tabla"), tipo = $("c-tipo").value, obliga = tipo === "INSERT";
  $("c-campos").hidden = tipo === "DELETE"; $("c-donde").hidden = tipo === "INSERT"; $("condiciones").replaceChildren(); if (tipo === "UPDATE" || tipo === "DELETE") condicion();
  $("campos").replaceChildren(...t.campos.filter((c) => !(obliga && c.serial)).map((c) => crear("label", { className: "ficha" }, crear("input", { type: "checkbox", value: c.nombre, checked: tipo !== "UPDATE" || !t.llave.includes(c.nombre), disabled: obliga }), c.nombre)));
  $("c-nombre").value = `${tipo.toLowerCase()}-${t.nombre}-2`;
}
$("c-tabla").onchange = () => { formulario(); configuracion(); }; $("c-tipo").onchange = formulario; $("mas-cond").onclick = condicion;
$("nueva").onsubmit = (ev) => {
  ev.preventDefault(); const t = tablaDe("c-tabla"), tipo = $("c-tipo").value, nombre = $("c-nombre").value.trim().toLowerCase();
  const i = { tipo, nombre, campos: tipo === "DELETE" ? [] : [...$("campos").querySelectorAll("input:checked")].map((x) => x.value), donde: tipo === "INSERT" ? [] : [...$("condiciones").children].map((f) => { const [union, campo, operador] = [...f.querySelectorAll("select")].map((s) => s.value); return { union, campo, operador }; }) };
  const error = !/^[a-z][a-z0-9-]*$/.test(nombre) ? "El nombre lleva letras sin tilde, números y guiones." : Object.values(conf).flat().some((x) => x.nombre === nombre) ? "Ya hay una instrucción con ese nombre." : tipo !== "DELETE" && !i.campos.length ? "Escoja al menos un campo." : (tipo === "UPDATE" || tipo === "DELETE") && !i.donde.length ? "Agregue al menos una condición, para no tocar toda la tabla." : "";
  if (error) { $("c-aviso").textContent = error; return; } conf[t.nombre].push(i); cambio(`Se agregó ${nombre}.`);
};

function codigo() { archivos = generar(e, conf); const antes = $("archivo").selectedIndex; opciones($("archivo"), Object.keys(archivos)); $("archivo").selectedIndex = Math.max(0, antes); verCodigo(); $("orden").textContent = `createdb codegen\npsql codegen < esquema.sql\nPGPASSWORD=su_clave racket ${e.nombre}-app.rkt`; }
const verCodigo = () => { $("codigo").textContent = archivos[$("archivo").value]; }; $("archivo").onchange = verCodigo;
function bajar(nombre, texto) { const a = crear("a", { href: URL.createObjectURL(new Blob([texto], { type: "text/plain" })), download: nombre }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
$("bajar").onclick = () => bajar($("archivo").value, archivos[$("archivo").value]); $("bajar-sql").onclick = () => bajar("esquema.sql", $("sql").value);

function tabla(columnas, filas) { return crear("div", { className: "desliza" }, crear("table", {}, crear("thead", {}, crear("tr", {}, ...columnas.map((c) => crear("th", {}, c)))), crear("tbody", {}, ...filas.map((f) => crear("tr", {}, ...f.map((x) => crear("td", {}, String(x ?? "")))))))); }
function prototipo() {
  const t = tablaDe("p-tabla"), lista = conf[t.nombre], libres = lista.filter((i) => i.tipo === "SELECT" && !parametros(i).length);
  $("consultas").replaceChildren(...libres.map((i) => { const r = base.ejecutar(t.nombre, i); return crear("div", {}, crear("h3", {}, i.nombre), r.filas.length ? tabla(r.columnas, r.filas) : crear("p", {}, r.mensaje)); }));
  $("formularios").replaceChildren(...lista.filter((i) => parametros(i).length).map((i) => crear("form", { className: "caja", onsubmit: (ev) => {
    ev.preventDefault(); const r = base.ejecutar(t.nombre, i, [...ev.target.querySelectorAll("input")].map((x) => x.value)); prototipo(); $("p-aviso").textContent = r.mensaje; $("respuesta").replaceChildren(...(r.columnas && r.filas.length ? [tabla(r.columnas, r.filas)] : [])); enfocar($("p-aviso"));
  } }, crear("h3", {}, i.nombre), ...parametros(i).map((p) => { const c = t.campos.find((x) => x.nombre === p.campo); return crear("p", {}, crear("label", {}, p.en === "valor" ? c.nombre : `donde ${c.nombre} ${i.donde[p.n].operador}`, crear("input", { type: TIPOS[c.clase], step: c.clase === "decimal" ? "any" : "1", required: true, ...(c.largo ? { maxLength: c.largo } : {}) }))); }), crear("button", { type: "submit" }, "Enviar"))));
}
$("p-tabla").onchange = () => { $("p-aviso").textContent = ""; $("respuesta").replaceChildren(); prototipo(); };
$("reiniciar").onclick = () => { base = crearBase(e); prototipo(); $("respuesta").replaceChildren(); $("p-aviso").textContent = "Datos del esquema cargados de nuevo."; };
$("sql").value = EJEMPLOS[$("ejemplo").value]; leer(); vistas();
