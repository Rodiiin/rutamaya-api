import { Router } from "express";
import { obtenerCatalogos } from "../controller/catalogo.controller.js";

const router = Router();

router.get("/catalogos", obtenerCatalogos);

export default router;
