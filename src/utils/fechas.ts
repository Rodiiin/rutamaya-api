import type { TipoOperacion } from "../entity/enums.js";

// Suma minutos a un TIMESTAMP en texto "YYYY-MM-DD HH:mm:ss" sin pasar por la zona horaria
export const sumarMinutos = (ts: string, minutos: number): string => {
    const fecha = new Date(`${String(ts).slice(0, 19).replace(" ", "T")}Z`);
    fecha.setUTCMinutes(fecha.getUTCMinutes() + minutos);
    return fecha.toISOString().slice(0, 19).replace("T", " ");
};

// Qué hace el autobús en cada escala: sube gente en el origen, baja en el destino final
// y en las intermedias hace las dos cosas (escala)
export const operacionDeEscala = (orden: number, totalEscalas: number): TipoOperacion =>
    orden === 1 ? "ABORDAJE" : orden === totalEscalas ? "DESCENSO" : "ESCALA";

// Ventana sugerida de ocupación del andén: 30 min antes a 15 min después del paso del autobús
export const VENTANA_ANDEN = { antes: 30, despues: 15 };
