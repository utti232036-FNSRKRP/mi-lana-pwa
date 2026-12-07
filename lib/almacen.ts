import { alertasReiniciadas } from "./reglas";
import type { Datos, Respaldo } from "./tipos";
import { validarDatos, validarMovimientos, validarPresupuesto } from "./validacion";

const CLAVE = "mi-lana:v1";
const CLAVE_DANADOS = "mi-lana:danados";
const TAMANO_MAXIMO_RESPALDO = 2 * 1024 * 1024;

export function datosVacios(): Datos {
  return { version: 1, presupuestoCentavos: null, movimientos: [], alertas: alertasReiniciadas() };
}

export type ResultadoCarga = { datos: Datos; problema: null | "danados" | "sin-acceso" };

export function cargar(): ResultadoCarga {
  let crudo: string | null;
  try {
    crudo = window.localStorage.getItem(CLAVE);
  } catch {
    return { datos: datosVacios(), problema: "sin-acceso" };
  }
  if (crudo === null) return { datos: datosVacios(), problema: null };
  try {
    const datos = validarDatos(JSON.parse(crudo));
    if (datos) return { datos, problema: null };
  } catch {}
  try {
    window.localStorage.setItem(CLAVE_DANADOS, crudo);
  } catch {}
  return { datos: datosVacios(), problema: "danados" };
}

export type ResultadoGuardado = "ok" | "lleno" | "error";

export function guardar(datos: Datos): ResultadoGuardado {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
    return "ok";
  } catch (e) {
    if (e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED")) return "lleno";
    return "error";
  }
}

export function borrarTodo(): void {
  try {
    window.localStorage.removeItem(CLAVE);
    window.localStorage.removeItem(CLAVE_DANADOS);
  } catch {}
}

export function crearRespaldo(datos: Datos): Respaldo {
  return {
    app: "mi-lana",
    version: 1,
    exportedAt: new Date().toISOString(),
    presupuestoCentavos: datos.presupuestoCentavos,
    movimientos: datos.movimientos,
  };
}

export function descargarRespaldo(datos: Datos, nombre: string): void {
  const blob = new Blob([JSON.stringify(crearRespaldo(datos), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ResultadoImportacion = { ok: true; datos: Datos } | { ok: false; error: string };

export async function leerRespaldo(archivo: File): Promise<ResultadoImportacion> {
  if (archivo.size > TAMANO_MAXIMO_RESPALDO) return { ok: false, error: "El archivo es demasiado grande para ser un respaldo de Mi Lana." };
  let contenido: unknown;
  try {
    contenido = JSON.parse(await archivo.text());
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido." };
  }
  if (typeof contenido !== "object" || contenido === null) return { ok: false, error: "El archivo no tiene el formato de Mi Lana." };
  const r = contenido as Record<string, unknown>;
  if (r.app !== "mi-lana" || r.version !== 1) return { ok: false, error: "El archivo no es un respaldo de Mi Lana." };
  const presupuesto = validarPresupuesto(r.presupuestoCentavos);
  if (presupuesto === undefined) return { ok: false, error: "El presupuesto del respaldo no es válido." };
  const movimientos = validarMovimientos(r.movimientos);
  if (!movimientos) return { ok: false, error: "Algún movimiento del respaldo no es válido o está repetido." };
  return { ok: true, datos: { version: 1, presupuestoCentavos: presupuesto, movimientos, alertas: alertasReiniciadas() } };
}

export async function pedirPersistencia(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {}
  return false;
}
