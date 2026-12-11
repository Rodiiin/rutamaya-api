import "reflect-metadata";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";

// Carga backend/.env (en Docker las variables vienen del docker-compose)
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

// Importación dinámica para que data-source lea las variables ya cargadas
const { default: app } = await import("./app.js");
const { AppDataSource } = await import("./config/data-source.js");

const PORT = Number(process.env.PORT || 3000);

await AppDataSource.initialize();
console.log("Conectado a PostgreSQL");

app.listen(PORT, () => {
    console.log(`API RutaMaya corriendo en http://localhost:${PORT}/api`);
});
