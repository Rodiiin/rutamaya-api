import type { ValueTransformer } from "typeorm";

// PostgreSQL devuelve NUMERIC como texto ("450.00"); esto lo convierte a number
export const numeric: ValueTransformer = {
    to: (valor: number | null | undefined) => valor,
    from: (valor: string | null) => (valor === null ? null : Number(valor)),
};
