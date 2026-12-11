import {
    rutaRepository, autobusRepository, conductorRepository, andenRepository, pasajeroRepository,
} from "../repository/index.js";
import { TARIFA_POR_KM, DESCUENTOS } from "../utils/tarifas.js";

// Datos para llenar los selects del frontend
class CatalogoService {
    async obtenerTodos() {
        const [rutas, autobuses, conductores, andenes, pasajeros] = await Promise.all([
            rutaRepository.find({
                relations: { escalas: { terminal: true } },
                order: { idRuta: "ASC", escalas: { orden: "ASC" } },
            }),
            autobusRepository.find({
                relations: { asientos: true },
                order: { idAutobus: "ASC", asientos: { numero: "ASC" } },
            }),
            conductorRepository.find({ order: { idConductor: "ASC" } }),
            andenRepository.find({ relations: { terminal: true }, order: { idTerminal: "ASC", numero: "ASC" } }),
            pasajeroRepository.find({ order: { idPasajero: "ASC" } }),
        ]);
        // Las tarifas van para que el frontend muestre el precio estimado antes de comprar
        return { rutas, autobuses, conductores, andenes, pasajeros, tarifas: { porKm: TARIFA_POR_KM, descuentos: DESCUENTOS } };
    }
}

export const catalogoService = new CatalogoService();
