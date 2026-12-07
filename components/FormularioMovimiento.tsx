"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { centavosATexto } from "@/lib/formato";
import { fechaLocal } from "@/lib/reglas";
import { CATEGORIAS, GASTOS_RAPIDOS, type Movimiento, type Tipo } from "@/lib/tipos";
import { parsearMonto, validarConcepto, CONCEPTO_MAXIMO } from "@/lib/validacion";

export interface NuevoMovimiento {
  concepto: string;
  montoCentavos: number;
  tipo: Tipo;
  categoria: string;
  fecha: string;
}

interface Props {
  editando: Movimiento | null;
  guardar: (m: NuevoMovimiento) => boolean;
  cancelarEdicion: () => void;
}

export default function FormularioMovimiento({ editando, guardar, cancelarEdicion }: Props) {
  const [tipo, setTipo] = useState<Tipo>("gasto");
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [categoria, setCategoria] = useState(CATEGORIAS.gasto[0]);
  const [fecha, setFecha] = useState(() => fechaLocal());
  const [errores, setErrores] = useState<{ concepto?: string; monto?: string; fecha?: string }>({});
  const [guardando, setGuardando] = useState(false);
  const refMonto = useRef<HTMLInputElement>(null);
  const refConcepto = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editando) return;
    setTipo(editando.tipo);
    setConcepto(editando.concepto);
    setMonto(centavosATexto(editando.montoCentavos));
    setCategoria(editando.categoria);
    setFecha(editando.fecha);
    setErrores({});
    refConcepto.current?.focus();
  }, [editando]);

  const limpiar = () => {
    setConcepto("");
    setMonto("");
    setFecha(fechaLocal());
    setErrores({});
  };

  const cambiarTipo = (nuevo: Tipo) => {
    setTipo(nuevo);
    setCategoria(CATEGORIAS[nuevo][0]);
  };

  const gastoRapido = (cat: string) => {
    setTipo("gasto");
    setCategoria(cat);
    setConcepto(cat);
    setFecha(fechaLocal());
    setErrores({});
    refMonto.current?.focus();
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    const c = validarConcepto(concepto);
    const m = parsearMonto(monto);
    const hoy = fechaLocal();
    const nuevosErrores: typeof errores = {};
    if (!c.ok) nuevosErrores.concepto = c.error;
    if (!m.ok) nuevosErrores.monto = m.error;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) nuevosErrores.fecha = "Elige una fecha.";
    else if (fecha > hoy) nuevosErrores.fecha = "La fecha no puede ser futura.";
    setErrores(nuevosErrores);
    if (!c.ok || !m.ok || Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    const ok = guardar({ concepto: c.valor, montoCentavos: m.valor, tipo, categoria, fecha });
    if (ok && !editando) limpiar();
    setTimeout(() => setGuardando(false), 400);
  };

  return (
    <section className="tarjeta" aria-labelledby="titulo-movimiento">
      <h2 id="titulo-movimiento">{editando ? "Editar movimiento" : "Nuevo movimiento"}</h2>

      {!editando && (
        <div className="rapidos" aria-label="Gastos rápidos">
          <span className="etiqueta">Gasto rápido</span>
          <div className="rapidos-botones">
            {GASTOS_RAPIDOS.map((cat) => (
              <button key={cat} type="button" className="chip" onClick={() => gastoRapido(cat)}>
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={enviar} noValidate className="formulario">
        <div className="selector-tipo" role="radiogroup" aria-label="Tipo de movimiento">
          <button
            type="button"
            role="radio"
            aria-checked={tipo === "gasto"}
            className={`opcion ${tipo === "gasto" ? "opcion-activa" : ""}`}
            onClick={() => cambiarTipo("gasto")}
          >
            Gasto
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={tipo === "ingreso"}
            className={`opcion ${tipo === "ingreso" ? "opcion-activa" : ""}`}
            onClick={() => cambiarTipo("ingreso")}
          >
            Ingreso
          </button>
        </div>

        <label className="campo">
          <span>Concepto</span>
          <input
            ref={refConcepto}
            value={concepto}
            maxLength={CONCEPTO_MAXIMO}
            onChange={(e) => setConcepto(e.target.value)}
            aria-invalid={!!errores.concepto}
          />
          {errores.concepto && <small className="error">{errores.concepto}</small>}
        </label>

        <div className="fila">
          <label className="campo campo-crece">
            <span>Monto (MXN)</span>
            <input
              ref={refMonto}
              inputMode="decimal"
              autoComplete="off"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              aria-invalid={!!errores.monto}
            />
            {errores.monto && <small className="error">{errores.monto}</small>}
          </label>
          <label className="campo campo-crece">
            <span>Fecha</span>
            <input type="date" value={fecha} max={fechaLocal()} onChange={(e) => setFecha(e.target.value)} aria-invalid={!!errores.fecha} />
            {errores.fecha && <small className="error">{errores.fecha}</small>}
          </label>
        </div>

        <label className="campo">
          <span>Categoría</span>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {CATEGORIAS[tipo].map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <div className="fila fila-fin">
          {editando && (
            <button
              type="button"
              className="boton boton-claro"
              onClick={() => {
                limpiar();
                cancelarEdicion();
              }}
            >
              Cancelar
            </button>
          )}
          <button type="submit" className="boton" disabled={guardando}>
            {editando ? "Guardar cambios" : tipo === "gasto" ? "Registrar gasto" : "Registrar ingreso"}
          </button>
        </div>
      </form>
    </section>
  );
}
