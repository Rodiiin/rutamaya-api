-- =================================================================
-- RutaMaya - 02_triggers.sql  (PostgreSQL)
-- Los 5 triggers de "Solicitudes_Triggers.pdf".
-- Ejecutar DESPUÉS de 01_tables.sql. Se puede re-ejecutar.
-- =================================================================
SET client_encoding = 'UTF8';

-- -----------------------------------------------------------------
-- 1. Cancelación de corrida: libera recursos y actualiza estados
--    Endpoint 2: PATCH /api/corridas/{id}/cancelar
-- -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_al_cancelar_corrida()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.estado = 'CANCELADA' AND OLD.estado IS DISTINCT FROM 'CANCELADA' THEN
        -- 1. Cancelar boletos activos (se conservan para trazabilidad)
        UPDATE boleto
        SET estado = 'CANCELADO',
            fecha_cancelacion = CURRENT_TIMESTAMP
        WHERE id_corrida = NEW.id_corrida
          AND estado IN ('EMITIDO', 'CONFIRMADO');

        -- 2. Liberar conductores
        UPDATE asignacion_conductor
        SET estado_asignacion = 'LIBERADO',
            fecha_liberacion = CURRENT_TIMESTAMP
        WHERE id_corrida = NEW.id_corrida
          AND estado_asignacion = 'ASIGNADA';

        -- 3. Liberar autobús
        UPDATE asignacion_unidad
        SET estado_asignacion = 'LIBERADO'
        WHERE id_corrida = NEW.id_corrida
          AND estado_asignacion = 'ASIGNADA';

        -- 4. Cancelar ocupación de andén
        UPDATE asignacion_anden
        SET estado_ocupacion = 'CANCELADA'
        WHERE id_corrida = NEW.id_corrida
          AND estado_ocupacion IN ('PROGRAMADA', 'OCUPADA');

        -- 5. Equipaje documentado -> pendiente de devolución
        UPDATE equipaje
        SET estado = 'DEVOLUCION_PENDIENTE',
            observacion_estado = 'Corrida cancelada'
        WHERE id_corrida = NEW.id_corrida
          AND estado = 'DOCUMENTADO';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_after_cancelar_corrida ON corrida;
CREATE TRIGGER trg_after_cancelar_corrida
AFTER UPDATE OF estado ON corrida
FOR EACH ROW
EXECUTE FUNCTION fn_al_cancelar_corrida();


-- -----------------------------------------------------------------
-- 2. Venta de boletos: asiento disponible por tramo (sin traslape)
--    Endpoints 5 y 6: POST /api/boletos, PATCH /api/boletos/{id}/cambiar-asiento
-- -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_asiento_por_tramo()
RETURNS TRIGGER AS $$
DECLARE
    v_conflicto INTEGER;
BEGIN
    IF NEW.estado IN ('EMITIDO', 'CONFIRMADO') THEN
        SELECT COUNT(*)
        INTO v_conflicto
        FROM boleto b
        WHERE b.id_corrida = NEW.id_corrida
          AND b.id_asiento = NEW.id_asiento
          AND b.estado IN ('EMITIDO', 'CONFIRMADO')
          AND b.id_boleto <> COALESCE(NEW.id_boleto, -1)
          AND NEW.orden_escala_origen < b.orden_escala_destino
          AND NEW.orden_escala_destino > b.orden_escala_origen;

        IF v_conflicto > 0 THEN
            RAISE EXCEPTION 'El asiento % ya se encuentra ocupado en uno o más tramos solicitados de la corrida %.',
                NEW.id_asiento, NEW.id_corrida;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_before_boleto_traslape ON boleto;
CREATE TRIGGER trg_before_boleto_traslape
BEFORE INSERT OR UPDATE OF id_corrida, id_asiento, orden_escala_origen, orden_escala_destino, estado
ON boleto
FOR EACH ROW
EXECUTE FUNCTION fn_validar_asiento_por_tramo();


-- -----------------------------------------------------------------
-- 3. Asignación de conductor: licencia vigente, sin traslape, 8 h de descanso
--    (antes de la nueva corrida y también antes de la siguiente que ya tenga)
--    Endpoint 3: POST /api/corridas/{id}/asignar-conductor
-- -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_asignacion_conductor()
RETURNS TRIGGER AS $$
DECLARE
    v_licencia_vigente      DATE;
    v_fecha_salida          TIMESTAMP;
    v_fecha_llegada         TIMESTAMP;
    v_traslape              INTEGER;
    v_descanso_insuficiente INTEGER;
BEGIN
    SELECT fecha_hora_salida_prog, fecha_hora_llegada_prog
    INTO v_fecha_salida, v_fecha_llegada
    FROM corrida
    WHERE id_corrida = NEW.id_corrida;

    SELECT fecha_vencimiento_licencia
    INTO v_licencia_vigente
    FROM conductor
    WHERE id_conductor = NEW.id_conductor;

    IF v_licencia_vigente IS NULL OR v_licencia_vigente < v_fecha_llegada::DATE THEN
        RAISE EXCEPTION 'El conductor % no cuenta con licencia vigente para la corrida %.',
            NEW.id_conductor, NEW.id_corrida;
    END IF;

    SELECT COUNT(*)
    INTO v_traslape
    FROM asignacion_conductor ac
    JOIN corrida c ON c.id_corrida = ac.id_corrida
    WHERE ac.id_conductor = NEW.id_conductor
      AND ac.estado_asignacion = 'ASIGNADA'
      AND c.estado <> 'CANCELADA'
      AND c.id_corrida <> NEW.id_corrida
      AND v_fecha_salida < c.fecha_hora_llegada_prog
      AND v_fecha_llegada > c.fecha_hora_salida_prog;

    IF v_traslape > 0 THEN
        RAISE EXCEPTION 'El conductor % ya tiene una corrida asignada en horario traslapado.',
            NEW.id_conductor;
    END IF;

    SELECT COUNT(*)
    INTO v_descanso_insuficiente
    FROM asignacion_conductor ac
    JOIN corrida c ON c.id_corrida = ac.id_corrida
    WHERE ac.id_conductor = NEW.id_conductor
      AND ac.estado_asignacion = 'ASIGNADA'
      AND c.estado <> 'CANCELADA'
      AND c.id_corrida <> NEW.id_corrida
      AND c.fecha_hora_llegada_prog <= v_fecha_salida
      AND EXTRACT(EPOCH FROM (v_fecha_salida - c.fecha_hora_llegada_prog)) / 3600.0 < 8;

    IF v_descanso_insuficiente > 0 THEN
        RAISE EXCEPTION 'El conductor % no cumple el mínimo de 8 horas de descanso.',
            NEW.id_conductor;
    END IF;

    -- También en sentido contrario: entre la llegada de ESTA corrida y la salida
    -- de una corrida POSTERIOR que el conductor ya tenga asignada debe haber 8 h.
    -- (Sin esto, asignar primero la corrida de la tarde y luego la de la mañana no se bloqueaba.)
    SELECT COUNT(*)
    INTO v_descanso_insuficiente
    FROM asignacion_conductor ac
    JOIN corrida c ON c.id_corrida = ac.id_corrida
    WHERE ac.id_conductor = NEW.id_conductor
      AND ac.estado_asignacion = 'ASIGNADA'
      AND c.estado <> 'CANCELADA'
      AND c.id_corrida <> NEW.id_corrida
      AND c.fecha_hora_salida_prog >= v_fecha_llegada
      AND EXTRACT(EPOCH FROM (c.fecha_hora_salida_prog - v_fecha_llegada)) / 3600.0 < 8;

    IF v_descanso_insuficiente > 0 THEN
        RAISE EXCEPTION 'El conductor % no tendría 8 horas de descanso antes de su siguiente corrida.',
            NEW.id_conductor;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_before_asignar_conductor ON asignacion_conductor;
CREATE TRIGGER trg_before_asignar_conductor
BEFORE INSERT OR UPDATE OF id_conductor, id_corrida, estado_asignacion ON asignacion_conductor
FOR EACH ROW
WHEN (NEW.estado_asignacion = 'ASIGNADA')
EXECUTE FUNCTION fn_validar_asignacion_conductor();


-- -----------------------------------------------------------------
-- 4. Andenes: cupo máximo por ventana horaria
--    Endpoint 4: POST /api/corridas/{id}/asignar-anden
-- -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_cupo_anden()
RETURNS TRIGGER AS $$
DECLARE
    v_cupo_max INTEGER;
    v_ocupados INTEGER;
BEGIN
    SELECT cupo_maximo
    INTO v_cupo_max
    FROM anden
    WHERE id_anden = NEW.id_anden;

    SELECT COUNT(*)
    INTO v_ocupados
    FROM asignacion_anden aa
    WHERE aa.id_anden = NEW.id_anden
      AND aa.estado_ocupacion IN ('PROGRAMADA', 'OCUPADA')
      AND aa.id_asignacion_anden <> COALESCE(NEW.id_asignacion_anden, -1)
      AND NEW.hora_inicio_prog < aa.hora_fin_prog
      AND NEW.hora_fin_prog > aa.hora_inicio_prog;

    IF v_ocupados >= v_cupo_max THEN
        RAISE EXCEPTION 'Cupo máximo (%) alcanzado para el andén % en el horario solicitado.',
            v_cupo_max, NEW.id_anden;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_before_asignar_anden ON asignacion_anden;
CREATE TRIGGER trg_before_asignar_anden
BEFORE INSERT OR UPDATE OF id_anden, hora_inicio_prog, hora_fin_prog, estado_ocupacion ON asignacion_anden
FOR EACH ROW
WHEN (NEW.estado_ocupacion IN ('PROGRAMADA', 'OCUPADA'))
EXECUTE FUNCTION fn_validar_cupo_anden();


-- -----------------------------------------------------------------
-- 5. Equipaje: validar entrega con talón + auditoría de estados
--    Endpoint 8: PATCH /api/equipaje/{id}/estado
-- -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_auditar_y_validar_equipaje()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.estado = 'ENTREGADO'
       AND (NEW.validado_por_talon IS DISTINCT FROM TRUE OR NEW.fecha_entrega IS NULL) THEN
        RAISE EXCEPTION 'Para marcar el equipaje % como ENTREGADO debe validarse el talón y registrar fecha_entrega.',
            NEW.id_equipaje;
    END IF;

    IF NEW.estado IS DISTINCT FROM OLD.estado THEN
        INSERT INTO historial_equipaje (id_equipaje, estado_anterior, estado_nuevo, fecha_cambio, observacion)
        VALUES (
            NEW.id_equipaje,
            OLD.estado,
            NEW.estado,
            CURRENT_TIMESTAMP,
            COALESCE(NEW.observacion_estado, 'Cambio de estado automático por trigger')
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_after_update_equipaje ON equipaje;
CREATE TRIGGER trg_after_update_equipaje
AFTER UPDATE OF estado, validado_por_talon, fecha_entrega ON equipaje
FOR EACH ROW
EXECUTE FUNCTION fn_auditar_y_validar_equipaje();
