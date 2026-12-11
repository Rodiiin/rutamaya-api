import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Ruta } from "./Ruta.js";
import { Terminal } from "./Terminal.js";
import { numeric } from "../utils/numeric.js";

@Entity("escala")
export class Escala {
    @PrimaryGeneratedColumn({ name: "id_escala" })
    idEscala!: number;

    @Column({ type: "int", name: "id_ruta" })
    idRuta!: number;

    @Column({ type: "int", name: "id_terminal" })
    idTerminal!: number;

    // 1 = origen, último = destino final
    @Column({ type: "int" })
    orden!: number;

    @Column({ type: "numeric", precision: 7, scale: 2, name: "distancia_km", transformer: numeric })
    distanciaKm!: number;

    @Column({ type: "int", name: "minutos_desde_origen" })
    minutosDesdeOrigen!: number;

    @ManyToOne(() => Ruta, (ruta) => ruta.escalas)
    @JoinColumn({ name: "id_ruta" })
    ruta!: Relation<Ruta>;

    @ManyToOne(() => Terminal)
    @JoinColumn({ name: "id_terminal" })
    terminal!: Relation<Terminal>;
}
