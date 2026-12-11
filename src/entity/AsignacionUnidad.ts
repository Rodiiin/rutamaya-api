import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Corrida } from "./Corrida.js";
import { Autobus } from "./Autobus.js";
import { ESTADOS_ASIGNACION } from "./enums.js";
import type { EstadoAsignacion } from "./enums.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("asignacion_unidad")
export class AsignacionUnidad {
    @PrimaryGeneratedColumn({ name: "id_asignacion_unidad" })
    idAsignacionUnidad!: number;

    @Column({ type: "int", name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "int", name: "id_autobus" })
    idAutobus!: number;

    @Column({ type: "enum", enum: ESTADOS_ASIGNACION, enumName: "estado_asignacion", name: "estado_asignacion", default: "ASIGNADA" })
    estadoAsignacion!: EstadoAsignacion;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_asignacion", default: () => "CURRENT_TIMESTAMP" })
    fechaAsignacion!: string;

    @ManyToOne(() => Corrida, (c) => c.asignacionesUnidad)
    @JoinColumn({ name: "id_corrida" })
    corrida!: Relation<Corrida>;

    @ManyToOne(() => Autobus)
    @JoinColumn({ name: "id_autobus" })
    autobus!: Relation<Autobus>;
}
