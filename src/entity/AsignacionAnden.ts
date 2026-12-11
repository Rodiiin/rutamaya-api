import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Corrida } from "./Corrida.js";
import { Anden } from "./Anden.js";
import { ESTADOS_OCUPACION } from "./enums.js";
import type { EstadoOcupacion } from "./enums.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("asignacion_anden")
export class AsignacionAnden {
    @PrimaryGeneratedColumn({ name: "id_asignacion_anden" })
    idAsignacionAnden!: number;

    @Column({ type: "int", name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "int", name: "id_anden" })
    idAnden!: number;

    @Column({ type: "timestamp", transformer: timestamp, name: "hora_inicio_prog" })
    horaInicioProg!: string;

    @Column({ type: "timestamp", transformer: timestamp, name: "hora_fin_prog" })
    horaFinProg!: string;

    @Column({ type: "timestamp", transformer: timestamp, name: "hora_inicio_real", nullable: true })
    horaInicioReal!: string | null;

    @Column({ type: "timestamp", transformer: timestamp, name: "hora_fin_real", nullable: true })
    horaFinReal!: string | null;

    @Column({ type: "enum", enum: ESTADOS_OCUPACION, enumName: "estado_ocupacion", name: "estado_ocupacion", default: "PROGRAMADA" })
    estadoOcupacion!: EstadoOcupacion;

    @ManyToOne(() => Corrida, (c) => c.asignacionesAnden)
    @JoinColumn({ name: "id_corrida" })
    corrida!: Relation<Corrida>;

    @ManyToOne(() => Anden)
    @JoinColumn({ name: "id_anden" })
    anden!: Relation<Anden>;
}
