-- =================================================================
-- RutaMaya - 03_seed.sql  (PostgreSQL)
-- Catálogos maestros: terminales, rutas con escalas, andenes,
-- autobuses (con asientos), conductores y pasajeros de prueba.
-- Las corridas, boletos y equipaje se crean con los endpoints.
-- Se puede re-ejecutar: limpia y reinicia los ids.
-- =================================================================
SET client_encoding = 'UTF8';

TRUNCATE historial_equipaje, equipaje, boleto, pasajero,
    asignacion_anden, asignacion_unidad, asignacion_conductor, corrida,
    conductor, asiento, autobus, anden, escala, ruta, terminal
RESTART IDENTITY CASCADE;

-- -----------------------------------------------------------------
-- 1. TERMINALES  (ids 1-4)
-- -----------------------------------------------------------------
INSERT INTO terminal (nombre, ciudad) VALUES
('Terminal CAME Mérida',          'Mérida'),            -- 1
('Terminal Valladolid',           'Valladolid'),        -- 2
('Terminal Cancún Centro',        'Cancún'),            -- 3
('Terminal Playa del Carmen',     'Playa del Carmen');  -- 4

-- -----------------------------------------------------------------
-- 2. RUTAS  (ids 1-2)
-- -----------------------------------------------------------------
INSERT INTO ruta (nombre) VALUES
('Mérida - Playa del Carmen (vía Valladolid y Cancún)'),  -- 1
('Mérida - Cancún (directo)');                              -- 2

-- -----------------------------------------------------------------
-- 3. ESCALAS (secuencia ordenada por ruta)
--    Ruta 1: 1 Mérida -> 2 Valladolid -> 3 Cancún -> 4 Playa del Carmen
--    Ruta 2: 1 Mérida -> 2 Cancún
-- -----------------------------------------------------------------
INSERT INTO escala (id_ruta, id_terminal, orden, distancia_km, minutos_desde_origen) VALUES
(1, 1, 1,   0.00,   0),
(1, 2, 2, 160.00, 120),
(1, 3, 3, 320.00, 240),
(1, 4, 4, 388.00, 300),
(2, 1, 1,   0.00,   0),
(2, 3, 2, 310.00, 240);

-- -----------------------------------------------------------------
-- 4. ANDENES
--    Andén id 2 (Mérida #2) tiene cupo 1 -> sirve para probar el bloqueo del trigger 4
-- -----------------------------------------------------------------
INSERT INTO anden (id_terminal, numero, tipo_operacion, cupo_maximo) VALUES
(1, 1, 'ABORDAJE', 2),   -- 1  Mérida
(1, 2, 'ABORDAJE', 1),   -- 2  Mérida (cupo 1 para prueba)
(1, 3, 'DESCENSO', 2),   -- 3  Mérida
(2, 1, 'ESCALA',   1),   -- 4  Valladolid
(3, 1, 'ESCALA',   2),   -- 5  Cancún
(3, 2, 'DESCENSO', 2),   -- 6  Cancún
(4, 1, 'DESCENSO', 2);   -- 7  Playa del Carmen

-- -----------------------------------------------------------------
-- 5. AUTOBUSES (ids 1-4)
-- -----------------------------------------------------------------
INSERT INTO autobus (numero_economico, tipo_unidad, estado_mantenimiento) VALUES
('RM-101', 'AUTOBUS', 'EXCELENTE'),          -- 1
('RM-102', 'AUTOBUS', 'BUENO'),              -- 2
('RM-201', 'AUTOBUS', 'FUERA_DE_SERVICIO'),  -- 3
('RM-103', 'AUTOBUS', 'BUENO');              -- 4

-- -----------------------------------------------------------------
-- 6. ASIENTOS: 20 por autobús (ids 1-20 bus 1, 21-40 bus 2, 41-60 bus 3, 61-80 bus 4)
-- -----------------------------------------------------------------
INSERT INTO asiento (id_autobus, numero)
SELECT b.id_autobus, n
FROM autobus b
CROSS JOIN generate_series(1, 20) AS n
ORDER BY b.id_autobus, n;

-- -----------------------------------------------------------------
-- 7. CONDUCTORES (ids 1-4)
--    Conductor 4 tiene la licencia VENCIDA -> prueba del trigger 3
-- -----------------------------------------------------------------
INSERT INTO conductor (nombre, apellido, telefono, numero_licencia, tipo_licencia, fecha_vencimiento_licencia) VALUES
('José',    'Canché',  '9991234567', 'LFA-000101', 'A', '2028-05-31'),  -- 1
('María',   'Pech',    '9992345678', 'LFA-000102', 'A', '2027-11-30'),  -- 2
('Luis',    'Chan',    '9993456789', 'LFA-000103', 'A', '2029-01-15'),  -- 3
('Ricardo', 'Dzul',    '9994567890', 'LFA-000104', 'A', '2025-06-30');  -- 4 (vencida)

-- -----------------------------------------------------------------
-- 8. PASAJEROS de prueba (ids 1-5) - no hay endpoint para crearlos
-- -----------------------------------------------------------------
INSERT INTO pasajero (nombre, apellido, telefono, correo) VALUES
('Carlos',  'Mendoza',  '9995551111', 'carlos.mendoza@correo.com'),
('Ana',     'Gómez',    '9995552222', 'ana.gomez@correo.com'),
('Roberto', 'Várguez',  '9995553333', 'roberto.varguez@correo.com'),
('Lucía',   'Pool',     '9995554444', 'lucia.pool@correo.com'),
('Jorge',   'Uc',       '9995555555', 'jorge.uc@correo.com');
