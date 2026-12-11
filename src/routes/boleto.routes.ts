import { Router } from "express";
import { obtenerBoleto, venderBoleto, cambiarAsiento } from "../controller/boleto.controller.js";

const router = Router();

router.get("/boletos/:id", obtenerBoleto);                               // consulta por folio
router.post("/boletos", venderBoleto);                                   // 5
router.patch("/boletos/:id/cambiar-asiento", cambiarAsiento);            // 6

export default router;
