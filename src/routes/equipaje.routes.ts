import { Router } from "express";
import { obtenerEquipaje, documentarEquipaje, cambiarEstadoEquipaje } from "../controller/equipaje.controller.js";

const router = Router();

router.get("/equipaje/:id", obtenerEquipaje);
router.post("/boletos/:id/equipaje", documentarEquipaje);                // 7
router.patch("/equipaje/:id/estado", cambiarEstadoEquipaje);             // 8

export default router;
