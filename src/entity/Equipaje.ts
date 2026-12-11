import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Boleto } from "./Boleto.js";
import { HistorialEquipaje } from "./HistorialEquipaje.js";
import { ESTADOS_EQUIPAJE } from "./enums.js";
import type { EstadoEquipaje } from "./enums.js";
import { numeric } from "../utils/numeric.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("equipaje")
export class Equipaje {
    @PrimaryGeneratedColumn({ name: "id_equipaje" })
    idEquipaje!: number;

    @Column({ type: "int", name: "id_boleto" })
    idBoleto!: number;

    // Copia de boleto.id_corrida: la usa el trigger de cancelación
    @Column({ type: "int", name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "varchar", length: 20 })
    talon!: string;

    @Column({ type: "varchar", length: 120 })
    descripcion!: string;

    @Column({ type: "numeric", precision: 5, scale: 2, transformer: numeric })
    peso!: number;

    @Column({ type: "enum", enum: ESTADOS_EQUIPAJE, enumName: "estado_equipaje", default: "DOCUMENTADO" })
    estado!: EstadoEquipaje;

    @Column({ type: "boolean", name: "validado_por_talon", default: false })
    validadoPorTalon!: boolean;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_entrega", nullable: true })
    fechaEntrega!: string | null;

    @Column({ type: "varchar", length: 120, name: "observacion_estado", nullable: true })
    observacionEstado!: string | null;

    @ManyToOne(() => Boleto, (b) => b.equipajes)
    @JoinColumn({ name: "id_boleto" })
    boleto!: Relation<Boleto>;

    @OneToMany(() => HistorialEquipaje, (h) => h.equipaje)
    historial!: Relation<HistorialEquipaje[]>;
}
