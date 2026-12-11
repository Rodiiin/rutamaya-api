import type { Request, Response } from "express";
import { equipajeService } from "../service/equipaje.service.js";
import { ESTADOS_EQUIPAJE } from "../entity/enums.js";
import { esNumeroPositivo, esTextoNoVacio, esUnoDe, idDeRuta } from "../utils/validaciones.js";
import { solicitudInvalida } from "../utils/http-error.js";

// GET /api/equipaje/:id
export const obtenerEquipaje = async (req: Request, res: Response) => {
    const equipaje = await equipajeService.obtener(idDeRuta(req.params.id));
    res.json({ message: "Detalle del equipaje con su historial", status: 200, data: equipaje });
};

// 7. POST /api/boletos/:id/equipaje
export const documentarEquipaje = async (req: Request, res: Response) => {
    const idBoleto = idDeRuta(req.params.id);
    const { descripcion, peso, talon } = req.body ?? {};

    if (!esTextoNoVacio(descripcion)) throw solicitudInvalida("Se requiere 'descripcion'");
    if (!esNumeroPositivo(peso)) throw solicitudInvalida("Se requiere 'peso' (número > 0)");
    if (talon !== undefined && !esTextoNoVacio(talon)) throw solicitudInvalida("'talon' debe ser texto");

    const equipaje = await equipajeService.documentar(idBoleto, {
        descripcion: descripcion.trim(),
        peso,
        ...(talon !== undefined && { talon: talon.trim() }),
    });
    res.status(201).json({ message: "Equipaje documentado", status: 201, data: equipaje });
};

// 8. PATCH /api/equipaje/:id/estado
export const cambiarEstadoEquipaje = async (req: Request, res: Response) => {
    const idEquipaje = idDeRuta(req.params.id);
    const { estado, talon, observacion } = req.body ?? {};

    if (!esUnoDe(ESTADOS_EQUIPAJE, estado)) {
        throw solicitudInvalida(`'estado' debe ser uno de: ${ESTADOS_EQUIPAJE.join(", ")}`);
    }
    if (talon !== undefined && typeof talon !== "string") throw solicitudInvalida("'talon' debe ser texto");
    if (observacion !== undefined && typeof observacion !== "string") throw solicitudInvalida("'observacion' debe ser texto");

    const equipaje = await equipajeService.cambiarEstado(idEquipaje, {
        estado,
        ...(talon !== undefined && { talon }),
        ...(observacion !== undefined && { observacion }),
    });
    res.json({ message: `Equipaje actualizado a ${estado}`, status: 200, data: equipaje });
};
