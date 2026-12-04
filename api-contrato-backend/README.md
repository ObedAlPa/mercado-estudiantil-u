# API local del mercado estudiantil (caso API, semana 7)

Backend de demostración que implementa el contrato `openapi.yaml`: registro con correo
institucional, catálogo con búsqueda/filtro/orden, publicaciones propias, reportes y
moderación administrativa. Todo está en memoria y se reinicia al arrancar el servidor.

## Requisitos

- Node.js 18+ y npm (se verificó con Node v24.18.1 y npm 12.2.0).
- Python 3 con `python-docx` solo si se quiere regenerar el `.docx`.

## Arranque exacto

Desde esta carpeta (`api-contrato-backend`):

```bash
npm install
npm start
```

El servidor queda en `http://127.0.0.1:4010` (puerto configurable con `PORT`).
Para comprobarlo sin Bruno:

```bash
curl -s http://127.0.0.1:4010/categories
curl -s -X POST http://127.0.0.1:4010/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"ana@universidad.edu","password":"demo1234"}'
```

## Datos sembrados y tokens de demo

| Usuario | Correo | Contraseña | Rol | Token bearer |
| --- | --- | --- | --- | --- |
| Ana Pérez | `ana@universidad.edu` | `demo1234` | vendedor | `token.simple.u1.demo` |
| Lucas Ruiz | `lucas@universidad.edu` | `demo1234` | vendedor | `token.simple.u2.demo` |
| Docente moderador | `admin@universidad.edu` | `demo1234` | administrador | `token.simple.u3.demo` |

Los tokens son predecibles a propósito (`token.simple.<id>.demo`) y sirven solo para
esta práctica local; no son seguridad real. Las cuentas se crean al iniciar el backend,
así que reiniciarlo restaura el estado (6 publicaciones, 4 categorías y 1 reporte).

Se aceptan como correos institucionales los dominios terminados en `.edu` o `.ac`, con o
sin sufijo de país (`universidad.edu`, `uni.edu.mx`, `uni.ac.uk`). Se rechazan dominios
públicos como `gmail.com`.

## Colección Bruno y evidencia

La colección está en `bruno/` y usa el entorno `Local` (`bruno/environments/Local.bru`)
con `baseUrl` y los tres tokens. Cada archivo `.bru` corresponde a un caso de éxito o error.

```bash
cd bruno
npx --no-install @usebruno/cli run . --env Local
```

Bru CLI 4.x exige ejecutarse desde la raíz de la colección (`bruno/`); por eso el
comando usa `.` en lugar de `./bruno`. La colección define un script post-response que
imprime `STATUS:` y `BODY:` para cada petición, así que la terminal muestra códigos y
cuerpos. La salida real de esa ejecución se guardó en `evidence/bruno-cli-output.txt`
(33 peticiones, 33 completadas; códigos observados: 200, 201, 204, 400, 401, 403, 404 y 409).
Si la CLI no está disponible, también se puede importar `bruno/` en la GUI de Bruno y
ejecutarla con el entorno `Local`, o usar `curl` contra los mismos endpoints.

## Estructura

- `openapi.yaml`: contrato OpenAPI 3.1 en español.
- `src/`: servidor Express, datos sembrados, validación y tokens de demo.
- `bruno/`: colección con peticiones para 200, 201, 204, 400, 401, 403, 404 y 409.
- `evidence/`: salida real de la terminal.
- `Contrato_API_y_Evidencia_Bruno_Semana7.docx`: documento de entrega.

## Fuera de alcance

Sin credenciales de Supabase, sin secretos, sin llamadas externas, sin pagos, envíos ni
chat. La persistencia es solo en memoria y los tokens se simplifican frente a JWT reales.
