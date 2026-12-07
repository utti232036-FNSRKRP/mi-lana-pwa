"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Ajustes from "./Ajustes";
import Encabezado from "./Encabezado";
import FormularioMovimiento, { type NuevoMovimiento } from "./FormularioMovimiento";
import Historial from "./Historial";
import Presupuesto from "./Presupuesto";
import Resumen from "./Resumen";
import Toasts, { type Toast, type TipoToast } from "./Toasts";
import { borrarTodo, cargar, datosVacios, descargarRespaldo, guardar, leerRespaldo, pedirPersistencia } from "@/lib/almacen";
import { pesos } from "@/lib/formato";
import {
  activarVersionNueva,
  esIOS,
  estadoPermiso,
  estaInstalada,
  notificarSistema,
  pedirPermiso,
  registrarServiceWorker,
  type EstadoPermiso,
  type EventoInstalacion,
} from "@/lib/pwa";
import { alertasDelMes, alertasReiniciadas, calcularResumen, evaluarAlertas, fechaLocal, mesActual, type Umbral } from "@/lib/reglas";
import type { Datos, Movimiento } from "@/lib/tipos";

const DURACION_TOAST = 3000;

export default function App() {
  const [datos, setDatos] = useState<Datos>(datosVacios);
  const [cargado, setCargado] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [enLinea, setEnLinea] = useState(true);
  const [permiso, setPermiso] = useState<EstadoPermiso>("no-disponible");
  const [eventoInstalacion, setEventoInstalacion] = useState<EventoInstalacion | null>(null);
  const [instalada, setInstalada] = useState(false);
  const [ios, setIos] = useState(false);
  const [editando, setEditando] = useState<Movimiento | null>(null);
  const [hoy, setHoy] = useState(() => new Date());
  const siguienteId = useRef(1);
  const persistenciaPedida = useRef(false);

  const avisar = useCallback((tipo: TipoToast, texto: string) => {
    const id = siguienteId.current++;
    setToasts((lista) => [...lista, { id, tipo, texto }]);
    setTimeout(() => setToasts((lista) => lista.filter((t) => t.id !== id)), DURACION_TOAST);
  }, []);

  const cerrarToast = useCallback((id: number) => setToasts((lista) => lista.filter((t) => t.id !== id)), []);

  useEffect(() => {
    const { datos: guardados, problema } = cargar();
    setDatos({ ...guardados, alertas: alertasDelMes(guardados.alertas) });
    setCargado(true);
    if (problema === "danados") avisar("peligro", "Los datos guardados estaban dañados. Puedes importar un respaldo en Ajustes.");
    if (problema === "sin-acceso") avisar("peligro", "Este navegador no deja guardar datos. Revisa que no estés en modo privado.");

    setEnLinea(navigator.onLine);
    setPermiso(estadoPermiso());
    setInstalada(estaInstalada());
    setIos(esIOS());

    const alConectar = () => setEnLinea(true);
    const alDesconectar = () => setEnLinea(false);
    const alPoderInstalar = (e: Event) => {
      e.preventDefault();
      setEventoInstalacion(e as EventoInstalacion);
    };
    const alInstalar = () => {
      setInstalada(true);
      setEventoInstalacion(null);
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") setHoy(new Date());
    };

    window.addEventListener("online", alConectar);
    window.addEventListener("offline", alDesconectar);
    window.addEventListener("beforeinstallprompt", alPoderInstalar);
    window.addEventListener("appinstalled", alInstalar);
    document.addEventListener("visibilitychange", alVolver);

    registrarServiceWorker((trabajador) => {
      const id = siguienteId.current++;
      setToasts((lista) => [...lista, { id, tipo: "info", texto: "Hay una versión nueva de Mi Lana." }]);
      setTimeout(() => {
        setToasts((lista) => lista.filter((t) => t.id !== id));
        if (window.confirm("Hay una versión nueva de Mi Lana. ¿Recargar ahora? Tus datos no se pierden.")) activarVersionNueva(trabajador);
      }, 500);
    });

    return () => {
      window.removeEventListener("online", alConectar);
      window.removeEventListener("offline", alDesconectar);
      window.removeEventListener("beforeinstallprompt", alPoderInstalar);
      window.removeEventListener("appinstalled", alInstalar);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [avisar]);

  const persistir = useCallback(
    (nuevos: Datos): boolean => {
      const r = guardar(nuevos);
      if (r === "lleno") {
        avisar("peligro", "No hay espacio para guardar. Exporta un respaldo y borra movimientos viejos.");
        return false;
      }
      if (r === "error") {
        avisar("peligro", "No se pudo guardar. Revisa que el navegador permita guardar datos.");
        return false;
      }
      setDatos(nuevos);
      if (!persistenciaPedida.current) {
        persistenciaPedida.current = true;
        pedirPersistencia();
      }
      return true;
    },
    [avisar]
  );

  const lanzarAlerta = useCallback(
    async (umbral: Umbral, nuevos: Datos) => {
      const r = calcularResumen(nuevos);
      const titulo = umbral === 100 ? "Pasaste tu presupuesto" : "Llevas el 80% de tu presupuesto";
      const cuerpo =
        umbral === 100
          ? `Gastaste ${pesos(r.gastosMes)} de ${pesos(r.presupuesto ?? 0)} este mes.`
          : `Gastaste ${pesos(r.gastosMes)} de ${pesos(r.presupuesto ?? 0)}. Te quedan ${pesos(Math.max(0, r.disponible ?? 0))}.`;
      avisar(umbral === 100 ? "peligro" : "aviso", `${titulo}. ${cuerpo}`);
      await notificarSistema(titulo, cuerpo, `presupuesto-${umbral}-${mesActual()}`);
    },
    [avisar]
  );

  const guardarPresupuesto = (centavos: number) => {
    const nuevos: Datos = { ...datos, presupuestoCentavos: centavos, alertas: alertasReiniciadas() };
    if (persistir(nuevos)) avisar("exito", `Presupuesto actualizado: ${pesos(centavos)} al mes.`);
  };

  const guardarMovimiento = (m: NuevoMovimiento): boolean => {
    const base: Datos = { ...datos, alertas: alertasDelMes(datos.alertas) };
    let movimientos: Movimiento[];
    if (editando) {
      movimientos = base.movimientos.map((x) => (x.id === editando.id ? { ...x, ...m } : x));
    } else {
      movimientos = [...base.movimientos, { ...m, id: crypto.randomUUID(), creado: Date.now() }];
    }
    let nuevos: Datos = { ...base, movimientos };
    let umbral: Umbral | null = null;
    if (m.tipo === "gasto") {
      const evaluacion = evaluarAlertas(nuevos);
      umbral = evaluacion.umbral;
      nuevos = { ...nuevos, alertas: evaluacion.alertas };
    }
    if (!persistir(nuevos)) return false;

    if (editando) {
      avisar("exito", "Movimiento actualizado.");
      setEditando(null);
    } else if (m.tipo === "ingreso") {
      avisar("exito", `Ingreso registrado: ${pesos(m.montoCentavos)}.`);
    } else {
      avisar("aviso", `Gasto agregado: ${pesos(m.montoCentavos)}.`);
    }
    if (umbral) lanzarAlerta(umbral, nuevos);
    return true;
  };

  const eliminarMovimiento = (m: Movimiento) => {
    const nuevos: Datos = { ...datos, movimientos: datos.movimientos.filter((x) => x.id !== m.id) };
    if (persistir(nuevos)) {
      if (editando?.id === m.id) setEditando(null);
      avisar("peligro", `Movimiento eliminado: ${m.concepto}.`);
    }
  };

  const activarAlertas = async () => {
    const r = await pedirPermiso();
    setPermiso(r);
    if (r === "granted") avisar("exito", "Alertas activadas.");
    else if (r === "denied") avisar("aviso", "No se dio permiso. Los avisos seguirán saliendo dentro de la app.");
  };

  const exportar = () => {
    descargarRespaldo(datos, `mi-lana-respaldo-${fechaLocal()}.json`);
    avisar("exito", "Respaldo exportado.");
  };

  const importar = async (archivo: File) => {
    const r = await leerRespaldo(archivo);
    if (!r.ok) {
      avisar("peligro", r.error);
      return;
    }
    const total = r.datos.movimientos.length;
    if (!window.confirm(`El respaldo tiene ${total} movimiento${total === 1 ? "" : "s"}. ¿Reemplazar los datos actuales?`)) return;
    if (persistir(r.datos)) {
      setEditando(null);
      avisar("exito", "Respaldo importado.");
    }
  };

  const borrar = () => {
    if (!window.confirm("Se borrarán el presupuesto y todos los movimientos de este dispositivo. ¿Continuar?")) return;
    borrarTodo();
    setDatos(datosVacios());
    setEditando(null);
    avisar("peligro", "Se borraron todos los datos.");
  };

  const instalar = async () => {
    if (!eventoInstalacion) return;
    await eventoInstalacion.prompt();
    const { outcome } = await eventoInstalacion.userChoice;
    setEventoInstalacion(null);
    if (outcome === "accepted") avisar("exito", "Mi Lana se está instalando.");
  };

  const resumen = useMemo(() => calcularResumen(datos, hoy), [datos, hoy]);
  const mes = mesActual(hoy);

  return (
    <>
      <Encabezado
        enLinea={enLinea}
        puedeInstalar={eventoInstalacion !== null}
        instalada={instalada}
        mostrarAyudaIOS={ios}
        instalar={instalar}
      />
      <main className="contenido">
        {!cargado ? (
          <p className="nota centrado">Cargando tus datos…</p>
        ) : (
          <>
            <Resumen resumen={resumen} mes={mes} />
            <div className="columnas">
              <FormularioMovimiento editando={editando} guardar={guardarMovimiento} cancelarEdicion={() => setEditando(null)} />
              <Presupuesto key={datos.presupuestoCentavos ?? "vacio"} actual={datos.presupuestoCentavos} guardar={guardarPresupuesto} />
            </div>
            <Historial movimientos={datos.movimientos} editar={setEditando} eliminar={eliminarMovimiento} />
            <Ajustes
              permiso={permiso}
              activarAlertas={activarAlertas}
              exportar={exportar}
              importar={importar}
              borrarTodo={borrar}
              esIOS={ios}
            />
          </>
        )}
      </main>
      <Toasts lista={toasts} cerrar={cerrarToast} />
    </>
  );
}
