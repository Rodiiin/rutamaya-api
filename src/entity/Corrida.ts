import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Ruta } from "./Ruta.js";
import { AsignacionConductor } from "./AsignacionConductor.js";
import { AsignacionUnidad } from "./AsignacionUnidad.js";
import { AsignacionAnden } from "./AsignacionAnden.js";
import { Boleto } from "./Boleto.js";
import { TIPOS_SERVICIO, ESTADOS_CORRIDA } from "./enums.js";
import type { TipoServicio, EstadoCorrida } from "./enums.js";
import { timestamp } from "../utils/timestamp.js";

@Entity("corrida")
export class Corrida {
    @PrimaryGeneratedColumn({ name: "id_corrida" })
    idCorrida!: number;

    @Column({ type: "int", name: "id_ruta" })
    idRuta!: number;

    @Column({ type: "enum", enum: TIPOS_SERVICIO, enumName: "tipo_servicio", name: "tipo_servicio" })
    tipoServicio!: TipoServicio;

    // Los TIMESTAMP se manejan como texto "YYYY-MM-DD HH:mm:ss" (ver config/data-source.ts)
    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_hora_salida_prog" })
    fechaHoraSalidaProg!: string;

    @Column({ type: "timestamp", transformer: timestamp, name: "fecha_hora_llegada_prog" })
    fechaHoraLlegadaProg!: string;

    @Column({ type: "enum", enum: ESTADOS_CORRIDA, enumName: "estado_corrida", default: "PROGRAMADA" })
    estado!: EstadoCorrida;

    @ManyToOne(() => Ruta)
    @JoinColumn({ name: "id_ruta" })
    ruta!: Relation<Ruta>;

    @OneToMany(() => AsignacionConductor, (a) => a.corrida)
    asignacionesConductor!: Relation<AsignacionConductor[]>;

    @OneToMany(() => AsignacionUnidad, (a) => a.corrida)
    asignacionesUnidad!: Relation<AsignacionUnidad[]>;

    @OneToMany(() => AsignacionAnden, (a) => a.corrida)
    asignacionesAnden!: Relation<AsignacionAnden[]>;

    @OneToMany(() => Boleto, (b) => b.corrida)
    boletos!: Relation<Boleto[]>;
}
