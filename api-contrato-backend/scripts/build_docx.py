"""Build the Week 7 DOCX deliverable from the real Bruno CLI output."""

import json
import re
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence" / "bruno-cli-output.txt"
OPENAPI = ROOT / "openapi.yaml"
OUTPUT = ROOT / "Contrato_API_y_Evidencia_Bruno_Semana7.docx"

EXPECTED_CODES = {"200", "201", "204", "400", "401", "403", "404", "409"}

ENDPOINTS = [
    ("POST", "/auth/register", "Público", "201", "400 correo no institucional/datos inválidos; 409 duplicado"),
    ("POST", "/auth/login", "Público", "200", "401 credenciales inválidas"),
    ("GET", "/categories", "Público", "200", "—"),
    ("GET", "/catalog?search=&category=&sort=", "Público", "200 (incluye lista vacía)", "400 sort inválido"),
    ("GET", "/products/{id}", "Público", "200", "404 inexistente/oculta/eliminada"),
    ("POST", "/products", "Vendedor", "201", "401 sin token; 400 validación (máx. 3 fotos)"),
    ("PATCH", "/products/{id}", "Vendedor dueño", "200", "401; 403 si no es dueño; 404"),
    ("PATCH", "/products/{id}/status", "Vendedor dueño", "200", "401; 403; 404; 400 estado inválido"),
    ("DELETE", "/products/{id}", "Vendedor dueño", "204", "401; 403; 404"),
    ("GET", "/me/products", "Vendedor", "200", "401"),
    ("POST", "/reports", "Comprador/vendedor", "201", "401; 400 datos inválidos"),
    ("GET", "/admin/reports", "Admin/docente", "200", "401; 403 si no es admin"),
    ("PATCH", "/admin/reports/{id}", "Admin/docente", "200", "401; 403; 404; 400 resolución inválida"),
    ("PATCH", "/admin/products/{id}/moderation", "Admin/docente", "200 ocultar/restaurar", "401; 403; 404; 400 estado inválido"),
]

CONTRACT_SNIPPETS = [
    (
        "Seguridad (bearerAuth)",
        """  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: token.simple""",
    ),
    (
        "Parámetros de búsqueda, filtro y orden",
        """      schema:
        type: string
        enum: [recent, price]
        default: recent
      example: recent""",
    ),
    (
        "Límite de fotos en ProductInput",
        """        photos:
          type: array
          maxItems: 3
          description: Máximo 3 fotos; más de 3 produce 400.""",
    ),
    (
        "Respuestas explícitas de /catalog",
        """      responses:
        '200':
          description: Lista de resultados; puede estar vacía.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProductList'
        '400':
          description: Parámetro `sort` inválido.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'""",
    ),
]


def request_map():
    """Map request number to method and path from the .bru files."""
    result = {}
    for path in (ROOT / "bruno").glob("[0-9][0-9]-*.bru"):
        seq = int(path.name[:2])
        text = path.read_text(encoding="utf-8")
        method = re.search(r"^(get|post|patch|delete)\s*\{", text, re.MULTILINE)
        url = re.search(r"^\s*url: \{\{baseUrl\}\}(\S+)", text, re.MULTILINE)
        if method and url:
            result[seq] = f"{method.group(1).upper()} {url.group(1)}"
    return result


def parse_evidence():
    lines = EVIDENCE.read_text(encoding="utf-8").splitlines()
    pattern = re.compile(r"^(\d{2})-(.+?) \((\d{3}) ([A-Za-z ]+)\) - \d+ ms$")
    rows = []
    for index, line in enumerate(lines):
        match = pattern.match(line)
        if not match:
            continue
        seq, name, code, status_text = match.groups()
        body = ""
        for following in lines[index + 1 : index + 5]:
            if following.startswith("BODY: "):
                body = following[6:]
                break
            if pattern.match(following):
                break
        rows.append((int(seq), name.strip(), code, status_text.strip(), body))
    return rows, lines


def observed_result(code, body, status_text):
    if not body or body == '""':
        return "204 sin cuerpo: baja lógica registrada"
    try:
        data = json.loads(body)
    except json.JSONDecodeError:
        return status_text
    if isinstance(data, dict) and "error" in data:
        return f"{data['error']}: {data['message']}"
    if isinstance(data, dict) and "items" in data:
        return f"{status_text}; total={data['total']} elementos"
    if isinstance(data, dict) and "token" in data:
        return f"{status_text}; token={data['token']} para {data['user']['id']}"
    if isinstance(data, dict) and "status" in data and "id" in data:
        return f"{status_text}; id={data['id']}, status={data['status']}"
    if isinstance(data, dict) and "id" in data:
        return f"{status_text}; id={data['id']} creado"
    return status_text


def set_cell_text(cell, text, size=8):
    cell.text = ""
    paragraph = cell.paragraphs[0]
    run = paragraph.add_run(text)
    run.font.size = Pt(size)


def add_table(document, headers, rows, widths=None, size=8):
    table = document.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    for index, header in enumerate(headers):
        set_cell_text(table.rows[0].cells[index], header, size)
        for run in table.rows[0].cells[index].paragraphs[0].runs:
            run.bold = True
    for row in rows:
        cells = table.add_row().cells
        for index, value in enumerate(row):
            set_cell_text(cells[index], str(value), size)
    if widths:
        for row in table.rows:
            for index, width in enumerate(widths):
                row.cells[index].width = width
    return table


def add_code_block(document, text, size=7):
    for line in text.splitlines() or [""]:
        paragraph = document.add_paragraph()
        paragraph.paragraph_format.space_after = Pt(0)
        paragraph.paragraph_format.space_before = Pt(0)
        run = paragraph.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(size)


def build():
    rows, evidence_lines = parse_evidence()
    observed_codes = {row[2] for row in rows}
    assert EXPECTED_CODES <= observed_codes, f"Faltan códigos: {EXPECTED_CODES - observed_codes}"
    assert len(rows) == 33, f"Se esperaban 33 peticiones, se encontraron {len(rows)}"

    contract_text = OPENAPI.read_text(encoding="utf-8")
    for title, snippet in CONTRACT_SNIPPETS:
        assert snippet in contract_text, f"Fragmento no encontrado en openapi.yaml: {title}"

    endpoints = request_map()
    assert len(endpoints) == 33

    document = Document()
    styles = document.styles
    styles["Normal"].font.name = "Calibri"
    styles["Normal"].font.size = Pt(10)

    title = document.add_heading("Contrato de API y evidencia con Bruno CLI", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle = document.add_paragraph("Mercado estudiantil universitario — Semana 7")
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER

    document.add_heading("1. Contexto y decisión del caso API", level=1)
    document.add_paragraph(
        "La aplicación web permite saber qué venden los estudiantes de la universidad. "
        "Es una experiencia en español, mobile-first, con tres roles: comprador, vendedor "
        "y administrador/docente moderador. El producto final incluye registro e ingreso con correo "
        "institucional, publicación de ofertas (hasta tres fotos), catálogo con búsqueda, filtro "
        "por categoría y orden por recientes o precio, detalle con contacto por WhatsApp, "
        "Mi perfil y panel de moderación. Quedan fuera de alcance pagos, envíos, chat interno y app nativa."
    )
    document.add_paragraph(
        "Se eligió el caso API porque la arquitectura prevista usa Supabase como BaaS/API: "
        "Supabase Auth gestiona el ingreso, PostgreSQL/PostgREST expone las tablas, Storage "
        "guarda las fotos y Row Level Security (RLS) garantiza que cada estudiante edite solo "
        "sus publicaciones y que solo el docente modere. El frontend en React+Vite sobre Vercel "
        "consume ese contrato HTTP. Esta entrega materializa esa idea con un backend local que "
        "reproduce el contrato sin credenciales ni llamadas externas: los tokens "
        "token.simple.<id>.demo sustituyen al JWT de Supabase solo a efectos de demostración."
    )
    document.add_paragraph(
        "Dominio institucional aceptado: terminado en .edu o .ac, con o sin sufijo de país "
        "(universidad.edu, uni.edu.mx, uni.ac.uk). Se rechazan dominios públicos como gmail.com."
    )

    document.add_heading("2. Tabla de endpoints del contrato", level=1)
    add_table(
        document,
        ["Método", "Ruta", "Rol", "Éxito", "Errores"],
        ENDPOINTS,
        size=8,
    )
    document.add_paragraph(
        "El contrato completo está en openapi.yaml (OpenAPI 3.1). Seguridad global: bearerAuth. "
        "Esquemas documentados: User, Product, Category, Report, Error y los cuerpos de entrada "
        "necesarios. Todas las operaciones declaran explícitamente sus respuestas."
    )

    document.add_heading("3. Fragmentos clave del contrato", level=1)
    for heading, snippet in CONTRACT_SNIPPETS:
        paragraph = document.add_paragraph()
        run = paragraph.add_run(heading)
        run.bold = True
        add_code_block(document, snippet)
        document.add_paragraph()

    document.add_heading("4. Evidencia observada: código → endpoint → resultado", level=1)
    document.add_paragraph(
        f"Ejecución real de Bruno CLI 4.4.0: {len(rows)} peticiones, {len(rows)} completadas. "
        "Códigos observados: " + ", ".join(sorted(observed_codes)) + "."
    )
    evidence_table_rows = []
    for seq, name, code, status_text, body in rows:
        endpoint = endpoints.get(seq, "(ver .bru)")
        evidence_table_rows.append((code, endpoint, observed_result(code, body, status_text), name))
    add_table(
        document,
        ["Código", "Endpoint", "Resultado observado", "Petición Bruno"],
        evidence_table_rows,
        size=7,
    )

    document.add_heading("5. Salida real de Bruno CLI", level=1)
    document.add_paragraph(
        "Comando ejecutado desde la carpeta bruno/: "
        "npx --no-install @usebruno/cli run . --env Local"
    )
    document.add_paragraph(
        "El texto siguiente es la salida íntegra de la terminal, redirigida con tee a "
        "evidence/bruno-cli-output.txt. Incluye el código de estado y el cuerpo impresos por "
        "un script post-response definido a nivel de colección."
    )
    add_code_block(document, "\n".join(evidence_lines), size=7)

    document.add_heading("6. Cómo importar la colección en la GUI de Bruno", level=1)
    for step in [
        "Arrancar el backend: desde api-contrato-backend ejecutar npm install y npm start (puerto 4010).",
        "Abrir Bruno y elegir Create collection → Import collection → Folder; seleccionar la carpeta bruno/.",
        "En el selector de entornos de la colección, elegir el entorno Local (baseUrl y los tres tokens ya están definidos en bruno/environments/Local.bru).",
        "Ejecutar las peticiones 01 a 33 en orden: las mutaciones (registro, publicación, borrado, reportes y moderación) dependen del estado sembrado. Para repetir desde cero, reiniciar el backend.",
        "Si se prefiere la terminal: cd bruno && npx @usebruno/cli run . --env Local.",
    ]:
        document.add_paragraph(step, style="List Number")

    document.add_heading("7. Nota de honestidad sobre la evidencia", level=1)
    document.add_paragraph(
        "La evidencia de este documento y el archivo evidence/bruno-cli-output.txt son salida REAL "
        "de la terminal de Bruno CLI 4.4.0, capturada con tee mientras el backend local estaba en "
        "ejecución. Los cuerpos mostrados provienen de las respuestas HTTP efectivas. "
        "NO se generaron capturas de la interfaz gráfica en este entorno: no se presentan imágenes "
        "de la GUI de Bruno y ninguna parte del texto debe interpretarse como una captura de pantalla."
    )
    document.add_paragraph(
        "Limitaciones adicionales: el almacenamiento es en memoria y se reinicia con el servidor; "
        "los tokens son predecibles y no sustituyen a JWT reales; no se usaron credenciales de "
        "Supabase ni servicios externos."
    )

    document.save(OUTPUT)
    print(f"Generated {OUTPUT} with {len(rows)} evidence rows and {len(ENDPOINTS)} endpoints")


if __name__ == "__main__":
    build()
