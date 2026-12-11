import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Autobus } from "./Autobus.js";

@Entity("asiento")
export class Asiento {
    @PrimaryGeneratedColumn({ name: "id_asiento" })
    idAsiento!: number;

    @Column({ type: "int", name: "id_autobus" })
    idAutobus!: number;

    @Column({ type: "int" })
    numero!: number;

    @ManyToOne(() => Autobus, (autobus) => autobus.asientos)
    @JoinColumn({ name: "id_autobus" })
    autobus!: Relation<Autobus>;
}
