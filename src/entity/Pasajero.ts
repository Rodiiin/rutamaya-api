import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("pasajero")
export class Pasajero {
    @PrimaryGeneratedColumn({ name: "id_pasajero" })
    idPasajero!: number;

    @Column({ type: "varchar", length: 40 })
    nombre!: string;

    @Column({ type: "varchar", length: 40 })
    apellido!: string;

    @Column({ type: "varchar", length: 14, nullable: true })
    telefono!: string | null;

    @Column({ type: "varchar", length: 60, nullable: true })
    correo!: string | null;
}
