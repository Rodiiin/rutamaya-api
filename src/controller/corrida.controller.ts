import type { Request, Response } from "express";
import { corridaService } from "../service/corrida.service.js";
import { TIPOS_SERVICIO, ROLES_CONDUCTOR } from "../entity/enums.js";
import { esEnteroPositivo, esFechaHora, esUnoDe, idDeRuta } from "../utils/validaciones.js";
import { solicitudInvalida } from "../utils/http-error.js";

// GET /api/corridas
export const listarCorridas = async (_req: Request, res: Response) => {
    const corridas = await corridaService.listar();
    res.json({ message: "Corridas registradas", status: 200, data: corridas });
};

// GET /api/corridas/:id
export const obtenerCorrida = async (req: Request, res: Response) => {
    const corrida = await corridaService.obtener(idDeRuta(req.params.id));
    res.json({ message: "Detalle de la corrida", status: 200, data: corrida });
};

// PATCH /api/corridas/:id/conductores/:idAsignacion/quitar
export const quitarConductor = async (req: Request, res: Response) => {
    const asignacion = await corridaService.quitarConductor(
        idDeRuta(req.params.id), idDeRuta(req.params.idAsignacion, "idAsignacion"),
    );
    res.json({ message: "Conductor quitado de la corrida", status: 200, data: asignacion });
};

// PATCH /api/corridas/:id/andenes/:idAsignacion/cancelar
export const cancelarAnden = async (req: Request, res: Response) => {
    const reserva = await corridaService.cancelarAnden(
        idDeRuta(req.params.id), idDeRuta(req.params.idAsignacion, "idAsignacion"),
    );
    res.json({ message: "Reserva de andén cancelada", status: 200, data: reserva });
};

// GET /api/corridas/:id/andenes-disponibles
export const andenesDisponibles = async (req: Request, res: Response) => {
    const terminales = await corridaService.andenesDisponibles(idDeRuta(req.params.id));
    res.json({ message: "Andenes por terminal de la ruta", status: 200, data: terminales });
};

// Valida y normaliza los datos base de una corrida (se usa en validar y en crear)
const datosCorrida = (body: any) => {
    const { idRuta, idAutobus, tipoServicio, fechaHoraSalidaProg } = body ?? {};
    if (!esEnteroPositivo(idRuta) || !esEnteroPositivo(idAutobus)) {
        throw solicitudInvalida("Se requieren 'idRuta' e 'idAutobus' (enteros positivos)");
    }
    if (!esUnoDe(TIPOS_SERVICIO, tipoServicio)) {
        throw solicitudInvalida(`'tipoServicio' debe ser uno de: ${TIPOS_SERVICIO.join(", ")}`);
    }
    if (!esFechaHora(fechaHoraSalidaProg)) {
        throw solicitudInvalida("'fechaHoraSalidaProg' debe tener formato 'YYYY-MM-DD HH:mm'");
    }
    return { idRuta, idAutobus, tipoServicio, fechaHoraSalidaProg };
};

// POST /api/corridas/validar: revisa ruta, autobús y horario sin guardar (paso previo al borrador)
export const validarCorrida = async (req: Request, res: Response) => {
    const v = await corridaService.validar(datosCorrida(req.body));
    res.json({
        message: "El autobús está disponible en ese horario",
        status: 200,
        data: { fechaHoraSalidaProg: v.fechaHoraSalidaProg, fechaHoraLlegadaProg: v.fechaHoraLlegadaProg, autobus: v.autobus, ruta: v.ruta },
    });
};

// GET /api/andenes/disponibilidad?idRuta=1&salida=2026-12-20 08:00
export const andenesPorRuta = async (req: Request, res: Response) => {
    const idRuta = idDeRuta(String(req.query.idRuta ?? ""), "idRuta");
    const salida = String(req.query.salida ?? "");
    if (!esFechaHora(salida)) throw solicitudInvalida("'salida' debe tener formato 'YYYY-MM-DD HH:mm'");
    const terminales = await corridaService.andenesDisponiblesPorRuta(idRuta, salida);
    res.json({ message: "Andenes por terminal de la ruta", status: 200, data: terminales });
};

// 1. POST /api/corridas
// Confirma la corrida. Opcionalmente trae los conductores y andenes del borrador;
// todo se guarda en una sola transacción.
export const crearCorrida = async (req: Request, res: Response) => {
    const base = datosCorrida(req.body);
    const { conductores = [], andenes = [] } = req.body ?? {};

    if (!Array.isArray(conductores) || !Array.isArray(andenes)) {
        throw solicitudInvalida("'conductores' y 'andenes' deben ser listas");
    }
    conductores.forEach((c: any, i: number) => {
        if (!esEnteroPositivo(c?.idConductor) || !esUnoDe(ROLES_CONDUCTOR, c?.rol)) {
            throw solicitudInvalida(`conductores[${i}] necesita 'idConductor' y 'rol' (${ROLES_CONDUCTOR.join(" o ")})`);
        }
    });
    andenes.forEach((a: any, i: number) => {
        if (!esEnteroPositivo(a?.idAnden) || !esFechaHora(a?.horaInicioProg) || !esFechaHora(a?.horaFinProg)) {
            throw solicitudInvalida(`andenes[${i}] necesita 'idAnden', 'horaInicioProg' y 'horaFinProg'`);
        }
    });

    const corrida = await corridaService.crear({
        ...base,
        conductores: conductores.map((c: any) => ({ idConductor: c.idConductor, rol: c.rol })),
        andenes: andenes.map((a: any) => ({ idAnden: a.idAnden, horaInicioProg: a.horaInicioProg, horaFinProg: a.horaFinProg })),
    });
    res.status(201).json({ message: `Corrida #${corrida.idCorrida} programada`, status: 201, data: corrida });
};

// 2. PATCH /api/corridas/:id/cancelar
export const cancelarCorrida = async (req: Request, res: Response) => {
    const corrida = await corridaService.cancelar(idDeRuta(req.params.id));
    res.json({
        message: "Corrida cancelada: boletos cancelados, conductor/unidad/andén liberados y equipaje en devolución",
        status: 200,
        data: corrida,
    });
};

// 3. POST /api/corridas/:id/asignar-conductor
export const asignarConductor = async (req: Request, res: Response) => {
    const idCorrida = idDeRuta(req.params.id);
    const { idConductor, rol } = req.body ?? {};

    if (!esEnteroPositivo(idConductor)) throw solicitudInvalida("Se requiere 'idConductor' (entero positivo)");
    if (!esUnoDe(ROLES_CONDUCTOR, rol)) throw solicitudInvalida(`'rol' debe ser uno de: ${ROLES_CONDUCTOR.join(", ")}`);

    const asignacion = await corridaService.asignarConductor(idCorrida, { idConductor, rol });
    res.status(201).json({ message: "Conductor asignado a la corrida", status: 201, data: asignacion });
};

// 4. POST /api/corridas/:id/asignar-anden
export const asignarAnden = async (req: Request, res: Response) => {
    const idCorrida = idDeRuta(req.params.id);
    const { idAnden, horaInicioProg, horaFinProg } = req.body ?? {};

    if (!esEnteroPositivo(idAnden)) throw solicitudInvalida("Se requiere 'idAnden' (entero positivo)");
    if (!esFechaHora(horaInicioProg) || !esFechaHora(horaFinProg)) {
        throw solicitudInvalida("'horaInicioProg' y 'horaFinProg' deben tener formato 'YYYY-MM-DD HH:mm'");
    }

    const asignacion = await corridaService.asignarAnden(idCorrida, { idAnden, horaInicioProg, horaFinProg });
    res.status(201).json({ message: "Andén reservado para la corrida", status: 201, data: asignacion });
};
