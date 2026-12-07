"use client";

import { nombreMes, pesos } from "@/lib/formato";
import { nivelBarra, type Resumen as DatosResumen } from "@/lib/reglas";

export default function Resumen({ resumen, mes }: { resumen: DatosResumen; mes: string }) {
  const { saldo, ingresosMes, gastosMes, presupuesto, disponible, porcentaje, cuantoHoy, diasRestantes } = resumen;
  const nivel = nivelBarra(porcentaje);
  const ancho = Math.min(100, porcentaje);

  return (
    <section className="tarjeta resumen" aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen">Resumen de {nombreMes(mes)}</h2>

      <div className="cifras">
        <div className="cifra cifra-principal">
          <span className="etiqueta">Te queda del presupuesto</span>
          <strong className={disponible !== null && disponible < 0 ? "negativo" : ""}>
            {disponible === null ? "Sin presupuesto" : pesos(disponible)}
          </strong>
        </div>
        <div className="cifra">
          <span className="etiqueta">Puedes gastar hoy</span>
          <strong>{cuantoHoy === null ? "—" : pesos(cuantoHoy)}</strong>
          {cuantoHoy !== null && <small>{diasRestantes === 1 ? "Último día del mes" : `Quedan ${diasRestantes} días`}</small>}
        </div>
        <div className="cifra">
          <span className="etiqueta">Ingresos del mes</span>
          <strong className="positivo">{pesos(ingresosMes)}</strong>
        </div>
        <div className="cifra">
          <span className="etiqueta">Gastos del mes</span>
          <strong>{pesos(gastosMes)}</strong>
        </div>
        <div className="cifra">
          <span className="etiqueta">Saldo</span>
          <strong className={saldo < 0 ? "negativo" : ""}>{pesos(saldo)}</strong>
          <small>Ingresos menos gastos registrados</small>
        </div>
      </div>

      {presupuesto !== null ? (
        <div className="barra-bloque">
          <div
            className="barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(ancho)}
            aria-label="Presupuesto usado"
          >
            <div className={`barra-relleno barra-${nivel}`} style={{ width: `${ancho}%` }} />
          </div>
          <p className={`barra-texto texto-${nivel}`}>
            {Math.floor(porcentaje)}% usado de {pesos(presupuesto)}
            {disponible !== null && (disponible >= 0 ? ` · quedan ${pesos(disponible)}` : ` · te pasaste por ${pesos(-disponible)}`)}
          </p>
        </div>
      ) : (
        <p className="nota">Pon tu presupuesto del mes para ver la barra y recibir alertas.</p>
      )}
    </section>
  );
}
