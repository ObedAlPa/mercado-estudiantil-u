# Mercado U · Frontend

Frontend mobile-first en español para la app «saber qué venden los estudiantes de la universidad». Hecho con Vite + React, sin Tailwind ni react-router: la navegación usa `#/rutas` propias, compatible con Vercel sin rewrites.

## Desplegar en Vercel (rápido)

1. Sube **solo la carpeta `frontend`** a un repositorio nuevo (o importa esa carpeta como root del proyecto en Vercel).
2. En Vercel: **Framework Preset: Vite**.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Variable de entorno opcional: `VITE_API_URL` con la URL base de tu backend (por ejemplo `https://tu-backend.vercel.app`). Si la dejas sin definir, no hace falta configurar nada más.

También funciona en local:

```bash
npm install
npm run dev
```

Para probar el build de producción: `npm run build` y `npm run preview`.

## Modo demo (sin backend)

Si **no** existe `VITE_API_URL`, la app corre en **modo demo**: un repositorio en `localStorage` con el mismo contrato que la API, 4 categorías (comida, útiles, ropa, tutorías), 6 ofertas, 2 reportes y cuentas de estudiante y administrador. La interfaz muestra siempre una franja «Modo demo» para que quede claro.

Cuentas de prueba (contraseña `demo1234`):

| Rol | Correo |
| --- | --- |
| Vendedora | `ana@universidad.edu` |
| Comprador | `luis@universidad.edu` |
| Administrador | `docente@universidad.edu` |

Los cambios se guardan en el navegador. Para volver a los datos iniciales, borra el almacenamiento local del sitio.

## Modo API

Define `VITE_API_URL` antes de compilar. La capa `src/api.js` llama a los endpoints del contrato (`api-contrato-backend/openapi.yaml`):

- `POST /auth/register`, `POST /auth/login`, `GET /categories`
- `GET /catalog`, `GET /products/:id`
- `POST /products`, `PATCH /products/:id`, `PATCH /products/:id/status`, `DELETE /products/:id`, `GET /me/products`
- `POST /reports`, `GET /admin/reports`, `PATCH /admin/reports/:id`, `PATCH /admin/products/:id/moderation`

El token se envía como `Bearer` y se guarda en `localStorage`.

## Pantallas

1. Acceso · 2. Registro · 3. Login · 4. Catálogo (búsqueda, categoría, orden, estados vacío/sin resultados) · 5. Detalle de oferta (fotos, WhatsApp, reportar, estados agotada/oculta) · 6. Publicar oferta · 7. Mi perfil / Mis publicaciones · 8. Editar publicación · 9. Panel de administración (reportes y moderación).

## Limitaciones honestas

- Sin backend desplegado, **todo es demostración local**; los datos no son reales ni se comparten entre dispositivos.
- En modo API, el formulario usa **URLs de fotos** porque el contrato define `photos: string[]` (en demo puedes subir archivos y se guardan como datos en el navegador).
- El contrato no tiene endpoint de perfil: en modo API, los cambios de nombre visible y WhatsApp se guardan solo en la sesión del dispositivo.
- «Contactar por WhatsApp» abre un enlace `wa.me` que inicia el usuario; la app no realiza llamadas a servicios externos por su cuenta.
- No hay credenciales, secretos ni claves en el repositorio.
