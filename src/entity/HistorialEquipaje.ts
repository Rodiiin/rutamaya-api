import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Equipaje } from "./Equipaje.js";
import { ESTADOS_EQUIPAJE } from "./enums.js";
import type { EstadoEquipaje } from "./enums.js";
import { timestamp } from "../utils/timestamp.js";

// Solo lectura desde la API: las filas las inserta el trigger trg_after_update_equipaje
@Entity("historial_equipaje")
export class HistorialEquipaje {
    @PrimaryGeneratedColumn({ name: "id_historial" })
    idHistorial!: number;

    @Column({ type: "int", name: "id_equipaje" })
    idEquipaje!: number;

    @Column({ type: "enum", enum: ESTADOS_EQUIPAJE, enumName: "estado_equipaje", name: "estado_anterior", nullable: true })
    estadoAnterior!: EstadoEquipaje | null;

    @Column({ type: "enum", enum: ESTADOS_EQUIPAJE, enumName: "estado_equipaje", name: "estado_nuevo" })
    estadoNuevo!: EstadoEquipaje;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_cambio", default: () => "CURRENT_TIMESTAMP" })
    fechaCambio!: string;

    @Column({ type: "varchar", length: 120, nullable: true })
    observacion!: string | null;

    @ManyToOne(() => Equipaje, (e) => e.historial)
    @JoinColumn({ name: "id_equipaje" })
    equipaje!: Relation<Equipaje>;
}
