import { solicitudInvalida } from "./http-error.js";

export const esEnteroPositivo = (valor: unknown): valor is number =>
    typeof valor === "number" && Number.isInteger(valor) && valor > 0;

export const esNumeroPositivo = (valor: unknown): valor is number =>
    typeof valor === "number" && Number.isFinite(valor) && valor > 0;

export const esNumeroNoNegativo = (valor: unknown): valor is number =>
    typeof valor === "number" && Number.isFinite(valor) && valor >= 0;

export const esTextoNoVacio = (valor: unknown): valor is string =>
    typeof valor === "string" && valor.trim().length > 0;

// Acepta "2026-12-20 08:00", "2026-12-20T08:00" o con segundos
export const esFechaHora = (valor: unknown): valor is string =>
    typeof valor === "string" && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(valor);

export const esUnoDe = <T extends string>(lista: readonly T[], valor: unknown): valor is T =>
    typeof valor === "string" && (lista as readonly string[]).includes(valor);

// Convierte el :id de la URL a número o responde 400
export const idDeRuta = (valor: string | string[] | undefined, nombre = "id"): number => {
    const id = Number(valor);
    if (!Number.isInteger(id) || id <= 0) {
        throw solicitudInvalida(`El parámetro '${nombre}' debe ser un entero positivo`);
    }
    return id;
};
