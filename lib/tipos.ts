export type Tipo = "ingreso" | "gasto";

export interface Movimiento {
  id: string;
  concepto: string;
  montoCentavos: number;
  tipo: Tipo;
  categoria: string;
  fecha: string;
  creado: number;
}

export interface RegistroAlertas {
  mes: string;
  aviso80: boolean;
  aviso100: boolean;
}

export interface Datos {
  version: 1;
  presupuestoCentavos: number | null;
  movimientos: Movimiento[];
  alertas: RegistroAlertas;
}

export interface Respaldo {
  app: "mi-lana";
  version: 1;
  exportedAt: string;
  presupuestoCentavos: number | null;
  movimientos: Movimiento[];
}

export const CATEGORIAS: Record<Tipo, string[]> = {
  gasto: [
    "Transporte",
    "Comida",
    "Copias e impresiones",
    "Material escolar",
    "Servicios",
    "Salud",
    "Entretenimiento",
    "Otros",
  ],
  ingreso: ["Beca", "Trabajo", "Apoyo familiar", "Otros"],
};

export const GASTOS_RAPIDOS = ["Transporte", "Comida", "Copias e impresiones", "Material escolar"];
