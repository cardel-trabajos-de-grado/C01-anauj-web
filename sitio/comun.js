export const $ = (id) => document.getElementById(id);
export const crear = (etiqueta, props = {}, ...hijos) => { const { dataset, ...resto } = props, e = Object.assign(document.createElement(etiqueta), resto); if (dataset) Object.assign(e.dataset, dataset); e.append(...hijos); return e; };
export const boton = (texto, onclick, className = "") => crear("button", { type: "button", className, onclick }, texto);
export const enfocar = (e) => { e.tabIndex = -1; e.focus(); };
/** Muestra una sección y oculta las demás. Los botones llevan data-vista. */
export function vistas(alMostrar = {}) {
  const botones = [...document.querySelectorAll("[data-vista]")];
  const mostrar = (v) => { for (const b of botones) { const si = b.dataset.vista === v; b.setAttribute("aria-current", si); $(b.dataset.vista).hidden = !si; } alMostrar[v]?.(); };
  for (const b of botones) b.onclick = () => mostrar(b.dataset.vista);
  mostrar(botones[0].dataset.vista);
  return mostrar;
}
