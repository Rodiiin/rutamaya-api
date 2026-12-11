import "reflect-metadata";
import pg from "pg";
import { DataSource } from "typeorm";
import { Terminal } from "../entity/Terminal.js";
import { Ruta } from "../entity/Ruta.js";
import { Escala } from "../entity/Escala.js";
import { Anden } from "../entity/Anden.js";
import { Autobus } from "../entity/Autobus.js";
import { Asiento } from "../entity/Asiento.js";
import { Conductor } from "../entity/Conductor.js";
import { Corrida } from "../entity/Corrida.js";
import { AsignacionConductor } from "../entity/AsignacionConductor.js";
import { AsignacionUnidad } from "../entity/AsignacionUnidad.js";
import { AsignacionAnden } from "../entity/AsignacionAnden.js";
import { Pasajero } from "../entity/Pasajero.js";
import { Boleto } from "../entity/Boleto.js";
import { Equipaje } from "../entity/Equipaje.js";
import { HistorialEquipaje } from "../entity/HistorialEquipaje.js";

// TIMESTAMP (1114) y DATE (1082) se devuelven como texto tal cual están en la BD.
// Así no hay corrimientos de zona horaria entre Node, Docker y el frontend.
pg.types.setTypeParser(1114, (valor) => valor);
pg.types.setTypeParser(1082, (valor) => valor);

export const AppDataSource = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    username: process.env.DB_USER || "rutamaya",
    password: process.env.DB_PASSWORD || "rutamaya123",
    database: process.env.DB_NAME || "rutamaya",
    // Las tablas, enums y triggers los crean los scripts SQL (carpeta nosql/).
    // Si TypeORM sincronizara podría alterar las tablas y romper los triggers.
    synchronize: false,
    logging: ["error"],
    entities: [
        Terminal, Ruta, Escala, Anden, Autobus, Asiento, Conductor,
        Corrida, AsignacionConductor, AsignacionUnidad, AsignacionAnden,
        Pasajero, Boleto, Equipaje, HistorialEquipaje,
    ],
});
