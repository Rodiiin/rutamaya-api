import { In } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import {
    corridaRepository, rutaRepository, autobusRepository, conductorRepository,
    andenRepository, asignacionConductorRepository, asignacionAndenRepository,
} from "../repository/index.js";
import { Corrida } from "../entity/Corrida.js";
import { AsignacionUnidad } from "../entity/AsignacionUnidad.js";
import { AsignacionConductor } from "../entity/AsignacionConductor.js";
import { AsignacionAnden } from "../entity/AsignacionAnden.js";
import type { Anden } from "../entity/Anden.js";
import type { Ruta } from "../entity/Ruta.js";
import type { TipoServicio, RolConductor, EstadoOcupacion } from "../entity/enums.js";
import { VENTANA_ANDEN, operacionDeEscala, sumarMinutos } from "../utils/fechas.js";
import { noEncontrado, solicitudInvalida } from "../utils/http-error.js";

export interface AsignarConductorInput {
    idConductor: number;
    rol: RolConductor;
}

export interface AsignarAndenInput {
    idAnden: number;
    horaInicioProg: string;
    horaFinProg: string;
}

export interface ValidarCorridaInput {
    idRuta: number;
    idAutobus: number;
    tipoServicio: TipoServicio;
    fechaHoraSalidaProg: string;
}

// El borrador completo que se confirma desde el frontend
export interface CrearCorridaInput extends ValidarCorridaInput {
    conductores?: AsignarConductorInput[];
    andenes?: AsignarAndenInput[];
}

const OCUPACION_ACTIVA: EstadoOcupacion[] = ["PROGRAMADA", "OCUPADA"];

// ---- Reglas de la API (los triggers validan lo demás al insertar) ----

// Máximo 2 conductores, un titular y un relevo, sin repetir conductor
function reglasConductor(activos: AsignarConductorInput[], nuevo: AsignarConductorInput) {
    if (activos.some((a) => a.idConductor === nuevo.idConductor)) {
        throw solicitudInvalida("Ese conductor ya está asignado a la corrida");
    }
    if (activos.some((a) => a.rol === nuevo.rol)) {
        throw solicitudInvalida(`La corrida ya tiene un conductor ${nuevo.rol}`);
    }
    if (activos.length >= 2) {
        throw solicitudInvalida("La corrida ya tiene 2 conductores (titular y relevo)");
    }
}

// El andén debe estar en la ruta, ser del tipo que corresponde y no repetir terminal
function reglasAnden(ruta: Ruta, anden: Anden, terminalesReservadas: { idTerminal: number; numero: number }[]) {
    const escala = ruta.escalas.find((e) => e.idTerminal === anden.idTerminal);
    if (!escala) {
        throw solicitudInvalida(`La ruta de la corrida no pasa por ${anden.terminal.nombre}`);
    }
    const operacion = operacionDeEscala(escala.orden, ruta.escalas.length);
    if (anden.tipoOperacion !== operacion) {
        throw solicitudInvalida(
            `En ${anden.terminal.ciudad} la corrida hace ${operacion}; el andén ${anden.numero} es de ${anden.tipoOperacion}`,
        );
    }
    const yaReservado = terminalesReservadas.find((r) => r.idTerminal === anden.idTerminal);
    if (yaReservado) {
        throw solicitudInvalida(`La corrida ya tiene reservado el andén ${yaReservado.numero} en ${anden.terminal.ciudad}`);
    }
}

class CorridaService {
    async listar(): Promise<Corrida[]> {
        return corridaRepository.find({
            relations: { ruta: { escalas: { terminal: true } }, asignacionesUnidad: { autobus: true } },
            order: { fechaHoraSalidaProg: "ASC", ruta: { escalas: { orden: "ASC" } } },
        });
    }

    // Detalle completo: sirve para ver en el frontend lo que hicieron los triggers
    async obtener(idCorrida: number): Promise<Corrida> {
        const corrida = await corridaRepository.findOne({
            where: { idCorrida },
            relations: {
                ruta: { escalas: { terminal: true } },
                asignacionesUnidad: { autobus: true },
                asignacionesConductor: { conductor: true },
                asignacionesAnden: { anden: { terminal: true } },
                boletos: { pasajero: true, asiento: true, equipajes: true },
            },
            order: {
                ruta: { escalas: { orden: "ASC" } },
                boletos: { idBoleto: "ASC" },
            },
        });
        if (!corrida) throw noEncontrado("La corrida", idCorrida);
        return corrida;
    }

    // POST /api/corridas/validar: revisa ruta, autobús y horario SIN guardar nada.
    // El frontend la llama al dar "Programar corrida" antes de abrir el borrador.
    async validar(data: ValidarCorridaInput) {
        const ruta = await rutaRepository.findOne({
            where: { idRuta: data.idRuta },
            relations: { escalas: { terminal: true } },
            order: { escalas: { orden: "ASC" } },
        });
        if (!ruta) throw noEncontrado("La ruta", data.idRuta);
        if (ruta.escalas.length < 2) throw solicitudInvalida("La ruta debe tener al menos origen y destino");

        const autobus = await autobusRepository.findOneBy({ idAutobus: data.idAutobus });
        if (!autobus) throw noEncontrado("El autobús", data.idAutobus);
        if (autobus.estadoMantenimiento === "FUERA_DE_SERVICIO" || autobus.estadoMantenimiento === "MALO") {
            throw solicitudInvalida(`El autobús ${autobus.numeroEconomico} está en estado ${autobus.estadoMantenimiento} y no puede operar`);
        }

        // La llegada programada = salida + minutos hasta la última escala de la ruta
        const minutosTotales = Math.max(...ruta.escalas.map((e) => e.minutosDesdeOrigen));
        const [{ llegada }] = await AppDataSource.query(
            `SELECT to_char($1::timestamp + make_interval(mins => $2), 'YYYY-MM-DD HH24:MI:SS') AS llegada`,
            [data.fechaHoraSalidaProg, minutosTotales],
        );

        // El autobús no puede tener otra corrida activa que se cruce en horario
        // (misma lógica de traslape que el trigger de conductores)
        const traslape = await AppDataSource.query(
            `SELECT c.id_corrida
               FROM asignacion_unidad au
               JOIN corrida c ON c.id_corrida = au.id_corrida
              WHERE au.id_autobus = $1
                AND au.estado_asignacion = 'ASIGNADA'
                AND c.estado NOT IN ('CANCELADA', 'FINALIZADA')
                AND $2::timestamp < c.fecha_hora_llegada_prog
                AND $3::timestamp > c.fecha_hora_salida_prog
              LIMIT 1`,
            [data.idAutobus, data.fechaHoraSalidaProg, llegada],
        );
        if (traslape.length > 0) {
            throw solicitudInvalida(
                `El autobús ${autobus.numeroEconomico} ya está asignado a la corrida ${traslape[0].id_corrida} en ese horario`,
            );
        }

        return { ruta, autobus, fechaHoraSalidaProg: data.fechaHoraSalidaProg, fechaHoraLlegadaProg: llegada as string };
    }

    // Endpoint 1: confirma el borrador. Corrida + autobús + conductores + andenes en UNA transacción:
    // si cualquier regla o trigger rechaza algo, no se guarda nada.
    async crear(data: CrearCorridaInput): Promise<Corrida> {
        const { ruta, fechaHoraLlegadaProg } = await this.validar(data);
        const conductores = data.conductores ?? [];
        const andenesPedidos = data.andenes ?? [];

        // Reglas de la API sobre el borrador completo, antes de abrir la transacción
        const aceptados: AsignarConductorInput[] = [];
        for (const c of conductores) {
            const conductor = await conductorRepository.findOneBy({ idConductor: c.idConductor });
            if (!conductor) throw noEncontrado("El conductor", c.idConductor);
            reglasConductor(aceptados, c);
            aceptados.push(c);
        }
        const reservadas: { idTerminal: number; numero: number }[] = [];
        for (const a of andenesPedidos) {
            const anden = await andenRepository.findOne({ where: { idAnden: a.idAnden }, relations: { terminal: true } });
            if (!anden) throw noEncontrado("El andén", a.idAnden);
            reglasAnden(ruta, anden, reservadas);
            reservadas.push({ idTerminal: anden.idTerminal, numero: anden.numero });
        }

        const idCorrida = await AppDataSource.transaction(async (manager) => {
            const corrida = await manager.save(manager.create(Corrida, {
                idRuta: data.idRuta,
                tipoServicio: data.tipoServicio,
                fechaHoraSalidaProg: data.fechaHoraSalidaProg,
                fechaHoraLlegadaProg,
            }));
            await manager.save(manager.create(AsignacionUnidad, { idCorrida: corrida.idCorrida, idAutobus: data.idAutobus }));

            // Cada INSERT detona su trigger: licencia/traslape/descanso y cupo de andén
            for (const c of conductores) {
                await manager.save(manager.create(AsignacionConductor, { idCorrida: corrida.idCorrida, ...c }));
            }
            for (const a of andenesPedidos) {
                await manager.save(manager.create(AsignacionAnden, { idCorrida: corrida.idCorrida, ...a }));
            }
            return corrida.idCorrida;
        });

        return this.obtener(idCorrida);
    }

    // Endpoint 2: el UPDATE detona trg_after_cancelar_corrida
    async cancelar(idCorrida: number): Promise<Corrida> {
        const corrida = await corridaRepository.findOneBy({ idCorrida });
        if (!corrida) throw noEncontrado("La corrida", idCorrida);
        if (corrida.estado === "CANCELADA") throw solicitudInvalida("La corrida ya está cancelada");
        if (corrida.estado === "FINALIZADA") throw solicitudInvalida("No se puede cancelar una corrida finalizada");

        await corridaRepository.update({ idCorrida }, { estado: "CANCELADA" });
        return this.obtener(idCorrida);
    }

    // Endpoint 3: el INSERT detona trg_before_asignar_conductor
    async asignarConductor(idCorrida: number, data: AsignarConductorInput) {
        await this.corridaOperable(idCorrida);

        const conductor = await conductorRepository.findOneBy({ idConductor: data.idConductor });
        if (!conductor) throw noEncontrado("El conductor", data.idConductor);

        const activas = await asignacionConductorRepository.findBy({ idCorrida, estadoAsignacion: "ASIGNADA" });
        reglasConductor(activas, data);

        const asignacion = await asignacionConductorRepository.save(
            asignacionConductorRepository.create({ idCorrida, idConductor: data.idConductor, rol: data.rol }),
        );
        return asignacionConductorRepository.findOne({
            where: { idAsignacionConductor: asignacion.idAsignacionConductor },
            relations: { conductor: true },
        });
    }

    // PATCH /api/corridas/:id/conductores/:idAsignacion/quitar
    // Quita un conductor asignado por error. No se borra: queda LIBERADO con su fecha (historial),
    // igual que hace el trigger al cancelar una corrida. Así se puede asignar a otro en ese rol.
    async quitarConductor(idCorrida: number, idAsignacionConductor: number) {
        await this.corridaOperable(idCorrida);
        const asignacion = await asignacionConductorRepository.findOneBy({ idAsignacionConductor, idCorrida });
        if (!asignacion) throw noEncontrado("La asignación de conductor", idAsignacionConductor);
        if (asignacion.estadoAsignacion !== "ASIGNADA") throw solicitudInvalida("Ese conductor ya estaba liberado");
        await asignacionConductorRepository.update(
            { idAsignacionConductor },
            { estadoAsignacion: "LIBERADO", fechaLiberacion: () => "CURRENT_TIMESTAMP" },
        );
        return asignacionConductorRepository.findOne({ where: { idAsignacionConductor }, relations: { conductor: true } });
    }

    // Endpoint 4: el INSERT detona trg_before_asignar_anden
    async asignarAnden(idCorrida: number, data: AsignarAndenInput) {
        const corrida = await this.corridaOperable(idCorrida);

        const anden = await andenRepository.findOne({ where: { idAnden: data.idAnden }, relations: { terminal: true } });
        if (!anden) throw noEncontrado("El andén", data.idAnden);

        const ruta = await rutaRepository.findOne({ where: { idRuta: corrida.idRuta }, relations: { escalas: true } });
        if (!ruta) throw noEncontrado("La ruta", corrida.idRuta);
        const reservas = await asignacionAndenRepository.find({
            where: { idCorrida, estadoOcupacion: In(OCUPACION_ACTIVA) },
            relations: { anden: true },
        });
        reglasAnden(ruta, anden, reservas.map((r) => ({ idTerminal: r.anden.idTerminal, numero: r.anden.numero })));

        const asignacion = await asignacionAndenRepository.save(
            asignacionAndenRepository.create({
                idCorrida,
                idAnden: data.idAnden,
                horaInicioProg: data.horaInicioProg,
                horaFinProg: data.horaFinProg,
            }),
        );
        return asignacionAndenRepository.findOne({
            where: { idAsignacionAnden: asignacion.idAsignacionAnden },
            relations: { anden: { terminal: true } },
        });
    }

    // PATCH /api/corridas/:id/andenes/:idAsignacion/cancelar
    // Cancela una reserva de andén hecha por error. No se borra: queda como CANCELADA en el historial
    // y libera el cupo (el trigger de cupo solo cuenta PROGRAMADA y OCUPADA).
    async cancelarAnden(idCorrida: number, idAsignacionAnden: number) {
        await this.corridaOperable(idCorrida);
        const reserva = await asignacionAndenRepository.findOneBy({ idAsignacionAnden, idCorrida });
        if (!reserva) throw noEncontrado("La reserva de andén", idAsignacionAnden);
        if (reserva.estadoOcupacion !== "PROGRAMADA") {
            throw solicitudInvalida(`Solo se puede cancelar una reserva PROGRAMADA; esta está ${reserva.estadoOcupacion}`);
        }
        await asignacionAndenRepository.update({ idAsignacionAnden }, { estadoOcupacion: "CANCELADA" });
        return asignacionAndenRepository.findOne({ where: { idAsignacionAnden }, relations: { anden: { terminal: true } } });
    }

    // GET /api/corridas/:id/andenes-disponibles
    async andenesDisponibles(idCorrida: number) {
        const corrida = await corridaRepository.findOne({
            where: { idCorrida },
            relations: { ruta: { escalas: { terminal: true } }, asignacionesAnden: { anden: true } },
        });
        if (!corrida) throw noEncontrado("La corrida", idCorrida);
        const propias = corrida.asignacionesAnden.filter((a) => OCUPACION_ACTIVA.includes(a.estadoOcupacion));
        return this.disponibilidad(corrida.ruta, corrida.fechaHoraSalidaProg, propias);
    }

    // GET /api/andenes/disponibilidad?idRuta=&salida=  (para el borrador, que aún no existe)
    async andenesDisponiblesPorRuta(idRuta: number, salida: string) {
        const ruta = await rutaRepository.findOne({ where: { idRuta }, relations: { escalas: { terminal: true } } });
        if (!ruta) throw noEncontrado("La ruta", idRuta);
        return this.disponibilidad(ruta, salida, []);
    }

    // Por cada terminal de la ruta: qué operación hace el autobús, a qué hora pasa, la ventana sugerida,
    // si la corrida ya tiene andén ahí y los andenes compatibles con sus reservas activas (de todas las
    // corridas), para que el frontend calcule la ocupación con la misma regla que el trigger.
    private async disponibilidad(ruta: Ruta, salida: string, propias: AsignacionAnden[]) {
        const escalas = [...ruta.escalas].sort((a, b) => a.orden - b.orden);
        const andenes = await andenRepository.find({
            where: { idTerminal: In(escalas.map((e) => e.idTerminal)) },
            order: { numero: "ASC" },
        });
        const reservas = andenes.length
            ? await asignacionAndenRepository.find({
                where: { idAnden: In(andenes.map((a) => a.idAnden)), estadoOcupacion: In(OCUPACION_ACTIVA) },
                order: { horaInicioProg: "ASC" },
            })
            : [];

        return escalas.map((e) => {
            const operacion = operacionDeEscala(e.orden, escalas.length);
            const paso = sumarMinutos(salida, e.minutosDesdeOrigen);
            const reservaActual = propias.find((a) => a.anden.idTerminal === e.idTerminal);
            return {
                orden: e.orden,
                terminal: e.terminal,
                operacion,
                paso,
                ventanaSugerida: {
                    inicio: sumarMinutos(paso, -VENTANA_ANDEN.antes),
                    fin: sumarMinutos(paso, VENTANA_ANDEN.despues),
                },
                reservaActual: reservaActual ?? null,
                andenes: andenes
                    .filter((a) => a.idTerminal === e.idTerminal && a.tipoOperacion === operacion)
                    .map((a) => ({
                        idAnden: a.idAnden,
                        numero: a.numero,
                        tipoOperacion: a.tipoOperacion,
                        cupoMaximo: a.cupoMaximo,
                        reservas: reservas
                            .filter((r) => r.idAnden === a.idAnden)
                            .map((r) => ({
                                idAsignacionAnden: r.idAsignacionAnden,
                                idCorrida: r.idCorrida,
                                horaInicioProg: r.horaInicioProg,
                                horaFinProg: r.horaFinProg,
                            })),
                    })),
            };
        });
    }

    private async corridaOperable(idCorrida: number): Promise<Corrida> {
        const corrida = await corridaRepository.findOneBy({ idCorrida });
        if (!corrida) throw noEncontrado("La corrida", idCorrida);
        if (corrida.estado === "CANCELADA" || corrida.estado === "FINALIZADA") {
            throw solicitudInvalida(`La corrida está ${corrida.estado} y no admite cambios`);
        }
        return corrida;
    }
}

export const corridaService = new CorridaService();
