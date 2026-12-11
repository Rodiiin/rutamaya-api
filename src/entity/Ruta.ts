import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";
import type { Relation } from "typeorm";
import { Escala } from "./Escala.js";

@Entity("ruta")
export class Ruta {
    @PrimaryGeneratedColumn({ name: "id_ruta" })
    idRuta!: number;

    @Column({ type: "varchar", length: 80 })
    nombre!: string;

    @OneToMany(() => Escala, (escala) => escala.ruta)
    escalas!: Relation<Escala[]>;
}
