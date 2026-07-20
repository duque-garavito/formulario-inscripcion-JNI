// /js/app.js
import { db, ref, get, child, push } from './config.js';

// Elementos
const appContainer = document.getElementById('appContainer');
const loading = document.getElementById('loading');

// Estado
let formConfig = null;

async function init() {
    try {
        const snapshot = await get(child(ref(db), 'form_config'));
        if (snapshot.exists()) {
            formConfig = snapshot.val();
            document.title = formConfig.title || 'Formulario';
            checkDeadlineAndRender();
        } else {
            showError("Este formulario aún no ha sido configurado por el administrador.");
        }
    } catch (error) {
        console.error(error);
        showError("Error al conectar con la base de datos de Firebase.");
    }
}

function checkDeadlineAndRender() {
    if (formConfig.deadline) {
        const now = new Date();
        const deadlineDate = new Date(formConfig.deadline);
        if (now > deadlineDate) {
            renderClosed();
            return;
        }
    }
    renderForm();
}

function renderClosed() {
    loading.style.display = 'none';
    appContainer.innerHTML = `
        <div class="card card-header">
            <h1>${formConfig.title || 'Formulario'}</h1>
            <p style="color: #d93025; font-weight: bold; font-size: 16px;">
                Ya no se aceptan más respuestas en este formulario porque ha pasado la fecha límite.
            </p>
        </div>
    `;
}

function renderForm() {
    loading.style.display = 'none';
    
    // Convertir saltos de línea en <br>
    const descriptionHtml = (formConfig.description || '').replace(/\n/g, '<br>');

    // Cabecera del formulario
    /*let html = `
        <form id="dynamicForm">
            <div class="card card-header active-card">
                <h1>${formConfig.title || 'Formulario'}</h1>
                <p>${descriptionHtml}</p>
                <div class="footer-text">
                    Este formulario recoge automáticamente los correos de todos los encuestados. <a href="#" style="color: #4285f4; text-decoration: none;">Cambiar configuración</a>
                </div>
            </div>
    `;*/

    // Campos (Preguntas)
    if (formConfig.fields && Array.isArray(formConfig.fields)) {
        formConfig.fields.forEach((field) => {
            const reqStar = field.required ? '<span class="required">*</span>' : '';
            const isRequired = field.required ? 'required' : '';
            
            html += `
            <div class="card">
                <div class="field-title">${field.label} ${reqStar}</div>
            `;

            if (field.type === 'text') {
                html += `<input type="text" name="${field.id}" placeholder="Tu respuesta" ${isRequired}>`;
            } else if (field.type === 'date') {
                html += `<input type="date" name="${field.id}" ${isRequired} style="color: #70757a;">`;
            } else if (field.type === 'radio') {
                html += `<div class="radio-group">`;
                (field.options || []).forEach(opt => {
                    // Prevenir HTML inyección básica en options
                    const safeOpt = opt.replace(/"/g, '&quot;');
                    html += `
                    <label>
                        <input type="radio" name="${field.id}" value="${safeOpt}" ${isRequired}>
                        ${safeOpt}
                    </label>`;
                });
                html += `</div>`;
            }

            html += `</div>`; // Cierra la tarjeta
        });
    }

    // Botón de Enviar
    html += `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <button type="submit" class="submit-btn" id="submitBtn">Enviar</button>
            </div>
        </form>
    `;

    appContainer.innerHTML = html;

    // Agregar estilos visuales de foco
    document.querySelectorAll('.card input').forEach(input => {
        input.addEventListener('focus', function() {
            document.querySelectorAll('.card').forEach(card => card.classList.remove('active-card'));
            this.closest('.card').classList.add('active-card');
        });
    });

    // Manejar el envío
    document.getElementById('dynamicForm').addEventListener('submit', handleSubmit);
}

async function handleSubmit(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';

    const formData = new FormData(e.target);
    const data = {};
    
    // Extraer solo los campos que existen en la config
    if (formConfig.fields) {
        formConfig.fields.forEach(field => {
            data[field.label] = formData.get(field.id) || ''; 
            // Guardamos con la etiqueta de la pregunta para que sea más fácil de leer en Firebase
        });
    }
    
    data.timestamp = new Date().toISOString();

    try {
        // Guardar en la colección "submissions"
        await push(ref(db, 'submissions'), data);
        renderSuccess();
    } catch (error) {
        console.error("Error al enviar:", error);
        alert('Hubo un error al enviar tu respuesta. Revisa tu conexión y las reglas de Firebase.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Enviar';
    }
}

function renderSuccess() {
    appContainer.innerHTML = `
        <div class="card card-header">
            <h1>${formConfig.title || 'Formulario'}</h1>
            <p>Se ha registrado tu respuesta correctamente.</p>
            <p style="margin-top: 24px;"><a href="/" style="color: #4285f4; text-decoration: none; font-weight: 500;">Enviar otra respuesta</a></p>
        </div>
    `;
}

function showError(msg) {
    loading.style.display = 'none';
    appContainer.innerHTML = `
        <div class="card card-header" style="border-top-color: #ea4335;">
            <h1>Ups, algo salió mal</h1>
            <p>${msg}</p>
        </div>
    `;
}

// Iniciar la aplicación
init();
