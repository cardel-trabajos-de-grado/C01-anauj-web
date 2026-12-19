import { parametros, sql } from "./esquema.js";
const argumentos = (i) => { const v = {}; return parametros(i).map((p) => { const n = p.en === "valor" ? p.campo : `cond-${p.campo}`; v[n] = (v[n] ?? 0) + 1; return { ...p, nombre: v[n] > 1 ? `${n}-${v[n]}` : n }; }); };
const convertir = (c, n) => (c.clase === "entero" || c.clase === "decimal" ? `(string->number ${n})` : c.clase === "fecha" ? `(texto->fecha ${n})` : n);

/** Los tres archivos Racket de la aplicación: datos, vistas y servidor. */
export function generar(e, conf, puerto = 8900) {
  const todas = e.tablas.flatMap((t) => conf[t.nombre].map((i) => ({ t, i, args: argumentos(i) })));
  const crud = `#lang racket/base
(require racket/list db)
(provide (all-defined-out))

;; Los valores llegan en una función para que un dato mal escrito
;; se atienda junto con los errores de la base.
;; La clave de PostgreSQL se toma de la variable PGPASSWORD.
(define (conectar)
  (postgresql-connect #:server "localhost" #:port 5432
                      #:database "codegen" #:user "postgres"
                      #:password (or (getenv "PGPASSWORD") "")))
(define db (virtual-connection conectar))

(define (texto->fecha t)
  (define partes (regexp-match #px"^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})$" t))
  (unless partes (error "La fecha debe tener la forma AAAA-MM-DD."))
  (apply make-sql-date (map string->number (rest partes))))

(define (modificar consulta valores)
  (with-handlers ([exn:fail:sql?
                   (lambda (e)
                     (if (equal? (exn:fail:sql-sqlstate e) "23505")
                         "Datos ya registrados."
                         "Consulta no fue procesada con éxito."))]
                  [exn:fail? (lambda (e) "Consulta no fue procesada con éxito.")])
    (apply query-exec db consulta (valores))
    "Consulta procesada con éxito. Verifique los datos."))

(define (consultar consulta valores)
  (with-handlers ([exn:fail? (lambda (e) "Consulta no fue procesada con éxito.")])
    (define filas (apply query-rows db consulta (valores)))
    (if (empty? filas) "Consulta no arrojó algún resultado." filas)))

${todas.map(({ t, i, args }) => { const c = (a) => t.campos.find((x) => x.nombre === a.campo); return `(define (bd-${i.nombre}${args.map((a) => " " + a.nombre).join("")})
  (${i.tipo === "SELECT" ? "consultar" : "modificar"} "${sql(e, t, i)}"
             (lambda () (list${args.map((a) => ` ${convertir(c(a), a.nombre)}`).join("")}))))`; }).join("\n\n")}
`;
  const view = `#lang racket/base
(require racket/list db)
(provide pagina tabla formulario)

;; Mes y día con dos cifras.
(define (dos n) (if (< n 10) (format "0~a" n) (number->string n)))

(define (celda dato)
  (cond [(sql-date? dato)
         (format "~a-~a-~a" (sql-date-year dato) (dos (sql-date-month dato)) (dos (sql-date-day dato)))]
        [(sql-null? dato) ""]
        [(string? dato) dato]
        [(and (real? dato) (inexact? dato))
         (number->string (/ (round (* dato 1000.0)) 1000.0))]
        [else (format "~a" dato)]))

(define (tabla titulos filas)
  (if (string? filas)
      \`(p ,filas)
      \`(table
        (thead (tr ,@(map (lambda (t) \`(th ,t)) titulos)))
        (tbody ,@(map (lambda (f) \`(tr ,@(map (lambda (d) \`(td ,(celda d))) (vector->list f)))) filas)))))

;; Cada campo es una lista: nombre y tipo de entrada.
(define (formulario titulo accion campos)
  \`(form ((action ,accion) (method "post"))
    (h3 ,titulo)
    ,@(map (lambda (c)
             \`(p (label ,(first c) " "
                        (input ((name ,(first c)) (type ,(second c)) (step "any") (required "required"))))))
           campos)
    (input ((type "submit") (value "Enviar")))))

(define (pagina titulo enlaces . contenido)
  \`(html (head (title ,titulo) (meta ((charset "utf-8"))))
         (body (h1 ,titulo)
               (nav ,@(map (lambda (e) \`(a ((href ,(string-append "/" e))) ,e " ")) enlaces))
               ,@contenido)))
`;
  const entrada = (t, a) => ({ entero: "number", decimal: "number", fecha: "date", texto: "text" })[t.campos.find((x) => x.nombre === a.campo).clase];
  const app = `#lang racket/base
(require web-server/servlet web-server/servlet-env web-server/dispatch
         "${e.nombre}-crud.rkt" "${e.nombre}-view.rkt")

(define tablas '(${e.tablas.map((t) => `"${t.nombre}"`).join(" ")}))
(define (dato peticion nombre)
  (define b (bindings-assq (string->bytes/utf-8 nombre) (request-bindings/raw peticion)))
  (if (binding:form? b) (bytes->string/utf-8 (binding:form-value b)) ""))

${e.tablas.map((t) => { const s = todas.filter((x) => x.t === t), f = s.filter((x) => x.args.length), l = s.filter((x) => x.i.tipo === "SELECT" && !x.args.length); return `(define (ver-${t.nombre} peticion [resultado ""])
  (response/xexpr
   (pagina "${t.nombre}" tablas
           resultado${l.map((x) => `\n           (tabla '(${x.i.campos.map((c) => `"${c}"`).join(" ")}) (bd-${x.i.nombre}))`).join("")}${f.map((x) => `\n           (formulario "${x.i.nombre}" "/${t.nombre}/${x.i.nombre}"\n                       '(${x.args.map((a) => `("${a.nombre}" "${entrada(t, a)}")`).join(" ")}))`).join("")})))
${f.map((x) => `(define (hacer-${x.i.nombre} peticion)
  (ver-${t.nombre} peticion
       ${x.i.tipo === "SELECT" ? `(tabla '(${x.i.campos.map((c) => `"${c}"`).join(" ")})\n              ` : "`(p ,"}(bd-${x.i.nombre}${x.args.map((a) => ` (dato peticion "${a.nombre}")`).join("")}))))`).join("\n")}`; }).join("\n\n")}

(define-values (despachar direccion)
  (dispatch-rules
   [("") ver-${e.tablas[0].nombre}]
${e.tablas.map((t) => `   [("${t.nombre}") ver-${t.nombre}]${todas.filter((x) => x.t === t && x.args.length).map((x) => `\n   [("${t.nombre}" "${x.i.nombre}") #:method "post" hacer-${x.i.nombre}]`).join("")}`).join("\n")}))

(module+ main
  (serve/servlet despachar #:port ${puerto} #:launch-browser? #f
                 #:servlet-path "/" #:servlet-regexp #rx""))
`;
  return { [`${e.nombre}-crud.rkt`]: crud, [`${e.nombre}-view.rkt`]: view, [`${e.nombre}-app.rkt`]: app };
}
