import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Corrida } from "./Corrida.js";
import { Conductor } from "./Conductor.js";
import { ROLES_CONDUCTOR, ESTADOS_ASIGNACION } from "./enums.js";
import type { RolConductor, EstadoAsignacion } from "./enums.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("asignacion_conductor")
export class AsignacionConductor {
    @PrimaryGeneratedColumn({ name: "id_asignacion_conductor" })
    idAsignacionConductor!: number;

    @Column({ type: "int", name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "int", name: "id_conductor" })
    idConductor!: number;

    @Column({ type: "enum", enum: ROLES_CONDUCTOR, enumName: "rol_conductor" })
    rol!: RolConductor;

    @Column({ type: "enum", enum: ESTADOS_ASIGNACION, enumName: "estado_asignacion", name: "estado_asignacion", default: "ASIGNADA" })
    estadoAsignacion!: EstadoAsignacion;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_asignacion", default: () => "CURRENT_TIMESTAMP" })
    fechaAsignacion!: string;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_liberacion", nullable: true })
    fechaLiberacion!: string | null;

    @ManyToOne(() => Corrida, (c) => c.asignacionesConductor)
    @JoinColumn({ name: "id_corrida" })
    corrida!: Relation<Corrida>;

    @ManyToOne(() => Conductor)
    @JoinColumn({ name: "id_conductor" })
    conductor!: Relation<Conductor>;
}
