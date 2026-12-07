"use client";

interface Props {
  enLinea: boolean;
  puedeInstalar: boolean;
  instalada: boolean;
  mostrarAyudaIOS: boolean;
  instalar: () => void;
}

export default function Encabezado({ enLinea, puedeInstalar, instalada, mostrarAyudaIOS, instalar }: Props) {
  return (
    <header className="encabezado">
      <div className="marca">
        <img src="/icons/icon-192.png" alt="" width={40} height={40} />
        <div>
          <h1>Mi Lana</h1>
          <p>Tu cartera, aunque no tengas internet</p>
        </div>
      </div>
      <div className="encabezado-acciones">
        <span className={`conexion ${enLinea ? "conexion-si" : "conexion-no"}`}>
          <span className="punto" aria-hidden="true" />
          {enLinea ? "En línea" : "Modo offline"}
        </span>
        {puedeInstalar && !instalada && (
          <button type="button" className="boton boton-claro" onClick={instalar}>
            Instalar app
          </button>
        )}
      </div>
      {mostrarAyudaIOS && !instalada && (
        <p className="ayuda-ios">
          En iPhone: toca Compartir y luego &quot;Agregar a pantalla de inicio&quot;. Así funcionan las alertas y tus datos se cuidan mejor.
        </p>
      )}
    </header>
  );
}
