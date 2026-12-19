/** Los tres esquemas de ejemplo del trabajo, resumidos y con datos inventados. */
export const EJEMPLOS = {
  "Ventas de empleados": `CREATE SCHEMA empven;

CREATE TABLE empven.ciudad (
  idciudad varchar(7) PRIMARY KEY,
  descp text NOT NULL
);
CREATE TABLE empven.empleado (
  numdoc varchar(10) PRIMARY KEY,
  nombre varchar(15) NOT NULL,
  apellidos varchar(25) NOT NULL,
  email varchar(32) NOT NULL,
  fecnac date NOT NULL,
  idciudad varchar(7) NOT NULL REFERENCES empven.ciudad
);
CREATE TABLE empven.ventas (
  id serial PRIMARY KEY,
  numdoc varchar(10) NOT NULL,
  fecventa date NOT NULL,
  totalventa integer NOT NULL,
  FOREIGN KEY (numdoc) REFERENCES empven.empleado
);

INSERT INTO empven.ciudad VALUES ('CIU1', 'Cali');
INSERT INTO empven.ciudad VALUES ('CIU2', 'Leticia');
INSERT INTO empven.ciudad VALUES ('CIU3', 'Medellín');
INSERT INTO empven.empleado VALUES ('1001', 'Zeus', 'Gil', 'zeus@example.com', '1990-06-08', 'CIU1');
INSERT INTO empven.empleado VALUES ('1002', 'Hera', 'Ruiz', 'hera@example.com', '1988-09-03', 'CIU1');
INSERT INTO empven.empleado VALUES ('1003', 'Apolo', 'Vega', 'apolo@example.com', '1993-07-08', 'CIU2');
INSERT INTO empven.empleado VALUES ('1004', 'Atenea', 'Ortega', 'atenea@example.com', '1985-05-21', 'CIU3');
INSERT INTO empven.ventas (numdoc, fecventa, totalventa) VALUES ('1001', '2016-01-02', 5500);
INSERT INTO empven.ventas (numdoc, fecventa, totalventa) VALUES ('1001', '2016-02-04', 4500);
INSERT INTO empven.ventas (numdoc, fecventa, totalventa) VALUES ('1002', '2016-02-04', 7500);
INSERT INTO empven.ventas (numdoc, fecventa, totalventa) VALUES ('1003', '2016-03-06', 3500);`,
  "Estudiantes y materias": `CREATE SCHEMA estmat;

CREATE TABLE estmat.estudiante (
  codest varchar(10) PRIMARY KEY,
  nombre varchar(15) NOT NULL,
  apellido varchar(15) NOT NULL,
  carrera varchar(25) NOT NULL
);
CREATE TABLE estmat.docente (
  iddoc varchar(10) PRIMARY KEY,
  nombre varchar(15) NOT NULL,
  apellido varchar(15) NOT NULL
);
CREATE TABLE estmat.materia (
  codmat varchar(5) PRIMARY KEY,
  nombre varchar(30) NOT NULL,
  iddoc varchar(10) NOT NULL,
  FOREIGN KEY (iddoc) REFERENCES estmat.docente
);
CREATE TABLE estmat.matricula (
  codest varchar(10) NOT NULL,
  codmat varchar(5) NOT NULL,
  calificacion real NOT NULL,
  FOREIGN KEY (codest) REFERENCES estmat.estudiante,
  FOREIGN KEY (codmat) REFERENCES estmat.materia,
  PRIMARY KEY (codest, codmat)
);

INSERT INTO estmat.estudiante VALUES ('E101', 'Andrea', 'Luna', 'Sistemas');
INSERT INTO estmat.estudiante VALUES ('E102', 'Fabio', 'Prado', 'Sistemas');
INSERT INTO estmat.estudiante VALUES ('E103', 'Lucía', 'Monte', 'Matemáticas');
INSERT INTO estmat.docente VALUES ('D1', 'Elena', 'Campo');
INSERT INTO estmat.docente VALUES ('D2', 'Pablo', 'Arce');
INSERT INTO estmat.materia VALUES ('IS214', 'Simulación computacional', 'D1');
INSERT INTO estmat.materia VALUES ('IS215', 'Desarrollo de software', 'D2');
INSERT INTO estmat.materia VALUES ('M112', 'Probabilidad', 'D1');
INSERT INTO estmat.matricula VALUES ('E101', 'IS214', 4.1);
INSERT INTO estmat.matricula VALUES ('E102', 'IS215', 3.8);
INSERT INTO estmat.matricula VALUES ('E102', 'M112', 3.4);
INSERT INTO estmat.matricula VALUES ('E103', 'M112', 4.5);`,
  "Pedidos de restaurante": `CREATE SCHEMA pedrest;

CREATE TABLE pedrest.categoria (
  idcat integer PRIMARY KEY,
  nombre varchar(20) NOT NULL
);
CREATE TABLE pedrest.menu (
  idmenu integer PRIMARY KEY,
  nombre varchar(30) NOT NULL,
  precio integer NOT NULL,
  idcat integer NOT NULL REFERENCES pedrest.categoria
);
CREATE TABLE pedrest.pedido (
  idped serial PRIMARY KEY,
  fecped date NOT NULL,
  mesa integer NOT NULL
);
CREATE TABLE pedrest.detalle (
  idped integer NOT NULL REFERENCES pedrest.pedido,
  idmenu integer NOT NULL REFERENCES pedrest.menu,
  cantidad integer NOT NULL,
  PRIMARY KEY (idped, idmenu)
);

INSERT INTO pedrest.categoria VALUES (1, 'Platos'), (2, 'Bebidas');
INSERT INTO pedrest.menu VALUES (10, 'Sancocho', 18000, 1);
INSERT INTO pedrest.menu VALUES (11, 'Arroz atollado', 20000, 1);
INSERT INTO pedrest.menu VALUES (20, 'Lulada', 8000, 2);
INSERT INTO pedrest.pedido (fecped, mesa) VALUES ('2016-02-10', 4);
INSERT INTO pedrest.pedido (fecped, mesa) VALUES ('2016-02-11', 2);
INSERT INTO pedrest.detalle VALUES (1, 10, 2), (1, 20, 2), (2, 11, 1);`,
};
