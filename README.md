# NeutronTech

NeutronTech Website — tienda de hardware con carrito y chatbot (Gemini).

- `frontend/` — sitio estático (HTML/CSS/JS + `images/`) → **Vercel**
- `backend/` — API Express + PostgreSQL + Gemini → **Render**
- `backend/db/` — `schema.sql` y `seed.sql` (se aplican solos al arrancar si la tabla está vacía)

## Desarrollo local

```bash
npm install
cp backend/.env.example backend/.env   # y rellena los valores
npm run dev                            # http://localhost:3000
```

El backend también sirve el frontend, así que `http://localhost:3000/index.html` funciona directamente.

## Deploy

### 1. Backend + base de datos en Render
1. Render → **New → Blueprint** → elige este repo (usa `render.yaml`).
2. Crea `neutrontech-api` (web, free) y `neutrontech-db` (Postgres, free).
3. Rellena las variables que pide:
   - `GEMINI_API_KEY` — tu clave de Google AI Studio
   - `FRONTEND_URL` — la URL de Vercel (ej. `https://neutrontech.vercel.app`; admite varias separadas por comas)
4. Comprueba `https://<servicio>.onrender.com/health`.

### 2. Frontend en Vercel
1. Vercel → **Add New → Project** → importa este repo.
2. **Root Directory: `frontend`**, Framework Preset: *Other*, sin build command.
3. Deploy.

Si la URL de Render no es `https://neutrontech-api.onrender.com`, cámbiala en `frontend/js/config.js` (`RENDER_API_URL`).

> El plan free de Render duerme el servicio tras 15 min sin tráfico; la primera petición tarda ~50 s.
