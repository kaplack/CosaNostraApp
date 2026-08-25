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
