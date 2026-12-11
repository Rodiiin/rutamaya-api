import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Corrida } from "./Corrida.js";
import { Pasajero } from "./Pasajero.js";
import { Asiento } from "./Asiento.js";
import { Equipaje } from "./Equipaje.js";
import { TIPOS_DESCUENTO, ESTADOS_BOLETO } from "./enums.js";
import type { TipoDescuento, EstadoBoleto } from "./enums.js";
import { numeric } from "../utils/numeric.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("boleto")
export class Boleto {
    @PrimaryGeneratedColumn({ name: "id_boleto" })
    idBoleto!: number;

    @Column({ type: "int", name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "int", name: "id_pasajero" })
    idPasajero!: number;

    @Column({ type: "int", name: "id_asiento" })
    idAsiento!: number;

    // Número de "orden" de la escala donde sube / baja (tabla escala)
    @Column({ type: "int", name: "orden_escala_origen" })
    ordenEscalaOrigen!: number;

    @Column({ type: "int", name: "orden_escala_destino" })
    ordenEscalaDestino!: number;

    @Column({ type: "enum", enum: TIPOS_DESCUENTO, enumName: "tipo_descuento", name: "tipo_descuento", default: "NINGUNO" })
    tipoDescuento!: TipoDescuento;

    @Column({ type: "numeric", precision: 10, scale: 2, transformer: numeric })
    precio!: number;

    @Column({ type: "enum", enum: ESTADOS_BOLETO, enumName: "estado_boleto", default: "EMITIDO" })
    estado!: EstadoBoleto;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_compra", default: () => "CURRENT_TIMESTAMP" })
    fechaCompra!: string;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_cancelacion", nullable: true })
    fechaCancelacion!: string | null;

    @Column({ type: "numeric", precision: 10, scale: 2, name: "monto_reembolso", nullable: true, transformer: numeric })
    montoReembolso!: number | null;

    @ManyToOne(() => Corrida, (c) => c.boletos)
    @JoinColumn({ name: "id_corrida" })
    corrida!: Relation<Corrida>;

    @ManyToOne(() => Pasajero)
    @JoinColumn({ name: "id_pasajero" })
    pasajero!: Relation<Pasajero>;

    @ManyToOne(() => Asiento)
    @JoinColumn({ name: "id_asiento" })
    asiento!: Relation<Asiento>;

    @OneToMany(() => Equipaje, (e) => e.boleto)
    equipajes!: Relation<Equipaje[]>;
}
