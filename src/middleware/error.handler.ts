import type { NextFunction, Request, Response } from "express";
import { QueryFailedError } from "typeorm";
import { HttpError } from "../utils/http-error.js";

type PgError = Error & { code?: string; detail?: string };

const responder = (res: Response, status: number, message: string) =>
    res.status(status).json({ message, status, data: null });

// Equivalente al @ControllerAdvice de Spring: todos los errores terminan aquí
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
        return responder(res, err.status, err.message);
    }

    if (err?.type === "entity.parse.failed") {
        return responder(res, 400, "El cuerpo de la petición no es un JSON válido");
    }

    if (err instanceof QueryFailedError) {
        const pgError = err.driverError as PgError;
        switch (pgError.code) {
            case "P0001": // RAISE EXCEPTION de un trigger
                return responder(res, 400, pgError.message);
            case "23503": // FK inexistente
                return responder(res, 400, `Referencia inexistente: ${pgError.detail ?? pgError.message}`);
            case "23505": // UNIQUE duplicado (ej. talón)
                return responder(res, 409, `Valor duplicado: ${pgError.detail ?? pgError.message}`);
            case "23514": // CHECK
                return responder(res, 400, `Los datos no cumplen una regla de la base de datos: ${pgError.message}`);
            case "22P02": // valor inválido para un ENUM / tipo
            case "22007": // fecha mal formada
            case "22008": // fecha fuera de rango
                return responder(res, 400, `Valor inválido: ${pgError.message}`);
        }
    }

    console.error(err);
    return responder(res, 500, "Error interno del servidor");
};
