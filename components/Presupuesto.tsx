"use client";

import { useState, type FormEvent } from "react";
import { centavosATexto, pesos } from "@/lib/formato";
import { parsearMonto } from "@/lib/validacion";

interface Props {
  actual: number | null;
  guardar: (centavos: number) => void;
}

export default function Presupuesto({ actual, guardar }: Props) {
  const [texto, setTexto] = useState(actual === null ? "" : centavosATexto(actual));
  const [error, setError] = useState("");

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const r = parsearMonto(texto);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError("");
    guardar(r.valor);
  };

  return (
    <section className="tarjeta" aria-labelledby="titulo-presupuesto">
      <h2 id="titulo-presupuesto">Presupuesto del mes</h2>
      <form className="fila" onSubmit={enviar} noValidate>
        <label className="campo campo-crece">
          <span>Límite de gasto (MXN)</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-invalid={error !== ""}
          />
        </label>
        <button type="submit" className="boton">
          {actual === null ? "Guardar" : "Actualizar"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {actual !== null && <p className="nota">Presupuesto actual: {pesos(actual)}</p>}
    </section>
  );
}
