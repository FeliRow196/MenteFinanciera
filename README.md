<div align="center">

<img src="Logo.jpeg" alt="Logo de MenteFinanciera" width="110">

# MenteFinanciera

**Tu espacio seguro y anónimo para ordenar tus finanzas, con Nexo, un asistente de IA que te escucha sin juzgarte.**

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.0-000000?logo=flask&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-8E75B2?logo=googlegemini&logoColor=white)

</div>

---

## ¿Qué es?

La ansiedad económica afecta a muchas personas, pero pedir ayuda con deudas o con el ahorro da vergüenza. **MenteFinanciera** es una app web pensada para celular cuya misión es **democratizar la educación financiera y desestigmatizar la ansiedad económica** usando inteligencia artificial.

Su centro es **Nexo**, un asistente que combina educación financiera con primeros auxilios psicológicos. Escucha con empatía, entrega consejos prácticos paso a paso sobre deudas, ahorro y presupuesto, y cuando detecta una situación extrema (embargos, bancarrota o angustia severa) sugiere con tacto hablar con un experto humano.

## Capturas

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/capturas/1-bienvenida.png" width="190" alt="Pantalla de bienvenida"><br><sub><b>Bienvenida</b></sub></td>
    <td align="center"><img src="docs/capturas/2-inicio.png" width="190" alt="Pantalla de inicio"><br><sub><b>Inicio</b></sub></td>
    <td align="center"><img src="docs/capturas/3-aprende.png" width="190" alt="Píldoras financieras"><br><sub><b>Aprende</b></sub></td>
    <td align="center"><img src="docs/capturas/4-nexo.png" width="190" alt="Chat con Nexo"><br><sub><b>Nexo IA</b></sub></td>
  </tr>
</table>
</div>

## Funcionalidades

| Sección | Qué ofrece |
|:---|:---|
| 🏠 **Inicio** | Misión del proyecto, cómo funciona Nexo y equipo fundador |
| 💡 **Aprende** | 8 "píldoras financieras": regla 50/30/20, fondo de emergencia, psicología del gasto, gastos hormiga y más |
| 💬 **Nexo IA** | Chat con memoria de la conversación, impulsado por Google Gemini 2.5 Flash |
| 🧮 **Calculadora** | Reparte tu dinero en apartados por porcentaje; se guarda por usuario |
| 👤 **Expertos** | Sesiones confidenciales con asesores financieros y psicólogos, más contacto directo |

## Cómo funciona

```text
┌──────────────────────┐   POST /api/chat    ┌──────────────────────┐   HTTPS + API key  ┌──────────────────┐
│  Navegador           │ ──────────────────▶ │  Servidor Flask      │ ─────────────────▶ │  Google Gemini   │
│  index.html          │   solo el historial │  server.py           │                    │  2.5 Flash       │
│  main.js · styles.css│ ◀────────────────── │  + prompt de Nexo    │ ◀───────────────── │                  │
└──────────────────────┘     respuesta       └──────────────────────┘                    └──────────────────┘
```

El frontend nunca ve la API key: el servidor Flask actúa como intermediario, agrega las instrucciones de sistema de Nexo y reenvía la conversación a Gemini.

### Seguridad del servidor

- Solo se entregan los archivos del frontend; `.env`, `server.py` y el resto de la carpeta no son accesibles desde el navegador.
- Las instrucciones de Nexo viven en el servidor, así que nadie puede reemplazarlas para usar la API con otro fin.
- El historial del chat se valida (roles, cantidad y largo de los mensajes) antes de enviarlo.
- Límite de peticiones por IP y por minuto, configurable.
- La API key viaja en un header (no en la URL) y los errores internos no se muestran al usuario.

## Cómo ejecutarlo

**Requisitos:** Python 3.10 o superior y una API key gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/FeliRow196/mentefinanciera.git
cd mentefinanciera

# 1. Configura tu clave
cp .env.example .env          # en Windows: copy .env.example .env
# Abre .env y reemplaza el valor de GEMINI_API_KEY

# 2. Instala dependencias e inicia el servidor
pip install -r requirements.txt
python server.py
```

Luego abre <http://127.0.0.1:5000>. En Windows también puedes hacer doble clic en **`iniciar_servidor.bat`**, que instala las dependencias y levanta el servidor.

Para producción se puede usar Gunicorn:

```bash
gunicorn server:app
```

### Variables de entorno

| Variable | Obligatoria | Descripción |
|:---|:---:|:---|
| `GEMINI_API_KEY` | ✅ | Clave de Google AI Studio |
| `PORT` | | Puerto del servidor (por defecto `5000`) |
| `LIMITE_PETICIONES_POR_MINUTO` | | Mensajes al chat permitidos por IP cada minuto (por defecto `15`) |
| `NUM_PROXIES` | | Cantidad de proxies delante del servidor (Render, Railway, Nginx…) para identificar la IP real |
| `CORS_ORIGINS` | | Orígenes permitidos, separados por coma, si el frontend vive en otro dominio |

## Estructura del proyecto

```text
.
├── index.html              # Estructura de la app (vistas, barra de navegación, modales)
├── styles.css              # Estilos, diseño pensado para celular
├── main.js                 # Chat con Nexo, navegación, calculadora y lógica de la interfaz
├── server.py               # Servidor Flask: archivos estáticos y proxy seguro a Gemini
├── requirements.txt        # Dependencias de Python
├── iniciar_servidor.bat    # Arranque rápido en Windows
├── .env.example            # Plantilla de variables de entorno
├── Logo.jpeg
└── docs/capturas/          # Imágenes del README
```

## Alcance del prototipo

Este proyecto es un **prototipo funcional**. Algunas partes son simuladas para mostrar la experiencia completa:

- El **inicio de sesión** y los datos de la calculadora se guardan solo en el navegador (`localStorage`); no hay base de datos ni cuentas reales.
- El **pago** es una simulación: no se procesa ni se envía ningún dato de tarjeta.
- El **acceso premium** se activa en el propio navegador.

Para llevarlo a producción haría falta autenticación real, una base de datos y una pasarela de pago.

## Equipo

- **Felipe Rubilar Quiroz** · [@FeliRow196](https://github.com/FeliRow196)
- **Alonso Gallegos**

Ingeniería Civil en Informática e Innovación Tecnológica · Universidad del Desarrollo, Concepción.

---

<sub>⚠️ Nexo entrega orientación general y no reemplaza la asesoría de un profesional financiero o de salud mental.</sub>
