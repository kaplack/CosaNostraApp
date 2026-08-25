# Cosa Nostra Admin

Panel administrativo independiente para `admin.cosanostra.pe`.

## Desarrollo local

```bash
npm install
npm run dev
```

La API se configura en `.env`:

```bash
VITE_API_URL=http://localhost:3001/api
```

## Vercel

Crea un segundo proyecto desde el mismo repositorio y usa estas opciones:

- Root Directory: `admin`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Dominio: `admin.cosanostra.pe`
- `VITE_API_URL`: la URL pública del backend terminada en `/api`

El proyecto público continúa usando `frontend` como Root Directory. Las rutas
administrativas antiguas permanecen allí durante la migración.

## PWA y notificaciones

La aplicación registra `/sw.js` y puede instalarse desde el navegador. El botón
de campana del panel solicita permiso y registra el dispositivo en el backend.

El backend necesita estas variables en Render:

```bash
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:admin@cosanostra.pe
```

Genera una pareja de claves una sola vez desde `backend` con:

```bash
npx web-push generate-vapid-keys --json
```

La clave privada solo debe guardarse en Render. No debe agregarse a Git.
