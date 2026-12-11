import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Terminal } from "./Terminal.js";
import { TIPOS_OPERACION } from "./enums.js";
import type { TipoOperacion } from "./enums.js";

@Entity("anden")
export class Anden {
    @PrimaryGeneratedColumn({ name: "id_anden" })
    idAnden!: number;

    @Column({ type: "int", name: "id_terminal" })
    idTerminal!: number;

    @Column({ type: "int" })
    numero!: number;

    @Column({ type: "enum", enum: TIPOS_OPERACION, enumName: "tipo_operacion", name: "tipo_operacion" })
    tipoOperacion!: TipoOperacion;

    @Column({ type: "int", name: "cupo_maximo" })
    cupoMaximo!: number;

    @ManyToOne(() => Terminal)
    @JoinColumn({ name: "id_terminal" })
    terminal!: Relation<Terminal>;
}
