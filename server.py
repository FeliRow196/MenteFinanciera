import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import requests
from dotenv import load_dotenv

# Cargar variables de entorno desde el archivo .env
load_dotenv()

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)  # Permite peticiones desde el frontend si cambias de puerto

# Obtener la API key de las variables de entorno
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
if not GEMINI_API_KEY or GEMINI_API_KEY == "Pega_aqui_tu_nueva_clave_de_Google_AI_Studio":
    print("¡ADVERTENCIA! No has configurado tu GEMINI_API_KEY en el archivo .env.")

# URL de la API de Google (Usando v1beta para la versión 2.5)
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}"

@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

@app.route('/api/chat', methods=['POST'])
def chat_proxy():
    if not GEMINI_API_KEY or GEMINI_API_KEY == "Pega_aqui_tu_nueva_clave_de_Google_AI_Studio":
        return jsonify({"error": "La API Key no está configurada en el servidor (.env)."}), 500

    try:
        data = request.get_json()
        
        # Reenviamos el payload tal cual viene del frontend hacia Google
        response = requests.post(API_URL, json=data, headers={'Content-Type': 'application/json'})
        
        # Devolvemos la respuesta de Google al frontend
        return jsonify(response.json()), response.status_code

    except Exception as e:
        print(f"Error en el proxy: {e}")
        return jsonify({"error": "Error interno del servidor", "details": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    print(f"Iniciando servidor de Mente Financiera en http://0.0.0.0:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
