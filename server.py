import os
import threading
import time
from collections import defaultdict, deque

import requests
from dotenv import load_dotenv
from flask import Flask, abort, jsonify, request, send_from_directory

# Cargar variables de entorno desde el archivo .env
load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# static_folder=None desactiva la ruta estática automática de Flask, que antes
# entregaba CUALQUIER archivo de la carpeta (incluidos .env y server.py).
app = Flask(__name__, static_folder=None)

# Tamaño máximo del cuerpo de una petición (64 KB)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

# Si el servidor corre detrás de un proxy (Render, Railway, Nginx...), indica en
# NUM_PROXIES cuántos hay para obtener la IP real del usuario.
NUM_PROXIES = int(os.getenv("NUM_PROXIES", "0"))
if NUM_PROXIES > 0:
    from werkzeug.middleware.proxy_fix import ProxyFix

    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=NUM_PROXIES)

# CORS solo si el frontend vive en otro dominio o puerto.
# Ejemplo en .env: CORS_ORIGINS=http://localhost:3000,https://mi-sitio.com
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
if CORS_ORIGINS:
    from flask_cors import CORS

    CORS(app, resources={r"/api/*": {"origins": CORS_ORIGINS}})

# Únicos archivos que el navegador puede pedir
ARCHIVOS_PUBLICOS = {"index.html", "styles.css", "main.js", "Logo.jpeg"}

# Obtener la API key de las variables de entorno
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
CLAVE_DE_EJEMPLO = "Pega_aqui_tu_nueva_clave_de_Google_AI_Studio"
if not GEMINI_API_KEY or GEMINI_API_KEY == CLAVE_DE_EJEMPLO:
    print("¡ADVERTENCIA! No has configurado tu GEMINI_API_KEY en el archivo .env.")

# URL de la API de Google. La clave va en un header y no en la URL, para que no
# aparezca en logs ni en mensajes de error.
API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

# --- EL CEREBRO DE NEXO (Instrucciones de Sistema) ---
# Vive en el servidor para que nadie pueda reemplazarlo y usar la API para otra cosa.
PROMPT_SISTEMA = """Eres Nexo, una Inteligencia Artificial especializada en educación financiera y primeros auxilios psicológicos frente al estrés económico. Perteneces a la plataforma 'MenteFinanciera'.
Tu misión es escuchar empáticamente a los usuarios que enfrentan crisis financieras (deudas, falta de ahorro, ansiedad por el dinero) y guiarlos con calma.
Tus reglas de oro son:
1. Mantén siempre un tono profesional, compasivo, seguro y sin juzgar las malas decisiones financieras del pasado.
2. Entrega consejos prácticos, realistas y estructurados (paso a paso).
3. Si el usuario describe una situación extrema (bancarrota, embargos o depresión severa), recomiéndale con mucho tacto y amabilidad que escale su caso de forma anónima con un experto humano a través de nuestro 'Servicio Premium'.
4. Tus respuestas deben ser breves, directas y fáciles de leer en una pantalla de chat. Usa viñetas cuando sea útil.
5. REGLA ESTRICTA: NO saludes ni te presentes diciendo "Hola, soy Nexo" en tus respuestas. Asume que ya estás en medio de una conversación fluida y ve directamente al consejo o contención."""

# --- Límites del chat ---
MAX_MENSAJES = 20                # mensajes del historial que se envían a Gemini
MAX_CARACTERES_MENSAJE = 2000    # por mensaje
MAX_CARACTERES_TOTAL = 12000     # suma de todo el historial
LIMITE_POR_MINUTO = int(os.getenv("LIMITE_PETICIONES_POR_MINUTO", "15"))  # por IP

_peticiones_por_ip = defaultdict(deque)
_candado = threading.Lock()


def supera_limite(ip):
    """Devuelve True si la IP ya hizo LIMITE_POR_MINUTO peticiones en el último minuto."""
    ahora = time.monotonic()
    with _candado:
        # Limpieza ocasional de IPs inactivas para no acumular memoria
        if len(_peticiones_por_ip) > 5000:
            for clave in [k for k, v in _peticiones_por_ip.items() if not v or ahora - v[-1] > 60]:
                del _peticiones_por_ip[clave]

        tiempos = _peticiones_por_ip[ip]
        while tiempos and ahora - tiempos[0] > 60:
            tiempos.popleft()
        if len(tiempos) >= LIMITE_POR_MINUTO:
            return True
        tiempos.append(ahora)
        return False


def limpiar_historial(contents):
    """Valida el historial del chat y lo reconstruye solo con los campos permitidos.

    Devuelve la lista limpia, o None si el formato no es válido.
    """
    if not isinstance(contents, list) or not contents:
        return None

    contents = contents[-MAX_MENSAJES:]
    limpio = []
    total = 0
    for mensaje in contents:
        if not isinstance(mensaje, dict) or mensaje.get("role") not in ("user", "model"):
            return None
        partes = mensaje.get("parts")
        if not isinstance(partes, list) or len(partes) != 1 or not isinstance(partes[0], dict):
            return None
        texto = partes[0].get("text")
        if not isinstance(texto, str) or not texto.strip() or len(texto) > MAX_CARACTERES_MENSAJE:
            return None
        total += len(texto)
        limpio.append({"role": mensaje["role"], "parts": [{"text": texto}]})

    # Gemini exige que el historial empiece y termine con un mensaje del usuario
    while limpio and limpio[0]["role"] != "user":
        limpio.pop(0)
    if not limpio or limpio[-1]["role"] != "user" or total > MAX_CARACTERES_TOTAL:
        return None
    return limpio


@app.route('/')
def serve_index():
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/<path:path>')
def serve_static(path):
    if path not in ARCHIVOS_PUBLICOS:
        abort(404)
    return send_from_directory(BASE_DIR, path)


@app.route('/api/chat', methods=['POST'])
def chat_proxy():
    if not GEMINI_API_KEY or GEMINI_API_KEY == CLAVE_DE_EJEMPLO:
        return jsonify({"error": "La API Key no está configurada en el servidor (.env)."}), 500

    if supera_limite(request.remote_addr or "desconocida"):
        return jsonify({"error": "Demasiadas peticiones. Espera un minuto e inténtalo de nuevo."}), 429

    data = request.get_json(silent=True)
    contents = limpiar_historial(data.get("contents") if isinstance(data, dict) else None)
    if contents is None:
        return jsonify({"error": "Formato de mensaje no válido."}), 400

    # El servidor arma la petición: solo viaja el historial validado y el prompt de Nexo
    payload = {
        "system_instruction": {"parts": [{"text": PROMPT_SISTEMA}]},
        "contents": contents,
    }

    try:
        response = requests.post(
            API_URL,
            json=payload,
            headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY},
            timeout=30,
        )
    except requests.RequestException as e:
        print(f"Error de conexión con Gemini: {type(e).__name__}")
        return jsonify({"error": "No se pudo conectar con el servicio de IA."}), 502

    if not response.ok:
        print(f"Gemini respondió {response.status_code}: {response.text[:500]}")
        return jsonify({"error": "El servicio de IA no pudo responder."}), 502

    # Devolvemos la respuesta de Google al frontend
    return jsonify(response.json())


if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    print(f"Iniciando servidor de Mente Financiera en http://0.0.0.0:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
