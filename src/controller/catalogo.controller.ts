import type { Request, Response } from "express";
import { catalogoService } from "../service/catalogo.service.js";

// GET /api/catalogos
export const obtenerCatalogos = async (_req: Request, res: Response) => {
    const catalogos = await catalogoService.obtenerTodos();
    res.json({ message: "Catálogos", status: 200, data: catalogos });
};
