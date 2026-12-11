import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("conductor")
export class Conductor {
    @PrimaryGeneratedColumn({ name: "id_conductor" })
    idConductor!: number;

    @Column({ type: "varchar", length: 40 })
    nombre!: string;

    @Column({ type: "varchar", length: 40 })
    apellido!: string;

    @Column({ type: "varchar", length: 14 })
    telefono!: string;

    @Column({ type: "varchar", length: 16, name: "numero_licencia" })
    numeroLicencia!: string;

    @Column({ type: "varchar", length: 5, name: "tipo_licencia" })
    tipoLicencia!: string;

    @Column({ type: "date", name: "fecha_vencimiento_licencia" })
    fechaVencimientoLicencia!: string;
}
