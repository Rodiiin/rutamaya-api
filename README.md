# RutaMaya — API

API REST de la terminal de autobuses RutaMaya (Express + TypeORM + PostgreSQL).
El frontend está en su propio repositorio: `rutamaya-frontend`.

```
rutamaya-api/
├── docker-compose.yml   base de datos + API
├── sql/                 01_tables, 02_triggers, 03_seed (PostgreSQL)
├── postman/             colección con los 8 endpoints y los casos de los triggers
├── src/
│   ├── config/          conexión (TypeORM)
│   ├── entity/          una entidad por tabla
│   ├── repository/      repositorios de TypeORM
│   ├── service/         lógica de negocio y transacciones
│   ├── controller/      validación de la petición y respuesta
│   ├── routes/          rutas de Express
│   ├── middleware/      CORS y manejo de errores (RAISE EXCEPTION → HTTP 400)
│   └── utils/
├── Dockerfile
└── package.json
```

## Levantar

```bash
docker compose up -d --build
```

| Servicio | Dirección |
|---|---|
| API | http://localhost:3000/api (prueba: `/api/status`) |
| PostgreSQL | `localhost:5432`, base `rutamaya`, usuario `rutamaya` / `rutamaya123` |

Los scripts de `sql/` se ejecutan solos la primera vez. Para reiniciar la base con el seed:

```bash
docker compose down -v
docker compose up -d --build
```

## Desarrollo sin Docker para la API

```bash
docker compose up -d db
npm install
npm run dev
```

## Endpoints

| # | Método y ruta | Trigger |
|---|---|---|
| 1 | `POST /api/corridas` | — (valida autobús y horario) |
| 2 | `PATCH /api/corridas/:id/cancelar` | Cancelación de corrida |
| 3 | `POST /api/corridas/:id/asignar-conductor` | Licencia, traslape y descanso |
| 4 | `POST /api/corridas/:id/asignar-anden` | Cupo de andén |
| 5 | `POST /api/boletos` | Asiento por tramo |
| 6 | `PATCH /api/boletos/:id/cambiar-asiento` | Asiento por tramo |
| 7 | `POST /api/boletos/:id/equipaje` | — |
| 8 | `PATCH /api/equipaje/:id/estado` | Entrega con talón e historial |

Consultas de apoyo: `GET /api/catalogos`, `/api/corridas`, `/api/corridas/:id`, `/api/corridas/:id/andenes-disponibles`,
`/api/boletos/:id`, `/api/equipaje/:id`.
