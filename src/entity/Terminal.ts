import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("terminal")
export class Terminal {
    @PrimaryGeneratedColumn({ name: "id_terminal" })
    idTerminal!: number;

    @Column({ type: "varchar", length: 60 })
    nombre!: string;

    @Column({ type: "varchar", length: 40 })
    ciudad!: string;
}
