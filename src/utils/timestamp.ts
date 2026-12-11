import type { ValueTransformer } from "typeorm";

const dos = (n: number) => String(n).padStart(2, "0");

// TypeORM convierte las columnas TIMESTAMP en objetos Date. Este transformer las regresa
// al texto "YYYY-MM-DD HH:mm:ss" con la misma hora que está guardada en PostgreSQL,
// sin importar la zona horaria del servidor (Docker en UTC o Windows en hora de México).
export const timestamp: ValueTransformer = {
    to: (valor: unknown) => valor,
    from: (valor: Date | string | null) => {
        if (valor === null || valor === undefined) return valor;
        if (typeof valor === "string") return valor.slice(0, 19).replace("T", " ");
        return `${valor.getFullYear()}-${dos(valor.getMonth() + 1)}-${dos(valor.getDate())} `
            + `${dos(valor.getHours())}:${dos(valor.getMinutes())}:${dos(valor.getSeconds())}`;
    },
};
