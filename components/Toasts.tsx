"use client";

export type TipoToast = "exito" | "aviso" | "peligro" | "info";

export interface Toast {
  id: number;
  tipo: TipoToast;
  texto: string;
}

export default function Toasts({ lista, cerrar }: { lista: Toast[]; cerrar: (id: number) => void }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {lista.map((t) => (
        <div key={t.id} className={`toast toast-${t.tipo}`}>
          <span>{t.texto}</span>
          <button type="button" className="toast-cerrar" aria-label="Cerrar aviso" onClick={() => cerrar(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
