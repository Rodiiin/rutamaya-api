import { Router } from "express";
import {
    listarCorridas, obtenerCorrida, andenesDisponibles, cancelarAnden, quitarConductor, validarCorrida, andenesPorRuta, crearCorrida, cancelarCorrida, asignarConductor, asignarAnden,
} from "../controller/corrida.controller.js";

const router = Router();

router.get("/corridas", listarCorridas);
router.post("/corridas/validar", validarCorrida);                        // antes de guardar
router.get("/andenes/disponibilidad", andenesPorRuta);                   // para el borrador
router.get("/corridas/:id", obtenerCorrida);
router.get("/corridas/:id/andenes-disponibles", andenesDisponibles);
router.post("/corridas", crearCorrida);                                  // 1
router.patch("/corridas/:id/cancelar", cancelarCorrida);                 // 2
router.post("/corridas/:id/asignar-conductor", asignarConductor);        // 3
router.post("/corridas/:id/asignar-anden", asignarAnden);                // 4
router.patch("/corridas/:id/andenes/:idAsignacion/cancelar", cancelarAnden);
router.patch("/corridas/:id/conductores/:idAsignacion/quitar", quitarConductor);

export default router;
