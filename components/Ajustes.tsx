"use client";

import { useRef } from "react";
import type { EstadoPermiso } from "@/lib/pwa";

interface Props {
  permiso: EstadoPermiso;
  activarAlertas: () => void;
  exportar: () => void;
  importar: (archivo: File) => void;
  borrarTodo: () => void;
  esIOS: boolean;
}

const textoPermiso: Record<EstadoPermiso, string> = {
  default: "Activa las alertas para recibir un aviso del sistema al llegar al 80% y al pasar tu presupuesto.",
  granted: "Las alertas del sistema están activas.",
  denied: "Bloqueaste las notificaciones. Puedes permitirlas en la configuración del navegador; mientras tanto, los avisos salen dentro de la app.",
  "no-disponible": "Este navegador no permite notificaciones del sistema. Los avisos saldrán dentro de la app.",
};

export default function Ajustes({ permiso, activarAlertas, exportar, importar, borrarTodo, esIOS }: Props) {
  const refArchivo = useRef<HTMLInputElement>(null);

  return (
    <section className="tarjeta" aria-labelledby="titulo-ajustes">
      <h2 id="titulo-ajustes">Ajustes</h2>

      <div className="ajuste">
        <div>
          <strong>Alertas de presupuesto</strong>
          <p className="nota">{textoPermiso[permiso]}</p>
          {permiso === "no-disponible" && esIOS && (
            <p className="nota">En iPhone, primero agrega Mi Lana a la pantalla de inicio y ábrela desde ahí.</p>
          )}
        </div>
        {permiso === "default" && (
          <button type="button" className="boton" onClick={activarAlertas}>
            Activar alertas
          </button>
        )}
      </div>

      <div className="ajuste">
        <div>
          <strong>Respaldo</strong>
          <p className="nota">
            Exporta tus datos antes de borrar los datos del navegador o cambiar de teléfono. Este archivo es la única copia de tus movimientos.
          </p>
        </div>
        <div className="botones">
          <button type="button" className="boton boton-claro" onClick={exportar}>
            Exportar
          </button>
          <button type="button" className="boton boton-claro" onClick={() => refArchivo.current?.click()}>
            Importar
          </button>
          <input
            ref={refArchivo}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const archivo = e.target.files?.[0];
              if (archivo) importar(archivo);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="ajuste">
        <div>
          <strong>Borrar todo</strong>
          <p className="nota">Elimina el presupuesto y todos los movimientos de este dispositivo.</p>
        </div>
        <button type="button" className="boton boton-peligro" onClick={borrarTodo}>
          Borrar todo
        </button>
      </div>

      <p className="privacidad">Tus datos se quedan en tu teléfono. Sin cuentas, sin servidores, sin anuncios.</p>
    </section>
  );
}
