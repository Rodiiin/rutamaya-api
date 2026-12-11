import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";
import type { Relation } from "typeorm";
import { Asiento } from "./Asiento.js";
import { ESTADOS_MANTENIMIENTO } from "./enums.js";
import type { EstadoMantenimiento } from "./enums.js";

@Entity("autobus")
export class Autobus {
    @PrimaryGeneratedColumn({ name: "id_autobus" })
    idAutobus!: number;

    @Column({ type: "varchar", length: 10, name: "numero_economico" })
    numeroEconomico!: string;

    @Column({ type: "varchar", length: 20, name: "tipo_unidad" })
    tipoUnidad!: string;

    @Column({ type: "enum", enum: ESTADOS_MANTENIMIENTO, enumName: "estado_mantenimiento", name: "estado_mantenimiento" })
    estadoMantenimiento!: EstadoMantenimiento;

    @OneToMany(() => Asiento, (asiento) => asiento.autobus)
    asientos!: Relation<Asiento[]>;
}
