import { CATEGORIAS, type Datos, type Movimiento, type RegistroAlertas, type Tipo } from "./tipos";

export const MONTO_MAXIMO_CENTAVOS = 100_000_000;
export const CONCEPTO_MAXIMO = 60;

type Resultado<T> = { ok: true; valor: T } | { ok: false; error: string };

export function parsearMonto(texto: string): Resultado<number> {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "") return { ok: false, error: "Escribe un monto." };
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return { ok: false, error: "El monto solo puede tener números y hasta dos decimales." };
  const [enteros, decimales = ""] = limpio.split(".");
  const centavos = Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
  if (centavos <= 0) return { ok: false, error: "El monto debe ser mayor a cero." };
  if (centavos > MONTO_MAXIMO_CENTAVOS) return { ok: false, error: "El monto es demasiado grande." };
  return { ok: true, valor: centavos };
}

export function validarConcepto(texto: string): Resultado<string> {
  const limpio = texto.trim().replace(/\s+/g, " ");
  if (limpio === "") return { ok: false, error: "Escribe un concepto." };
  if (limpio.length > CONCEPTO_MAXIMO) return { ok: false, error: `El concepto puede tener hasta ${CONCEPTO_MAXIMO} letras.` };
  return { ok: true, valor: limpio };
}

const esTipo = (v: unknown): v is Tipo => v === "ingreso" || v === "gasto";
const esFecha = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T00:00:00`).getTime());
const esCentavos = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= MONTO_MAXIMO_CENTAVOS;

export function validarMovimiento(v: unknown): Movimiento | null {
  if (typeof v !== "object" || v === null) return null;
  const m = v as Record<string, unknown>;
  if (typeof m.id !== "string" || m.id.length === 0 || m.id.length > 64) return null;
  if (!esTipo(m.tipo)) return null;
  if (typeof m.categoria !== "string" || !CATEGORIAS[m.tipo].includes(m.categoria)) return null;
  if (!esCentavos(m.montoCentavos)) return null;
  if (!esFecha(m.fecha)) return null;
  if (typeof m.concepto !== "string") return null;
  const concepto = validarConcepto(m.concepto);
  if (!concepto.ok) return null;
  const creado = typeof m.creado === "number" && Number.isFinite(m.creado) ? m.creado : 0;
  return { id: m.id, concepto: concepto.valor, montoCentavos: m.montoCentavos, tipo: m.tipo, categoria: m.categoria, fecha: m.fecha, creado };
}

export function validarMovimientos(v: unknown): Movimiento[] | null {
  if (!Array.isArray(v)) return null;
  const vistos = new Set<string>();
  const lista: Movimiento[] = [];
  for (const item of v) {
    const m = validarMovimiento(item);
    if (!m || vistos.has(m.id)) return null;
    vistos.add(m.id);
    lista.push(m);
  }
  return lista;
}

export function validarPresupuesto(v: unknown): number | null | undefined {
  if (v === null) return null;
  if (esCentavos(v)) return v;
  return undefined;
}

function validarAlertas(v: unknown): RegistroAlertas | null {
  if (typeof v !== "object" || v === null) return null;
  const a = v as Record<string, unknown>;
  if (typeof a.mes !== "string" || !/^\d{4}-\d{2}$/.test(a.mes)) return null;
  if (typeof a.aviso80 !== "boolean" || typeof a.aviso100 !== "boolean") return null;
  return { mes: a.mes, aviso80: a.aviso80, aviso100: a.aviso100 };
}

export function validarDatos(v: unknown): Datos | null {
  if (typeof v !== "object" || v === null) return null;
  const d = v as Record<string, unknown>;
  if (d.version !== 1) return null;
  const presupuesto = validarPresupuesto(d.presupuestoCentavos);
  if (presupuesto === undefined) return null;
  const movimientos = validarMovimientos(d.movimientos);
  if (!movimientos) return null;
  const alertas = validarAlertas(d.alertas);
  if (!alertas) return null;
  return { version: 1, presupuestoCentavos: presupuesto, movimientos, alertas };
}
