"use client";

import { fechaCorta, pesos } from "@/lib/formato";
import type { Movimiento } from "@/lib/tipos";

interface Props {
  movimientos: Movimiento[];
  editar: (m: Movimiento) => void;
  eliminar: (m: Movimiento) => void;
}

export default function Historial({ movimientos, editar, eliminar }: Props) {
  const ordenados = [...movimientos].sort((a, b) => (a.fecha === b.fecha ? b.creado - a.creado : a.fecha < b.fecha ? 1 : -1));

  return (
    <section className="tarjeta" aria-labelledby="titulo-historial">
      <h2 id="titulo-historial">Historial</h2>
      {ordenados.length === 0 ? (
        <p className="nota">Todavía no hay movimientos registrados.</p>
      ) : (
        <ul className="lista">
          {ordenados.map((m) => (
            <li key={m.id} className="movimiento">
              <div className="movimiento-info">
                <strong>{m.concepto}</strong>
                <small>
                  {m.categoria} · {fechaCorta(m.fecha)}
                </small>
              </div>
              <span className={`movimiento-monto ${m.tipo === "ingreso" ? "positivo" : "gasto"}`}>
                {m.tipo === "ingreso" ? "+" : "−"}
                {pesos(m.montoCentavos)}
              </span>
              <div className="movimiento-acciones">
                <button type="button" className="enlace" onClick={() => editar(m)}>
                  Editar
                </button>
                <button type="button" className="enlace enlace-peligro" onClick={() => eliminar(m)}>
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
