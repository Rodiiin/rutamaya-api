import type { Request, Response } from "express";
import { boletoService } from "../service/boleto.service.js";
import type { CambiarAsientoInput } from "../service/boleto.service.js";
import { TIPOS_DESCUENTO } from "../entity/enums.js";
import { esEnteroPositivo, esUnoDe, idDeRuta } from "../utils/validaciones.js";
import { solicitudInvalida } from "../utils/http-error.js";

// GET /api/boletos/:id  (consulta por folio)
export const obtenerBoleto = async (req: Request, res: Response) => {
    const boleto = await boletoService.obtener(idDeRuta(req.params.id, "folio"));
    res.json({ message: "Detalle del boleto", status: 200, data: boleto });
};

// 5. POST /api/boletos  (el precio lo calcula el backend)
export const venderBoleto = async (req: Request, res: Response) => {
    const { idCorrida, idPasajero, idAsiento, ordenEscalaOrigen, ordenEscalaDestino, tipoDescuento = "NINGUNO" } = req.body ?? {};

    if (![idCorrida, idPasajero, idAsiento, ordenEscalaOrigen, ordenEscalaDestino].every(esEnteroPositivo)) {
        throw solicitudInvalida("Se requieren 'idCorrida', 'idPasajero', 'idAsiento', 'ordenEscalaOrigen' y 'ordenEscalaDestino' (enteros positivos)");
    }
    if (!esUnoDe(TIPOS_DESCUENTO, tipoDescuento)) {
        throw solicitudInvalida(`'tipoDescuento' debe ser uno de: ${TIPOS_DESCUENTO.join(", ")}`);
    }

    const boleto = await boletoService.vender({
        idCorrida, idPasajero, idAsiento, ordenEscalaOrigen, ordenEscalaDestino, tipoDescuento,
    });
    res.status(201).json({ message: `Boleto vendido por $${boleto.precio.toFixed(2)}`, status: 201, data: boleto });
};

// 6. PATCH /api/boletos/:id/cambiar-asiento
export const cambiarAsiento = async (req: Request, res: Response) => {
    const idBoleto = idDeRuta(req.params.id);
    const { idAsiento, ordenEscalaOrigen, ordenEscalaDestino } = req.body ?? {};
    const cambios: CambiarAsientoInput = {};

    for (const [campo, valor] of Object.entries({ idAsiento, ordenEscalaOrigen, ordenEscalaDestino })) {
        if (valor === undefined) continue;
        if (!esEnteroPositivo(valor)) throw solicitudInvalida(`'${campo}' debe ser un entero positivo`);
        cambios[campo as keyof CambiarAsientoInput] = valor;
    }
    if (Object.keys(cambios).length === 0) {
        throw solicitudInvalida("Envía al menos uno: 'idAsiento', 'ordenEscalaOrigen' u 'ordenEscalaDestino'");
    }

    const boleto = await boletoService.cambiarAsiento(idBoleto, cambios);
    res.json({ message: "Boleto reubicado", status: 200, data: boleto });
};
