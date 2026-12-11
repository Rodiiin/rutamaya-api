import {
    boletoRepository, corridaRepository, pasajeroRepository, asientoRepository,
    asignacionUnidadRepository, escalaRepository,
} from "../repository/index.js";
import { Boleto } from "../entity/Boleto.js";
import type { TipoDescuento } from "../entity/enums.js";
import { calcularPrecio } from "../utils/tarifas.js";
import { noEncontrado, solicitudInvalida } from "../utils/http-error.js";

export interface VenderBoletoInput {
    idCorrida: number;
    idPasajero: number;
    idAsiento: number;
    ordenEscalaOrigen: number;
    ordenEscalaDestino: number;
    tipoDescuento: TipoDescuento;
}

export interface CambiarAsientoInput {
    idAsiento?: number;
    ordenEscalaOrigen?: number;
    ordenEscalaDestino?: number;
}

class BoletoService {
    // GET /api/boletos/:id  (el folio del boleto es su id)
    async obtener(idBoleto: number): Promise<Boleto> {
        const boleto = await boletoRepository.findOne({
            where: { idBoleto },
            relations: {
                pasajero: true,
                asiento: true,
                corrida: { ruta: { escalas: { terminal: true } }, asignacionesUnidad: { autobus: true } },
                equipajes: true,
            },
            order: { corrida: { ruta: { escalas: { orden: "ASC" } } }, equipajes: { idEquipaje: "ASC" } },
        });
        if (!boleto) throw noEncontrado("El boleto", idBoleto);
        return boleto;
    }

    // Endpoint 5: el INSERT detona trg_before_boleto_traslape
    async vender(data: VenderBoletoInput): Promise<Boleto> {
        const pasajero = await pasajeroRepository.findOneBy({ idPasajero: data.idPasajero });
        if (!pasajero) throw noEncontrado("El pasajero", data.idPasajero);

        const { corrida, km } = await this.validarAsientoYTramo(
            data.idCorrida, data.idAsiento, data.ordenEscalaOrigen, data.ordenEscalaDestino,
        );

        const boleto = await boletoRepository.save(boletoRepository.create({
            ...data,
            precio: calcularPrecio(km, corrida.tipoServicio, data.tipoDescuento),
        }));
        return this.obtener(boleto.idBoleto);
    }

    // Endpoint 6: el UPDATE detona trg_before_boleto_traslape
    async cambiarAsiento(idBoleto: number, data: CambiarAsientoInput): Promise<Boleto> {
        const boleto = await boletoRepository.findOneBy({ idBoleto });
        if (!boleto) throw noEncontrado("El boleto", idBoleto);
        if (boleto.estado === "CANCELADO") throw solicitudInvalida("El boleto está cancelado");

        const cambios = {
            idAsiento: data.idAsiento ?? boleto.idAsiento,
            ordenEscalaOrigen: data.ordenEscalaOrigen ?? boleto.ordenEscalaOrigen,
            ordenEscalaDestino: data.ordenEscalaDestino ?? boleto.ordenEscalaDestino,
        };
        const { corrida, km } = await this.validarAsientoYTramo(
            boleto.idCorrida, cambios.idAsiento, cambios.ordenEscalaOrigen, cambios.ordenEscalaDestino,
        );

        // Si cambió el tramo, cambia el precio
        await boletoRepository.update({ idBoleto }, {
            ...cambios,
            precio: calcularPrecio(km, corrida.tipoServicio, boleto.tipoDescuento),
        });
        return this.obtener(idBoleto);
    }

    // Reglas de la API antes de llegar al trigger:
    // la corrida debe estar activa, el asiento debe ser del autobús asignado
    // y el tramo debe existir en la ruta. El trigger valida el traslape.
    // Devuelve la corrida y los km del tramo para calcular el precio.
    private async validarAsientoYTramo(idCorrida: number, idAsiento: number, origen: number, destino: number) {
        const corrida = await corridaRepository.findOneBy({ idCorrida });
        if (!corrida) throw noEncontrado("La corrida", idCorrida);
        if (corrida.estado === "CANCELADA" || corrida.estado === "FINALIZADA") {
            throw solicitudInvalida(`La corrida está ${corrida.estado}; no se pueden vender ni modificar boletos`);
        }

        const unidad = await asignacionUnidadRepository.findOneBy({ idCorrida, estadoAsignacion: "ASIGNADA" });
        if (!unidad) throw solicitudInvalida("La corrida no tiene autobús asignado");

        const asiento = await asientoRepository.findOneBy({ idAsiento });
        if (!asiento) throw noEncontrado("El asiento", idAsiento);
        if (asiento.idAutobus !== unidad.idAutobus) {
            throw solicitudInvalida(`El asiento ${idAsiento} no pertenece al autobús asignado a la corrida`);
        }

        const escalas = await escalaRepository.findBy({ idRuta: corrida.idRuta });
        const escalaOrigen = escalas.find((e) => e.orden === origen);
        const escalaDestino = escalas.find((e) => e.orden === destino);
        if (!escalaOrigen || !escalaDestino || destino <= origen) {
            throw solicitudInvalida(`Tramo inválido: la ruta tiene escalas 1 a ${escalas.length} y el destino debe ser mayor al origen`);
        }

        return { corrida, km: escalaDestino.distanciaKm - escalaOrigen.distanciaKm };
    }
}

export const boletoService = new BoletoService();
