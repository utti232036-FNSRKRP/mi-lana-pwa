# Mi Lana

PWA en Next.js para registrar ingresos y gastos sin internet, con presupuesto mensual, Toasts y alertas del sistema al 80% y al 100%.

## Requisitos

- Node.js 20.9 o más reciente
- npm

## Comandos

| Comando | Para qué |
|---|---|
| `npm install` | Instala las dependencias (solo la primera vez) |
| `npm run dev` | Modo desarrollo en http://localhost:3000 (sin Service Worker) |
| `npm run build` | Compila la versión de producción |
| `npm start` | Corre la versión compilada en http://localhost:3000 (con Service Worker) |

El modo sin internet, la instalación y las notificaciones solo funcionan con `npm run build` + `npm start`, o publicada en Vercel con HTTPS.

## Estructura

- `app/page.tsx`: página única
- `app/manifest.ts`: manifiesto (se publica como `/manifest.webmanifest`)
- `components/`: interfaz (resumen, formulario, presupuesto, historial, ajustes, Toasts)
- `lib/almacen.ts`: localStorage, respaldo e importación
- `lib/reglas.ts`: cálculos del presupuesto y alertas
- `lib/validacion.ts`: validación de montos, conceptos y respaldos
- `lib/pwa.ts`: registro del Service Worker, permisos, notificaciones e instalación
- `public/sw.js`: Service Worker escrito a mano (Cache First y Network First)
