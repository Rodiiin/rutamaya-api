import express from "express";
import { cors } from "./middleware/cors.js";
import { errorHandler } from "./middleware/error.handler.js";
import corridaRoutes from "./routes/corrida.routes.js";
import boletoRoutes from "./routes/boleto.routes.js";
import equipajeRoutes from "./routes/equipaje.routes.js";
import catalogoRoutes from "./routes/catalogo.routes.js";

const app = express();

app.use(cors);
app.use(express.json());

app.get("/api/status", (_req, res) => {
    res.json({ status: "OK", message: "API RutaMaya funcionando correctamente" });
});

app.use("/api", catalogoRoutes);
app.use("/api", corridaRoutes);
app.use("/api", boletoRoutes);
app.use("/api", equipajeRoutes);

app.use((_req, res) => {
    res.status(404).json({ message: "Ruta no encontrada", status: 404, data: null });
});

// Express 5 manda aquí los errores de los controllers async (sin try/catch)
app.use(errorHandler);

export default app;
