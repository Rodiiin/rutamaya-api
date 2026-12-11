// Mismos valores que los tipos ENUM de 01_tables.sql
export const TIPOS_SERVICIO = ["ECONOMICO", "PRIMERA_CLASE", "EJECUTIVO"] as const;
export type TipoServicio = (typeof TIPOS_SERVICIO)[number];

export const ESTADOS_CORRIDA = ["PROGRAMADA", "EN_CURSO", "FINALIZADA", "CANCELADA"] as const;
export type EstadoCorrida = (typeof ESTADOS_CORRIDA)[number];

export const ESTADOS_BOLETO = ["EMITIDO", "CONFIRMADO", "CANCELADO"] as const;
export type EstadoBoleto = (typeof ESTADOS_BOLETO)[number];

export const TIPOS_DESCUENTO = ["NINGUNO", "ESTUDIANTE", "INAPAM", "MENOR", "VIAJE_REDONDO"] as const;
export type TipoDescuento = (typeof TIPOS_DESCUENTO)[number];

export const ESTADOS_MANTENIMIENTO = ["EXCELENTE", "BUENO", "DETERIORADO", "MALO", "FUERA_DE_SERVICIO"] as const;
export type EstadoMantenimiento = (typeof ESTADOS_MANTENIMIENTO)[number];

export const ROLES_CONDUCTOR = ["TITULAR", "RELEVO"] as const;
export type RolConductor = (typeof ROLES_CONDUCTOR)[number];

export const ESTADOS_ASIGNACION = ["ASIGNADA", "LIBERADO"] as const;
export type EstadoAsignacion = (typeof ESTADOS_ASIGNACION)[number];

export const TIPOS_OPERACION = ["ABORDAJE", "DESCENSO", "ESCALA"] as const;
export type TipoOperacion = (typeof TIPOS_OPERACION)[number];

export const ESTADOS_OCUPACION = ["PROGRAMADA", "OCUPADA", "LIBERADA", "CANCELADA"] as const;
export type EstadoOcupacion = (typeof ESTADOS_OCUPACION)[number];

export const ESTADOS_EQUIPAJE = ["DOCUMENTADO", "EN_TRANSITO", "DESCARGADO", "ENTREGADO", "DEVOLUCION_PENDIENTE"] as const;
export type EstadoEquipaje = (typeof ESTADOS_EQUIPAJE)[number];
