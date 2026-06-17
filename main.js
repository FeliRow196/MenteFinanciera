document.addEventListener('DOMContentLoaded', () => {




    // --- Interacción Chat Nexo ---
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const btnSend = document.getElementById('btn-send');
    const statusIndicator = document.querySelector('.status-indicator');

    // Botones de acción rápida
    const btnHablaNexo = document.getElementById('btn-habla-nexo');
    const btnAnonimo = document.getElementById('btn-anonimo');
    const btnLogin = document.getElementById('btn-login');

    // Action buttons
    btnHablaNexo.addEventListener('click', () => {
        chatInput.value = "Quiero hablar contigo sobre mis finanzas.";
        btnSend.click();
    });

    btnAnonimo.addEventListener('click', () => {
        chatInput.value = "Prefiero mantener mi sesión anónima.";
        btnSend.click();
    });

    btnLogin.addEventListener('click', () => {
        alert("Funcionalidad de Inicio de Sesión: Aquí se abriría un modal para registrarse o iniciar sesión, permitiendo guardar el historial y hacer seguimiento a las metas financieras.");
    });


    // --- Formulario de Contacto ---
    const contactForm = document.getElementById('contact-form');
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        alert(`¡Gracias por tu mensaje, ${name}! Un experto de MenteFinanciera se pondrá en contacto contigo a la brevedad.`);
        contactForm.reset();
    });

    // --- Smooth Scrolling for Navbar Links ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return; // Ignorar el link con "#" puro
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

});

document.addEventListener('DOMContentLoaded', () => {
    // 1. Identificamos los elementos de la página
    const chatInput = document.getElementById('chat-input');
    const btnSend = document.getElementById('btn-send');
    const chatMessages = document.getElementById('chat-messages');

    // --- CONEXIÓN AL BACKEND LOCAL ---
    // La clave secreta ahora vive segura en el archivo .env del servidor Python
    const API_URL = `/api/chat`;
    // --- EL CEREBRO DE NEXO (Instrucciones de Sistema) ---
    const promptSistema = `Eres Nexo, una Inteligencia Artificial especializada en educación financiera y primeros auxilios psicológicos frente al estrés económico. Perteneces a la plataforma 'MenteFinanciera'.
    Tu misión es escuchar empáticamente a los usuarios que enfrentan crisis financieras (deudas, falta de ahorro, ansiedad por el dinero) y guiarlos con calma.
    Tus reglas de oro son:
    1. Mantén siempre un tono profesional, compasivo, seguro y sin juzgar las malas decisiones financieras del pasado.
    2. Entrega consejos prácticos, realistas y estructurados (paso a paso).
    3. Si el usuario describe una situación extrema (bancarrota, embargos o depresión severa), recomiéndale con mucho tacto y amabilidad que escale su caso de forma anónima con un experto humano a través de nuestro 'Servicio Premium'.
    4. Tus respuestas deben ser breves, directas y fáciles de leer en una pantalla de chat. Usa viñetas cuando sea útil.
    5. REGLA ESTRICTA: NO saludes ni te presentes diciendo "Hola, soy Nexo" en tus respuestas. Asume que ya estás en medio de una conversación fluida y ve directamente al consejo o contención.`;
    // Lista para mantener el contexto (memoria simple)
    let historialChat = [];

    // Función auxiliar para dibujar los mensajes en la pantalla
    function agregarMensajeEnPantalla(texto, remitente) {
        const div = document.createElement('div');
        div.classList.add('message');

        // Si el remitente es el usuario, usamos una clase distinta para diferenciar visualmente
        if (remitente === 'usuario') {
            div.classList.add('user-message');
        } else {
            div.classList.add('nexo-message');
        }

        div.innerHTML = `<p>${texto}</p>`;
        chatMessages.appendChild(div);

        // Hacer auto-scroll hacia abajo para ver el mensaje nuevo
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Función principal (El Mesero)
    async function enviarMensaje() {
        const textoUsuario = chatInput.value.trim(); // Atrapamos el texto
        if (textoUsuario === "") return; // Si está vacío, no hacemos nada

        // 2. Dibujamos el mensaje del usuario inmediatamente y limpiamos la caja
        agregarMensajeEnPantalla(textoUsuario, 'usuario');
        chatInput.value = '';
        // Añadir el mensaje del usuario al historial
        historialChat.push({ role: "user", parts: [{ text: textoUsuario }] });

        try {
            // 3. Enviamos el paquete a la API de Gemini
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    "system_instruction": {
                        "parts": [{ "text": promptSistema }]
                    },
                    "contents": historialChat
                })
            });

            if (!respuesta.ok) {
                const errorData = await respuesta.json();
                console.error(`Error de API (Status ${respuesta.status}):`, errorData);
                agregarMensajeEnPantalla("Disculpa, hubo un problema técnico. Revisa la consola para más detalles.", 'nexo');
                return;
            }

            const datos = await respuesta.json();
            console.log("Respuesta de Google:", datos);

            // 4. Extraemos la respuesta de la IA y la dibujamos en pantalla
            // 4. Extraemos la respuesta de la IA y la dibujamos en pantalla
            if (datos.candidates && datos.candidates.length > 0) {
                let textoIA = datos.candidates[0].content.parts[0].text;

                // Añadir respuesta de la IA al historial
                historialChat.push({ role: "model", parts: [{ text: textoIA }] });

                // 1. Convertimos los asteriscos de Markdown a etiquetas <strong>
                textoIA = textoIA.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

                // 2. NUEVO: Convertimos los saltos de línea (\n) a etiquetas HTML <br>
                textoIA = textoIA.replace(/\n/g, '<br>');

                agregarMensajeEnPantalla(textoIA, 'nexo');
            }
            else {
                agregarMensajeEnPantalla("Disculpa, hubo un pequeño error al procesar tu solicitud.", 'nexo');
            }

        } catch (error) {
            console.error("Error en la conexión:", error);
            agregarMensajeEnPantalla("Lo siento, estoy teniendo problemas de conexión en este momento.", 'nexo');
        }
    }

    // Asignamos el "guardia" al botón de enviar
    btnSend.addEventListener('click', enviarMensaje);

    // Pequeño truco de UX: También enviar cuando se presiona la tecla Enter
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            enviarMensaje();
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    // --- Estado Global ---
    let usuarioPremium = false;

    function actualizarBotonPremium() {
        const btnOpenPayment = document.getElementById('btn-open-payment');
        const btnCancelPremium = document.getElementById('btn-cancel-premium');
        
        if (usuarioPremium) {
            if (btnOpenPayment) {
                btnOpenPayment.innerHTML = '<i class="fas fa-check-circle" style="margin-right: 8px;"></i> Premium Activo';
                btnOpenPayment.classList.remove('btn-green');
                btnOpenPayment.classList.add('btn-navy');
                btnOpenPayment.disabled = true;
                btnOpenPayment.style.opacity = '0.7';
                btnOpenPayment.style.pointerEvents = 'none';
            }
            if (btnCancelPremium) {
                btnCancelPremium.style.display = 'block';
            }
        } else {
            if (btnOpenPayment) {
                btnOpenPayment.innerHTML = '<i class="fas fa-credit-card" style="margin-right: 8px;"></i> Pagar la App';
                btnOpenPayment.classList.remove('btn-navy');
                btnOpenPayment.classList.add('btn-green');
                btnOpenPayment.disabled = false;
                btnOpenPayment.style.opacity = '1';
                btnOpenPayment.style.pointerEvents = 'auto';
            }
            if (btnCancelPremium) {
                btnCancelPremium.style.display = 'none';
            }
        }
    }

    const viewLogin = document.getElementById('view-login');
    const viewInicio = document.getElementById('view-inicio');
    const tabs = document.querySelectorAll('.tab-item');
    const views = document.querySelectorAll('.view-section');
    const btnLogout = document.getElementById('btn-logout');
    const userGreeting = document.getElementById('user-greeting');
    const bottomBar = document.querySelector('.app-bottom-bar');

    // Función para activar la UI de sesión iniciada
    function activateAppUI(nombre) {
        // Ocultar login completamente
        if (viewLogin) viewLogin.classList.add('hidden');
        
        // Mostrar nombre de usuario en la cabecera
        if (userGreeting) {
            userGreeting.textContent = `Hola, ${nombre}`;
            userGreeting.style.display = 'inline-block';
        }
        
        // Mostrar botón logout y barra inferior
        if (btnLogout) btnLogout.style.display = 'block';
        if (bottomBar) bottomBar.style.display = 'flex';
        
        // Mostrar vista de inicio
        views.forEach(v => v.classList.remove('active-view'));
        if (viewInicio) viewInicio.classList.add('active-view');
        
        // Activar tab de inicio
        tabs.forEach(t => t.classList.remove('active'));
        const tabInicio = document.querySelector('.tab-item[data-target="view-inicio"]');
        if (tabInicio) tabInicio.classList.add('active');
    }

    // Función para mostrar el login
    function showLoginUI() {
        if (viewLogin) viewLogin.classList.remove('hidden');
        if (userGreeting) userGreeting.style.display = 'none';
        if (btnLogout) btnLogout.style.display = 'none';
        if (bottomBar) bottomBar.style.display = 'none';
    }

    // --- Control de Ciclo de Vida (Login / Auth) ---
    const usuarioActivo = localStorage.getItem('usuario_activo');
    
    if (usuarioActivo) {
        activateAppUI(usuarioActivo);
        // Cargar estado premium de esta cuenta
        if (localStorage.getItem('premium_' + usuarioActivo) === 'true') {
            usuarioPremium = true;
            actualizarBotonPremium();
        }
        setTimeout(() => {
            if (window.loadCalculatorData) window.loadCalculatorData();
        }, 100);
    } else {
        showLoginUI();
    }

    // Acción de Iniciar Sesión
    const btnLoginSubmit = document.getElementById('btn-login-submit');
    const loginName = document.getElementById('login-name');
    const loginPass = document.getElementById('login-pass');
    
    if (btnLoginSubmit) {
        btnLoginSubmit.addEventListener('click', () => {
            const name = loginName.value.trim();
            const pass = loginPass.value.trim();
            if (name && pass) {
                localStorage.setItem('usuario_activo', name);
                activateAppUI(name);
                // Cargar estado premium de esta cuenta
                if (localStorage.getItem('premium_' + name) === 'true') {
                    usuarioPremium = true;
                    actualizarBotonPremium();
                }
                if (window.loadCalculatorData) window.loadCalculatorData();
            } else {
                alert('Por favor completa tu Nombre y Contraseña.');
            }
        });
    }

    // Acción de Cerrar Sesión
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('usuario_activo');
            location.reload();
        });
    }

    // --- Lógica de Navegación por Pestañas (App-like) ---

    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            let targetViewId = tab.getAttribute('data-target');
            
            if (!targetViewId) return;

            // Validación de Paywall para la Calculadora
            if (targetViewId === 'view-calculadora' && !usuarioPremium) {
                alert('🔒 Debes adquirir el acceso o ingresar tu código de invitación para usar la Calculadora Inteligente');
                targetViewId = 'view-expertos'; // Redirigir a Expertos
                
                // Actualizar la pestaña activa visualmente a Expertos
                const tabExpertos = document.querySelector('.tab-item[data-target="view-expertos"]');
                tabs.forEach(t => t.classList.remove('active'));
                if (tabExpertos) tabExpertos.classList.add('active');
            } else {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
            }

            views.forEach(view => {
                if (view.id === targetViewId) {
                    view.classList.add('active-view');
                } else {
                    view.classList.remove('active-view');
                }
            });
        });
    });

    // --- Lógica del Modal de Pago ---
    const btnOpenPayment = document.getElementById('btn-open-payment');
    const paymentModal = document.getElementById('payment-modal');
    const btnClosePayment = document.getElementById('btn-close-payment');
    const promoCodeInput = document.getElementById('promo-code-input');
    const btnApplyCode = document.getElementById('btn-apply-code');
    const btnPayCard = document.getElementById('btn-pay-card');
    const paymentFormContainer = document.getElementById('payment-form-container');
    const paymentSuccessMsg = document.getElementById('payment-success-msg');

    if (btnOpenPayment) {
        btnOpenPayment.addEventListener('click', () => {
            paymentModal.classList.add('active');
            paymentFormContainer.style.display = 'block';
            paymentSuccessMsg.style.display = 'none';
            promoCodeInput.value = '';
        });
    }

    if (btnClosePayment) {
        btnClosePayment.addEventListener('click', () => {
            paymentModal.classList.remove('active');
        });
    }

    if (paymentModal) {
        paymentModal.addEventListener('click', (e) => {
            if (e.target === paymentModal) {
                paymentModal.classList.remove('active');
            }
        });
    }

    if (btnApplyCode) {
        btnApplyCode.addEventListener('click', () => {
            const code = promoCodeInput.value.trim().toLowerCase();
            if (code === 'yo') {
                usuarioPremium = true;
                actualizarBotonPremium();
                const activeUser = localStorage.getItem('usuario_activo');
                if (activeUser) localStorage.setItem('premium_' + activeUser, 'true');
                paymentFormContainer.style.display = 'none';
                paymentSuccessMsg.style.display = 'block';
                setTimeout(() => {
                    paymentModal.classList.remove('active');
                }, 2000);
            } else {
                alert('Código inválido. Por favor intenta de nuevo.');
            }
        });
    }

    const btnCancelPremium = document.getElementById('btn-cancel-premium');
    if (btnCancelPremium) {
        btnCancelPremium.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que deseas cancelar tu suscripción Premium? Perderás acceso a la Calculadora Inteligente.')) {
                usuarioPremium = false;
                const activeUser = localStorage.getItem('usuario_activo');
                if (activeUser) {
                    localStorage.removeItem('premium_' + activeUser);
                }
                actualizarBotonPremium();
                alert('Tu suscripción ha sido cancelada exitosamente.');
            }
        });
    }

    if (btnPayCard) {
        btnPayCard.addEventListener('click', () => {
            const cardNumber = document.getElementById('card-number').value.trim();
            const cardDate = document.getElementById('card-date').value.trim();
            const cardCvv = document.getElementById('card-cvv').value.trim();
            const cardName = document.getElementById('card-name').value.trim();

            if (!cardNumber || !cardDate || !cardCvv || !cardName) {
                alert('Por favor, completa todos los campos de la tarjeta para procesar el pago.');
                return;
            }

            alert('Procesando pago...');
            usuarioPremium = true;
            actualizarBotonPremium();
            const activeUser = localStorage.getItem('usuario_activo');
            if (activeUser) localStorage.setItem('premium_' + activeUser, 'true');
            paymentFormContainer.style.display = 'none';
            paymentSuccessMsg.style.display = 'block';
            setTimeout(() => {
                paymentModal.classList.remove('active');
            }, 2000);
        });
    }

    // --- Lógica de la Calculadora ---
    let calcItems = [];
    let totalPercentUsed = 0;

    const totalMoneyInput = document.getElementById('calc-total-money');
    const btnAddItem = document.getElementById('btn-add-item');
    const calcItemCount = document.getElementById('calc-item-count');
    const calcAddForm = document.getElementById('calc-add-form');
    const calcItemName = document.getElementById('calc-item-name');
    const calcItemPercent = document.getElementById('calc-item-percent');
    const btnSaveItem = document.getElementById('btn-save-item');
    const btnCancelItem = document.getElementById('btn-cancel-item');
    const calcItemsList = document.getElementById('calc-items-list');
    const btnCalculate = document.getElementById('btn-calculate');
    const calcResults = document.getElementById('calc-results');
    const calcResultsList = document.getElementById('calc-results-list');

    if (totalMoneyInput) {
        function updatePercentageSelect() {
            calcItemPercent.innerHTML = '';
            const available = 100 - totalPercentUsed;
            for (let i = 1; i <= available; i++) {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = `${i}%`;
                calcItemPercent.appendChild(option);
            }
            
            if (available === 0) {
                btnAddItem.disabled = true;
                btnAddItem.style.opacity = '0.5';
            } else {
                btnAddItem.disabled = false;
                btnAddItem.style.opacity = '1';
            }
        }

        function renderCalcItems() {
            calcItemsList.innerHTML = '';
            calcItemCount.textContent = `${calcItems.length} elemento${calcItems.length === 1 ? '' : 's'}`;
            
            calcItems.forEach((item, index) => {
                const div = document.createElement('div');
                div.style.display = 'flex';
                div.style.justifyContent = 'space-between';
                div.style.alignItems = 'center';
                div.style.padding = '12px 15px';
                div.style.background = 'white';
                div.style.borderRadius = '20px';
                div.style.border = '2px solid var(--navy-blue)';
                div.style.marginBottom = '10px';
                
                div.innerHTML = `
                    <div style="font-weight: 600; color: var(--navy-blue);">${item.name} <span style="background: var(--light-bg); padding: 4px 10px; border-radius: 12px; margin-left: 10px; font-size: 0.9rem;">${item.percent}%</span></div>
                    <button onclick="window.removeCalcItem(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1.1rem;"><i class="fas fa-trash"></i></button>
                `;
                calcItemsList.appendChild(div);
            });
        }

        window.removeCalcItem = function(index) {
            totalPercentUsed -= calcItems[index].percent;
            calcItems.splice(index, 1);
            updatePercentageSelect();
            renderCalcItems();
            calcResults.style.display = 'none';
            saveCalculatorData();
        };

        btnAddItem.addEventListener('click', () => {
            if (totalPercentUsed < 100) {
                calcAddForm.style.display = 'block';
                updatePercentageSelect();
            }
        });

        btnCancelItem.addEventListener('click', () => {
            calcAddForm.style.display = 'none';
            calcItemName.value = '';
        });

        btnSaveItem.addEventListener('click', () => {
            const name = calcItemName.value.trim();
            const percent = parseInt(calcItemPercent.value);
            
            if (!name) {
                alert("Ingresa un nombre para el apartado");
                return;
            }
            
            if (percent > 0 && percent <= (100 - totalPercentUsed)) {
                calcItems.push({ name, percent });
                totalPercentUsed += percent;
                
                calcItemName.value = '';
                calcAddForm.style.display = 'none';
                
                updatePercentageSelect();
                renderCalcItems();
                calcResults.style.display = 'none';
                saveCalculatorData();
            } else {
                alert("Porcentaje inválido o excede el límite del 100%.");
            }
        });

        // Guardar dinero total al cambiar
        totalMoneyInput.addEventListener('input', () => {
            saveCalculatorData();
        });

        // Funciones de Persistencia (LocalStorage) — por usuario
        function getCalcKey() {
            const user = localStorage.getItem('usuario_activo');
            return user ? 'calc_data_' + user : 'calc_data';
        }

        function saveCalculatorData() {
            const data = {
                totalMoney: totalMoneyInput.value,
                items: calcItems
            };
            localStorage.setItem(getCalcKey(), JSON.stringify(data));
        }

        window.loadCalculatorData = function() {
            // Resetear estado antes de cargar
            calcItems = [];
            totalPercentUsed = 0;
            totalMoneyInput.value = '';
            renderCalcItems();
            calcResults.style.display = 'none';

            const savedData = localStorage.getItem(getCalcKey());
            if (savedData) {
                try {
                    const data = JSON.parse(savedData);
                    if (data.totalMoney) {
                        totalMoneyInput.value = data.totalMoney;
                    }
                    if (data.items && Array.isArray(data.items)) {
                        calcItems = data.items;
                        totalPercentUsed = calcItems.reduce((sum, item) => sum + item.percent, 0);
                        renderCalcItems();
                        updatePercentageSelect();
                    }
                } catch(e) {
                    console.error('Error cargando los datos de la calculadora:', e);
                }
            }
            updatePercentageSelect();
        };

        btnCalculate.addEventListener('click', () => {
            const totalMoney = parseFloat(totalMoneyInput.value);
            
            if (isNaN(totalMoney) || totalMoney <= 0) {
                alert("Ingresa una cantidad de dinero total válida.");
                return;
            }
            
            if (calcItems.length === 0) {
                alert("Agrega al menos un apartado para calcular.");
                return;
            }
            
            calcResultsList.innerHTML = '';
            calcItems.forEach(item => {
                const amount = (totalMoney * (item.percent / 100)).toFixed(0);
                const formattedAmount = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);
                
                const div = document.createElement('div');
                div.style.display = 'flex';
                div.style.justifyContent = 'space-between';
                div.style.padding = '12px 0';
                div.style.borderBottom = '1px solid var(--border-color)';
                
                div.innerHTML = `
                    <span style="font-weight: 600; color: var(--navy-blue); font-size: 1.1rem;">${item.name}</span>
                    <span style="font-weight: bold; color: var(--emerald-green); font-size: 1.1rem;">${formattedAmount}</span>
                `;
                calcResultsList.appendChild(div);
            });
            
            calcResults.style.display = 'block';
        });
    }
});