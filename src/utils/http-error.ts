// Error de negocio con código HTTP. Lo lanzan los services y lo responde el error.handler
export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

export const noEncontrado = (recurso: string, id: number) =>
    new HttpError(404, `${recurso} con id ${id} no existe`);

export const solicitudInvalida = (mensaje: string) => new HttpError(400, mensaje);
