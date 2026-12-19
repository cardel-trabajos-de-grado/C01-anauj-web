# ANAUJ, versión web

Lee el esquema de una base de datos y genera una aplicación web prototipo en Racket.

**En línea:** https://cardel-trabajos-de-grado.github.io/C01-anauj-web/

| | |
|---|---|
| Trabajo de grado | ANAUJ, herramienta CASE generadora de código fuente de aplicaciones web prototipo |
| Autor | Héctor Mauricio Cabrera Murillo Mejía |
| Director | Carlos Andrés Delgado Saavedra |
| Codirector | Víctor Andrés Bucheli Guerrero |
| Universidad y programa | Universidad del Valle, sede Tuluá. Ingeniería de Sistemas |
| Año | 2016 |
| Código original | [Herramienta](https://github.com/cardel-trabajos-de-grado/C01-anauj) |

## Qué trae

1. **Esquema.** Lee `CREATE TABLE` e `INSERT` de PostgreSQL. Hay tres ejemplos: ventas, matrículas y pedidos.
2. **Configurar.** Cada tabla empieza con cuatro instrucciones: consultar, insertar, actualizar y borrar. Se pueden quitar o agregar, con condiciones unidas por `and` u `or`.
3. **Código.** Genera tres archivos de Racket: datos, vistas y servidor. Se pueden descargar.
4. **Prototipo.** Ejecuta las mismas instrucciones sobre una base en memoria, con llaves primarias y foráneas.

El código generado para los tres ejemplos se ejecutó con Racket y PostgreSQL 16. Se probaron las consultas de las tablas y también insertar, actualizar y borrar.

En la encuesta del trabajo, con 21 personas, la satisfacción promedio fue de 75,23 %.

## Diferencias con la herramienta original

- **Lectura del esquema.** El original lo lee de una base conectada. Aquí se escribe o se pega el SQL.
- **Bibliotecas.** El código usa las que vienen con Racket.
- **Clave de la base.** Se toma de la variable `PGPASSWORD` y no queda escrita en el código.
- **Datos.** Los registros de los ejemplos son inventados.
- **Borrar y actualizar.** Piden al menos una condición.
- **Restricciones.** El prototipo aplica las llaves, los campos obligatorios y el largo de los textos. `CHECK`, `UNIQUE`, la precisión de los decimales y `ON DELETE` solo actúan en PostgreSQL.

## Cómo ejecutarla

```bash
python3 -m http.server -d sitio 8000
```

Las pruebas corren con Node 22: `node --test tests/anauj.test.js`.

## Licencia

El repositorio original no declara licencia. Los derechos del trabajo son de su autor.
