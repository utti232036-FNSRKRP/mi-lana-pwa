import type { Datos, Movimiento, RegistroAlertas } from "./tipos";

export type Umbral = 80 | 100;

export interface Resumen {
  saldo: number;
  ingresosMes: number;
  gastosMes: number;
  presupuesto: number | null;
  disponible: number | null;
  porcentaje: number;
  cuantoHoy: number | null;
  diasRestantes: number;
}

const dosDigitos = (n: number) => String(n).padStart(2, "0");

export function fechaLocal(fecha: Date = new Date()): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

export function mesDe(fechaISO: string): string {
  return fechaISO.slice(0, 7);
}

export function mesActual(hoy: Date = new Date()): string {
  return mesDe(fechaLocal(hoy));
}

export function diasRestantesDelMes(hoy: Date = new Date()): number {
  const ultimo = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
  return ultimo - hoy.getDate() + 1;
}

export function movimientosDelMes(movimientos: Movimiento[], mes: string): Movimiento[] {
  return movimientos.filter((m) => mesDe(m.fecha) === mes);
}

export function sumar(movimientos: Movimiento[], tipo: "ingreso" | "gasto"): number {
  return movimientos.filter((m) => m.tipo === tipo).reduce((total, m) => total + m.montoCentavos, 0);
}

export function calcularResumen(datos: Datos, hoy: Date = new Date()): Resumen {
  const delMes = movimientosDelMes(datos.movimientos, mesActual(hoy));
  const ingresosMes = sumar(delMes, "ingreso");
  const gastosMes = sumar(delMes, "gasto");
  const saldo = sumar(datos.movimientos, "ingreso") - sumar(datos.movimientos, "gasto");
  const presupuesto = datos.presupuestoCentavos;
  const diasRestantes = diasRestantesDelMes(hoy);

  if (presupuesto === null || presupuesto <= 0) {
    return { saldo, ingresosMes, gastosMes, presupuesto: null, disponible: null, porcentaje: 0, cuantoHoy: null, diasRestantes };
  }

  const disponible = presupuesto - gastosMes;
  const porcentaje = (gastosMes / presupuesto) * 100;
  const cuantoHoy = Math.floor(Math.max(0, disponible) / diasRestantes);

  return { saldo, ingresosMes, gastosMes, presupuesto, disponible, porcentaje, cuantoHoy, diasRestantes };
}

export function alertasDelMes(alertas: RegistroAlertas, hoy: Date = new Date()): RegistroAlertas {
  const mes = mesActual(hoy);
  if (alertas.mes === mes) return alertas;
  return { mes, aviso80: false, aviso100: false };
}

export function alertasReiniciadas(hoy: Date = new Date()): RegistroAlertas {
  return { mes: mesActual(hoy), aviso80: false, aviso100: false };
}

export function evaluarAlertas(datos: Datos, hoy: Date = new Date()): { umbral: Umbral | null; alertas: RegistroAlertas } {
  const alertas = alertasDelMes(datos.alertas, hoy);
  const { porcentaje, presupuesto } = calcularResumen(datos, hoy);

  if (presupuesto === null) return { umbral: null, alertas };

  if (porcentaje >= 100 && !alertas.aviso100) {
    return { umbral: 100, alertas: { ...alertas, aviso80: true, aviso100: true } };
  }
  if (porcentaje >= 80 && !alertas.aviso80) {
    return { umbral: 80, alertas: { ...alertas, aviso80: true } };
  }
  return { umbral: null, alertas };
}

export function nivelBarra(porcentaje: number): "normal" | "aviso" | "excedido" {
  if (porcentaje >= 100) return "excedido";
  if (porcentaje >= 80) return "aviso";
  return "normal";
}


