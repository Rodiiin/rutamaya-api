import type { TipoServicio, TipoDescuento } from "../entity/enums.js";

// Precio por kilómetro según el tipo de servicio (MXN)
export const TARIFA_POR_KM: Record<TipoServicio, number> = {
    ECONOMICO: 1.8,
    PRIMERA_CLASE: 2.4,
    EJECUTIVO: 3.0,
};

// Porcentaje de descuento (0.5 = 50 %)
export const DESCUENTOS: Record<TipoDescuento, number> = {
    NINGUNO: 0,
    ESTUDIANTE: 0.5,
    INAPAM: 0.5,
    MENOR: 0.3,
    VIAJE_REDONDO: 0.1,
};

// precio = km del tramo × tarifa del servicio × (1 − descuento), redondeado a centavos
export const calcularPrecio = (km: number, servicio: TipoServicio, descuento: TipoDescuento): number =>
    Math.round(km * TARIFA_POR_KM[servicio] * (1 - DESCUENTOS[descuento]) * 100) / 100;
