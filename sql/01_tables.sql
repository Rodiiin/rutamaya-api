-- =================================================================
-- RutaMaya - 01_tables.sql  (PostgreSQL)
-- Crea los tipos ENUM y las 15 tablas del modelo.
-- =================================================================
SET client_encoding = 'UTF8';

-- ---------- para re-ejecutar en DBeaver ----------
DROP TABLE IF EXISTS historial_equipaje, equipaje, boleto, pasajero,
    asignacion_anden, asignacion_unidad, asignacion_conductor, corrida,
    conductor, asiento, autobus, anden, escala, ruta, terminal CASCADE;

DROP TYPE IF EXISTS tipo_servicio, estado_corrida, estado_boleto, tipo_descuento,
    estado_mantenimiento, rol_conductor, estado_asignacion, tipo_operacion,
    estado_ocupacion, estado_equipaje CASCADE;

-- ---------- Tipos ENUM ----------
CREATE TYPE tipo_servicio        AS ENUM ('ECONOMICO', 'PRIMERA_CLASE', 'EJECUTIVO');
CREATE TYPE estado_corrida       AS ENUM ('PROGRAMADA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA');
CREATE TYPE estado_boleto        AS ENUM ('EMITIDO', 'CONFIRMADO', 'CANCELADO');
CREATE TYPE tipo_descuento       AS ENUM ('NINGUNO', 'ESTUDIANTE', 'INAPAM', 'MENOR', 'VIAJE_REDONDO');
CREATE TYPE estado_mantenimiento AS ENUM ('EXCELENTE', 'BUENO', 'DETERIORADO', 'MALO', 'FUERA_DE_SERVICIO');
CREATE TYPE rol_conductor        AS ENUM ('TITULAR', 'RELEVO');
CREATE TYPE estado_asignacion    AS ENUM ('ASIGNADA', 'LIBERADO');
CREATE TYPE tipo_operacion       AS ENUM ('ABORDAJE', 'DESCENSO', 'ESCALA');
CREATE TYPE estado_ocupacion     AS ENUM ('PROGRAMADA', 'OCUPADA', 'LIBERADA', 'CANCELADA');
CREATE TYPE estado_equipaje      AS ENUM ('DOCUMENTADO', 'EN_TRANSITO', 'DESCARGADO', 'ENTREGADO', 'DEVOLUCION_PENDIENTE');

-- =================================================================
-- Catálogos (se llenan con 03_seed.sql)
-- =================================================================
CREATE TABLE terminal (
    id_terminal SERIAL PRIMARY KEY,
    nombre      VARCHAR(60) NOT NULL,
    ciudad      VARCHAR(40) NOT NULL
);

CREATE TABLE ruta (
    id_ruta SERIAL PRIMARY KEY,
    nombre  VARCHAR(80) NOT NULL
);

CREATE TABLE escala (
    id_escala            SERIAL PRIMARY KEY,
    id_ruta              INT NOT NULL REFERENCES ruta(id_ruta),
    id_terminal          INT NOT NULL REFERENCES terminal(id_terminal),
    orden                INT NOT NULL CHECK (orden > 0),          -- 1 = origen, último = destino final
    distancia_km         NUMERIC(7,2) NOT NULL CHECK (distancia_km >= 0),
    minutos_desde_origen INT NOT NULL CHECK (minutos_desde_origen >= 0),
    UNIQUE (id_ruta, orden)
);

CREATE TABLE anden (
    id_anden       SERIAL PRIMARY KEY,
    id_terminal    INT NOT NULL REFERENCES terminal(id_terminal),
    numero         INT NOT NULL,
    tipo_operacion tipo_operacion NOT NULL,
    cupo_maximo    INT NOT NULL CHECK (cupo_maximo > 0),
    UNIQUE (id_terminal, numero)
);

CREATE TABLE autobus (
    id_autobus           SERIAL PRIMARY KEY,
    numero_economico     VARCHAR(10) NOT NULL UNIQUE,
    tipo_unidad          VARCHAR(20) NOT NULL,                     -- compatibilidad con licencia
    estado_mantenimiento estado_mantenimiento NOT NULL
);

CREATE TABLE asiento (
    id_asiento SERIAL PRIMARY KEY,
    id_autobus INT NOT NULL REFERENCES autobus(id_autobus),
    numero     INT NOT NULL CHECK (numero > 0),
    UNIQUE (id_autobus, numero)
);

CREATE TABLE conductor (
    id_conductor               SERIAL PRIMARY KEY,
    nombre                     VARCHAR(40) NOT NULL,
    apellido                   VARCHAR(40) NOT NULL,
    telefono                   VARCHAR(14) NOT NULL,
    numero_licencia            VARCHAR(16) NOT NULL UNIQUE,
    tipo_licencia              VARCHAR(5)  NOT NULL,
    fecha_vencimiento_licencia DATE NOT NULL
);

-- =================================================================
-- Operación
-- =================================================================
CREATE TABLE corrida (
    id_corrida              SERIAL PRIMARY KEY,
    id_ruta                 INT NOT NULL REFERENCES ruta(id_ruta),
    tipo_servicio           tipo_servicio NOT NULL,
    fecha_hora_salida_prog  TIMESTAMP NOT NULL,
    fecha_hora_llegada_prog TIMESTAMP NOT NULL,
    estado                  estado_corrida NOT NULL DEFAULT 'PROGRAMADA',
    CHECK (fecha_hora_llegada_prog > fecha_hora_salida_prog)
);

CREATE TABLE asignacion_conductor (
    id_asignacion_conductor SERIAL PRIMARY KEY,
    id_corrida              INT NOT NULL REFERENCES corrida(id_corrida),
    id_conductor            INT NOT NULL REFERENCES conductor(id_conductor),
    rol                     rol_conductor NOT NULL,
    estado_asignacion       estado_asignacion NOT NULL DEFAULT 'ASIGNADA',
    fecha_asignacion        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_liberacion        TIMESTAMP
);

CREATE TABLE asignacion_unidad (
    id_asignacion_unidad SERIAL PRIMARY KEY,
    id_corrida           INT NOT NULL REFERENCES corrida(id_corrida),
    id_autobus           INT NOT NULL REFERENCES autobus(id_autobus),
    estado_asignacion    estado_asignacion NOT NULL DEFAULT 'ASIGNADA',
    fecha_asignacion     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE asignacion_anden (
    id_asignacion_anden SERIAL PRIMARY KEY,
    id_corrida          INT NOT NULL REFERENCES corrida(id_corrida),
    id_anden            INT NOT NULL REFERENCES anden(id_anden),
    hora_inicio_prog    TIMESTAMP NOT NULL,
    hora_fin_prog       TIMESTAMP NOT NULL,
    hora_inicio_real    TIMESTAMP,
    hora_fin_real       TIMESTAMP,
    estado_ocupacion    estado_ocupacion NOT NULL DEFAULT 'PROGRAMADA',
    CHECK (hora_fin_prog > hora_inicio_prog)
);

-- =================================================================
-- Venta y equipaje
-- =================================================================
CREATE TABLE pasajero (
    id_pasajero SERIAL PRIMARY KEY,
    nombre      VARCHAR(40) NOT NULL,
    apellido    VARCHAR(40) NOT NULL,
    telefono    VARCHAR(14),
    correo      VARCHAR(60)
);

CREATE TABLE boleto (
    id_boleto            SERIAL PRIMARY KEY,
    id_corrida           INT NOT NULL REFERENCES corrida(id_corrida),
    id_pasajero          INT NOT NULL REFERENCES pasajero(id_pasajero),
    id_asiento           INT NOT NULL REFERENCES asiento(id_asiento),
    orden_escala_origen  INT NOT NULL,
    orden_escala_destino INT NOT NULL,
    tipo_descuento       tipo_descuento NOT NULL DEFAULT 'NINGUNO',
    precio               NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
    estado               estado_boleto NOT NULL DEFAULT 'EMITIDO',
    fecha_compra         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_cancelacion    TIMESTAMP,
    monto_reembolso      NUMERIC(10,2) CHECK (monto_reembolso >= 0),
    CHECK (orden_escala_destino > orden_escala_origen)
);

CREATE TABLE equipaje (
    id_equipaje        SERIAL PRIMARY KEY,
    id_boleto          INT NOT NULL REFERENCES boleto(id_boleto),
    id_corrida         INT NOT NULL REFERENCES corrida(id_corrida),   -- lo usa el trigger de cancelación
    talon              VARCHAR(20) NOT NULL UNIQUE,
    descripcion        VARCHAR(120) NOT NULL,
    peso               NUMERIC(5,2) NOT NULL CHECK (peso > 0),
    estado             estado_equipaje NOT NULL DEFAULT 'DOCUMENTADO',
    validado_por_talon BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_entrega      TIMESTAMP,
    observacion_estado VARCHAR(120)
);

CREATE TABLE historial_equipaje (
    id_historial    SERIAL PRIMARY KEY,
    id_equipaje     INT NOT NULL REFERENCES equipaje(id_equipaje),
    estado_anterior estado_equipaje,
    estado_nuevo    estado_equipaje NOT NULL,
    fecha_cambio    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacion     VARCHAR(120)
);
