import { boletoRepository, corridaRepository, equipajeRepository } from "../repository/index.js";
import { Equipaje } from "../entity/Equipaje.js";
import type { EstadoEquipaje } from "../entity/enums.js";
import { noEncontrado, solicitudInvalida } from "../utils/http-error.js";

export interface DocumentarEquipajeInput {
    descripcion: string;
    peso: number;
    talon?: string;
}

export interface CambiarEstadoInput {
    estado: EstadoEquipaje;
    talon?: string;          // talón que presenta el pasajero (obligatorio para ENTREGADO)
    observacion?: string;
}

class EquipajeService {
    async obtener(idEquipaje: number): Promise<Equipaje> {
        const equipaje = await equipajeRepository.findOne({
            where: { idEquipaje },
            relations: { boleto: { pasajero: true }, historial: true },
            order: { historial: { idHistorial: "ASC" } },
        });
        if (!equipaje) throw noEncontrado("El equipaje", idEquipaje);
        return equipaje;
    }

    // Endpoint 7: documenta una pieza con estado inicial DOCUMENTADO
    async documentar(idBoleto: number, data: DocumentarEquipajeInput): Promise<Equipaje> {
        const boleto = await boletoRepository.findOneBy({ idBoleto });
        if (!boleto) throw noEncontrado("El boleto", idBoleto);
        if (boleto.estado === "CANCELADO") throw solicitudInvalida("No se puede documentar equipaje en un boleto cancelado");

        const corrida = await corridaRepository.findOneBy({ idCorrida: boleto.idCorrida });
        if (corrida?.estado === "CANCELADA" || corrida?.estado === "FINALIZADA") {
            throw solicitudInvalida(`La corrida está ${corrida.estado}`);
        }

        const equipaje = await equipajeRepository.save(equipajeRepository.create({
            idBoleto,
            idCorrida: boleto.idCorrida,
            talon: data.talon ?? this.generarTalon(idBoleto),
            descripcion: data.descripcion,
            peso: data.peso,
        }));
        return this.obtener(equipaje.idEquipaje);
    }

    // Endpoint 8: el UPDATE detona trg_after_update_equipaje (valida entrega + historial)
    async cambiarEstado(idEquipaje: number, data: CambiarEstadoInput): Promise<Equipaje> {
        const equipaje = await equipajeRepository.findOneBy({ idEquipaje });
        if (!equipaje) throw noEncontrado("El equipaje", idEquipaje);
        if (equipaje.estado === data.estado) throw solicitudInvalida(`El equipaje ya está en estado ${data.estado}`);
        if (equipaje.estado === "ENTREGADO") throw solicitudInvalida("El equipaje ya fue entregado");

        const cambios: Partial<Equipaje> = {
            estado: data.estado,
            observacionEstado: data.observacion ?? null,
        };

        // Al entregar: se valida el talón que presenta el pasajero.
        // Si no coincide, validado_por_talon queda en FALSE y el trigger bloquea la entrega.
        if (data.estado === "ENTREGADO") {
            const coincide = data.talon !== undefined && data.talon.trim() === equipaje.talon;
            cambios.validadoPorTalon = coincide;
            await equipajeRepository.update({ idEquipaje }, {
                ...cambios,
                fechaEntrega: coincide ? () => "CURRENT_TIMESTAMP" : null,
            });
        } else {
            await equipajeRepository.update({ idEquipaje }, cambios);
        }

        return this.obtener(idEquipaje);
    }

    // Ej. RM-12-M4K2Z9QX (único por pieza; la columna talon también es UNIQUE)
    private generarTalon(idBoleto: number): string {
        return `RM-${idBoleto}-${Date.now().toString(36).toUpperCase()}`.slice(0, 20);
    }
}

export const equipajeService = new EquipajeService();
