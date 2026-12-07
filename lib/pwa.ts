export interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type EstadoPermiso = "no-disponible" | "default" | "granted" | "denied";

export function estadoPermiso(): EstadoPermiso {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return "no-disponible";
  return Notification.permission;
}

export async function pedirPermiso(): Promise<EstadoPermiso> {
  if (estadoPermiso() === "no-disponible") return "no-disponible";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function urlsCargadas(): string[] {
  const origen = location.origin;
  const recursos = performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((url) => url.startsWith(origen));
  return Array.from(new Set(["/", ...recursos.map((url) => new URL(url).pathname + new URL(url).search)]));
}

export async function registrarServiceWorker(alHaberVersionNueva: (trabajador: ServiceWorker) => void): Promise<void> {
  if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
  try {
    const registro = await navigator.serviceWorker.register("/sw.js", { scope: "/" });

    const vigilar = (trabajador: ServiceWorker | null) => {
      if (!trabajador) return;
      trabajador.addEventListener("statechange", () => {
        if (trabajador.state === "installed" && navigator.serviceWorker.controller) alHaberVersionNueva(trabajador);
      });
    };

    if (registro.waiting && navigator.serviceWorker.controller) alHaberVersionNueva(registro.waiting);
    vigilar(registro.installing);
    registro.addEventListener("updatefound", () => vigilar(registro.installing));

    const listo = await navigator.serviceWorker.ready;
    listo.active?.postMessage({ tipo: "PRECALENTAR", urls: urlsCargadas() });
  } catch {}
}

export function activarVersionNueva(trabajador: ServiceWorker): void {
  let recargado = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (recargado) return;
    recargado = true;
    location.reload();
  });
  trabajador.postMessage({ tipo: "ACTIVAR" });
}

export async function notificarSistema(titulo: string, cuerpo: string, etiqueta: string): Promise<boolean> {
  if (estadoPermiso() !== "granted") return false;
  try {
    const registro = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolver) => setTimeout(() => resolver(null), 3000)),
    ]);
    if (!registro?.active) return false;
    registro.active.postMessage({ tipo: "ALERTA", titulo, cuerpo, etiqueta });
    return true;
  } catch {
    return false;
  }
}

export function esIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function estaInstalada(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
