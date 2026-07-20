// /js/admin.js
import { db, ref, set, get, child } from './config.js';

// Elementos del DOM generales
const loginScreen = document.getElementById('loginScreen');
const mainContent = document.getElementById('mainContent');
const loginBtn = document.getElementById('loginBtn');
const adminPassword = document.getElementById('adminPassword');
const loginError = document.getElementById('loginError');

const formTitleInput = document.getElementById('formTitle');
const formDescInput = document.getElementById('formDesc');
const formDeadlineInput = document.getElementById('formDeadline');
const questionsList = document.getElementById('questionsList');
const addQuestionBtn = document.getElementById('addQuestionBtn');
const saveBtn = document.getElementById('saveBtn');
const statusDiv = document.getElementById('status');

// Elementos de Tabs y Resultados
const tabConfigBtn = document.getElementById('tabConfigBtn');
const tabResultsBtn = document.getElementById('tabResultsBtn');
const configSection = document.getElementById('configSection');
const resultsSection = document.getElementById('resultsSection');
const resultsTableHead = document.getElementById('resultsTableHead');
const resultsTableBody = document.getElementById('resultsTableBody');
const respuestasCount = document.getElementById('respuestasCount');

// CONTRASEÑA DE ACCESO
const SECRET_PASSWORD = "jni";

// Lógica de Login
loginBtn.addEventListener('click', () => {
    if (adminPassword.value === SECRET_PASSWORD) {
        loginScreen.style.display = 'none';
        mainContent.style.display = 'block';
        loadConfig(); // Cargar la configuración solo si la contraseña es correcta
    } else {
        loginError.style.display = 'block';
    }
});

// Estado local de las preguntas
let questions = [];

// Función para mostrar mensajes de estado
function showStatus(message, isError = false) {
    statusDiv.textContent = message;
    statusDiv.style.display = 'block';
    if (isError) {
        statusDiv.className = 'status-error';
    } else {
        statusDiv.className = 'status-success';
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}

// Cargar la configuración actual desde Firebase
async function loadConfig() {
    try {
        const dbRef = ref(db);
        const snapshot = await get(child(dbRef, 'form_config'));
        
        if (snapshot.exists()) {
            const data = snapshot.val();
            formTitleInput.value = data.title || '';
            formDescInput.value = data.description || '';
            formDeadlineInput.value = data.deadline || '';
            
            if (data.fields && Array.isArray(data.fields)) {
                questions = data.fields;
            } else {
                questions = [];
            }
            renderQuestions();
        } else {
            // Valores por defecto si no hay nada en la base de datos
            console.log("No data available, loading defaults.");
            addDefaultQuestions();
        }
    } catch (error) {
        console.error("Error cargando configuración:", error);
        showStatus("Error al conectar con Firebase. Revisa js/config.js", true);
    }
}

// Agregar preguntas de ejemplo si está vacío
function addDefaultQuestions() {
    questions = [
        { id: 'q_' + Date.now(), type: 'text', label: 'Nombres', required: true },
        { id: 'q_' + Date.now() + 1, type: 'text', label: 'Apellidos', required: true }
    ];
    renderQuestions();
}

// Renderizar las preguntas en el DOM
function renderQuestions() {
    questionsList.innerHTML = '';
    
    if (questions.length === 0) {
        questionsList.innerHTML = '<p style="color: #5f6368; font-style: italic;">No hay preguntas. Añade una nueva.</p>';
        return;
    }

    questions.forEach((q, index) => {
        const qDiv = document.createElement('div');
        qDiv.className = 'question-item';
        
        // Header de la pregunta
        const header = document.createElement('div');
        header.className = 'question-header';
        header.innerHTML = `<strong>Pregunta ${index + 1}</strong> 
                            <button class="btn btn-danger" onclick="removeQuestion(${index})">Eliminar</button>`;
        
        // Campos básicos
        const labelInput = document.createElement('input');
        labelInput.type = 'text';
        labelInput.value = q.label;
        labelInput.placeholder = 'Título de la pregunta';
        labelInput.style.marginTop = '8px';
        labelInput.style.fontWeight = 'bold';
        labelInput.oninput = (e) => { questions[index].label = e.target.value; };

        // Select de tipo
        const typeSelect = document.createElement('select');
        typeSelect.style.marginTop = '8px';
        typeSelect.innerHTML = `
            <option value="text" ${q.type === 'text' ? 'selected' : ''}>Texto Corto</option>
            <option value="date" ${q.type === 'date' ? 'selected' : ''}>Fecha</option>
            <option value="radio" ${q.type === 'radio' ? 'selected' : ''}>Opciones (Radio)</option>
        `;
        typeSelect.onchange = (e) => {
            questions[index].type = e.target.value;
            if (e.target.value === 'radio' && !questions[index].options) {
                questions[index].options = ['Opción 1'];
            }
            renderQuestions(); // Re-render to show/hide options
        };

        // Checkbox de requerido
        const requiredLabel = document.createElement('label');
        requiredLabel.style.display = 'inline-flex';
        requiredLabel.style.alignItems = 'center';
        requiredLabel.style.marginTop = '8px';
        requiredLabel.style.fontWeight = 'normal';
        requiredLabel.innerHTML = `
            <input type="checkbox" style="width: auto; margin-right: 8px;" ${q.required ? 'checked' : ''}> 
            Obligatorio
        `;
        requiredLabel.querySelector('input').onchange = (e) => {
            questions[index].required = e.target.checked;
        };

        qDiv.appendChild(header);
        qDiv.appendChild(labelInput);
        qDiv.appendChild(typeSelect);
        
        // Si es de tipo radio, mostrar editor de opciones
        if (q.type === 'radio') {
            const optionsContainer = document.createElement('div');
            optionsContainer.className = 'options-container';
            optionsContainer.innerHTML = '<strong>Opciones:</strong>';
            
            (q.options || []).forEach((opt, optIndex) => {
                const optRow = document.createElement('div');
                optRow.className = 'option-row';
                
                const optInput = document.createElement('input');
                optInput.type = 'text';
                optInput.value = opt;
                optInput.oninput = (e) => { questions[index].options[optIndex] = e.target.value; };
                
                const delOptBtn = document.createElement('button');
                delOptBtn.className = 'btn btn-secondary';
                delOptBtn.textContent = 'X';
                delOptBtn.onclick = () => {
                    questions[index].options.splice(optIndex, 1);
                    renderQuestions();
                };
                
                optRow.appendChild(optInput);
                optRow.appendChild(delOptBtn);
                optionsContainer.appendChild(optRow);
            });
            
            const addOptBtn = document.createElement('button');
            addOptBtn.className = 'btn btn-secondary';
            addOptBtn.style.marginTop = '8px';
            addOptBtn.textContent = '+ Añadir Opción';
            addOptBtn.onclick = () => {
                if(!questions[index].options) questions[index].options = [];
                questions[index].options.push('Nueva Opción');
                renderQuestions();
            };
            optionsContainer.appendChild(addOptBtn);
            
            qDiv.appendChild(optionsContainer);
        }

        qDiv.appendChild(requiredLabel);
        questionsList.appendChild(qDiv);
    });
}

// Hacer globales las funciones necesarias en onClick
window.removeQuestion = function(index) {
    if(confirm('¿Seguro que deseas eliminar esta pregunta?')) {
        questions.splice(index, 1);
        renderQuestions();
    }
}

// Agregar nueva pregunta
addQuestionBtn.addEventListener('click', () => {
    questions.push({
        id: 'q_' + Date.now(),
        type: 'text',
        label: 'Nueva Pregunta',
        required: false
    });
    renderQuestions();
});

// Guardar en Firebase
saveBtn.addEventListener('click', async () => {
    // Validar
    if (!formTitleInput.value.trim()) {
        showStatus('El título es obligatorio', true);
        return;
    }

    const configData = {
        title: formTitleInput.value,
        description: formDescInput.value,
        deadline: formDeadlineInput.value,
        fields: questions,
        lastUpdated: new Date().toISOString()
    };

    saveBtn.disabled = true;
    saveBtn.textContent = 'Guardando...';

    try {
        await set(ref(db, 'form_config'), configData);
        showStatus('¡Configuración guardada exitosamente!');
    } catch (error) {
        console.error("Error saving:", error);
        showStatus('Error al guardar. Revisa la consola y las reglas de Firebase.', true);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Guardar Configuración en Firebase';
    }
});

// Lógica de Pestañas (Tabs)
tabConfigBtn.addEventListener('click', () => {
    configSection.style.display = 'block';
    resultsSection.style.display = 'none';
    tabConfigBtn.className = 'btn btn-primary';
    tabResultsBtn.className = 'btn btn-secondary';
});

tabResultsBtn.addEventListener('click', () => {
    configSection.style.display = 'none';
    resultsSection.style.display = 'block';
    tabConfigBtn.className = 'btn btn-secondary';
    tabResultsBtn.className = 'btn btn-primary';
    loadResults(); // Refrescar al hacer clic
});

// Cargar Resultados desde Firebase
async function loadResults() {
    try {
        const snapshot = await get(child(ref(db), 'submissions'));
        if (snapshot.exists()) {
            const data = snapshot.val();
            // Convertir objeto de Firebase a Array
            const entries = Object.values(data);
            
            // Actualizar contador en la pestaña
            respuestasCount.textContent = entries.length;
            
            // Encontrar todas las columnas (preguntas) de todas las respuestas
            const allKeys = new Set();
            entries.forEach(entry => {
                Object.keys(entry).forEach(k => {
                    if (k !== 'timestamp') allKeys.add(k);
                });
            });
            const columns = Array.from(allKeys);
            
            // Dibujar Cabeceras de la Tabla
            let headHtml = '<th>Fecha/Hora</th>';
            columns.forEach(col => {
                headHtml += `<th>${col}</th>`;
            });
            resultsTableHead.innerHTML = headHtml;
            
            // Dibujar Filas de la Tabla
            let bodyHtml = '';
            // Ordenar de más reciente a más antiguo
            entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).forEach(entry => {
                const dateStr = new Date(entry.timestamp).toLocaleString();
                bodyHtml += `<tr><td>${dateStr}</td>`;
                columns.forEach(col => {
                    bodyHtml += `<td>${entry[col] || '-'}</td>`;
                });
                bodyHtml += '</tr>';
            });
            resultsTableBody.innerHTML = bodyHtml;
        } else {
            respuestasCount.textContent = '0';
            resultsTableHead.innerHTML = '<th>Aún no hay respuestas</th>';
            resultsTableBody.innerHTML = '';
        }
    } catch (error) {
        console.error("Error al cargar resultados:", error);
        resultsTableHead.innerHTML = '<th>Error al cargar las respuestas. Revisa las reglas de Firebase.</th>';
    }
}

// Iniciar (ahora se llama después de iniciar sesión con éxito)
// loadConfig();
