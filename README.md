# Monetra

Aplicación web inicial de finanzas personales: resumen, ingresos, gastos, historial, búsqueda y personalización visual.

## Requisitos

- Node.js 20 o superior
- Cuenta gratuita de Supabase
- Cuenta de GitHub
- Cuenta de Netlify

## 1. Ejecutar en tu computadora

```bash
npm install
cp .env.example .env
npm run dev
```

Abre la dirección local que indique Vite (normalmente http://localhost:5173).

## 2. Crear y conectar Supabase

1. Crea un proyecto en https://supabase.com.
2. En el panel del proyecto abre **SQL Editor**.
3. Copia y ejecuta todo el contenido de `supabase/schema.sql`.
4. En **Project Settings → API** (o **Connect**) copia la Project URL y la clave publicable. En proyectos antiguos puede aparecer como `anon` / `public`.
5. Pega esos valores en `.env`:

```env
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICABLE
```

6. Guarda el archivo y reinicia `npm run dev`.

**Seguridad:** nunca uses `service_role` / secret key en el frontend. La clave publicable sí está diseñada para el cliente; Row Level Security (RLS) protege los registros por usuario. No desactives RLS.

Para pruebas de autenticación, revisa **Authentication → URL Configuration** en Supabase. Añade tu URL local y, después del despliegue, la URL de Netlify a los redirect URLs permitidos.

## 3. Subir el código a GitHub

Crea un repositorio vacío en GitHub. Desde la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Initial Monetra app"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPOSITORIO.git
git push -u origin main
```

No subas `.env`. Ya está incluido en `.gitignore`. Si alguna vez se subió una clave por error, rótala en Supabase.

## 4. Publicar en Netlify

1. En Netlify selecciona **Add new site → Import an existing project**.
2. Conecta GitHub y selecciona el repositorio.
3. Netlify detectará `netlify.toml`. Confirma:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Antes de desplegar, abre **Site configuration → Environment variables** y añade:
   - `VITE_SUPABASE_URL` = Project URL de Supabase
   - `VITE_SUPABASE_ANON_KEY` = clave publicable de Supabase
5. Pulsa **Deploy**. Si ya habías desplegado antes de añadir las variables, ejecuta un nuevo deploy.

Luego copia el dominio de Netlify (por ejemplo `https://tu-sitio.netlify.app`) y agrégalo a Supabase → Authentication → URL Configuration:
- Site URL: tu dominio de Netlify
- Redirect URLs: `https://tu-sitio.netlify.app/**`
- Conserva también `http://localhost:5173/**` para desarrollo.

## 5. ¿Y GitHub Pages?

GitHub es donde guardas el código fuente. Netlify es quien compila y publica la web. No necesitas activar GitHub Pages si vas a usar Netlify. El mismo repositorio de GitHub queda conectado a Netlify y cada `git push` puede disparar un nuevo despliegue.

## Qué incluye esta primera versión

- Registro e inicio de sesión con Supabase Auth.
- Alta, lectura y eliminación de ingresos y gastos.
- Historial con búsqueda.
- Dashboard con balance y gráfico de seis meses.
- Personalización de color, moneda, densidad y widgets.
- Preferencias visuales guardadas localmente en el navegador.
- SQL con RLS y tabla preparada para preferencias sincronizadas.

## Límites de esta versión

Es una primera base funcional, no todavía una plataforma financiera completa. El dashboard muestra totales de todos los movimientos registrados, no solo del mes actual. Las preferencias se guardan en el navegador por ahora; la tabla `user_preferences` queda creada para implementar sincronización entre dispositivos. Todavía no hay edición de movimientos, presupuestos, adjuntos de facturas ni conexión bancaria. Esas funciones se pueden añadir por etapas.

Antes de usar datos financieros reales, prueba el acceso, el aislamiento entre cuentas y las políticas RLS. No almacenes números completos de tarjetas, claves bancarias ni credenciales.
