// =======================
// Variables globales
// =======================
let simulationData = [];   // Almacena los datos de la simulación (posición, velocidad, etc.)
let isRunning = false;     // Indica si la simulación está en curso
let animationId;           // ID de la animación para poder detenerla
let currentTime = 0;       // Tiempo actual de la simulación
let positionChart, velocityChart; // Referencias a las gráficas

// =======================
// Inicialización al cargar la página
// =======================
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners(); // Configura los eventos de los botones e inputs
    setupCharts();              // Inicializa las gráficas
    updateParameters();         // Actualiza la vista previa y parámetros
    clearCanvas();              // Limpia el canvas de animación
});

// =======================
// Configuración de eventos
// =======================
function initializeEventListeners() {
    document.getElementById('startSim').addEventListener('click', toggleSimulation); // Iniciar/pausar
    document.getElementById('resetSim').addEventListener('click', resetSimulation);  // Resetear
    document.getElementById('scenario').addEventListener('change', updateScenario);  // Cambiar escenario
    
    // Actualizar parámetros al cambiar los inputs
    ['x0', 'v0', 'a', 'time'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateParameters);
    });
}

// =======================
// Funciones de cálculo cinemático
// =======================
// Calcula la posición en el tiempo t
function calculatePosition(x0, v0, a, t) {
    return x0 + v0 * t + 0.5 * a * t * t;
}

// Calcula la velocidad en el tiempo t
function calculateVelocity(v0, a, t) {
    return v0 + a * t;
}

// =======================
// Generar datos de simulación para graficar y animar
// =======================
function generateSimulationData() {
    const x0 = parseFloat(document.getElementById('x0').value) || 0;
    const v0 = parseFloat(document.getElementById('v0').value) || 0;
    const a = parseFloat(document.getElementById('a').value) || 0;
    const totalTime = parseFloat(document.getElementById('time').value) || 1;
    
    simulationData = [];
    const timeStep = 0.1; // Paso de tiempo para la simulación
    
    for (let t = 0; t <= totalTime; t += timeStep) {
        const position = calculatePosition(x0, v0, a, t);
        const velocity = calculateVelocity(v0, a, t);
        const kineticEnergy = 0.5 * Math.pow(velocity, 2); // Energía cinética (sin masa)
        
        simulationData.push({
            time: parseFloat(t.toFixed(1)),
            position: parseFloat(position.toFixed(2)),
            velocity: parseFloat(velocity.toFixed(2)),
            acceleration: parseFloat(a.toFixed(2)),
            kineticEnergy: parseFloat(kineticEnergy.toFixed(2))
        });
    }
}

// =======================
// Control de simulación (iniciar, pausar, resetear)
// =======================
// Alterna entre iniciar y pausar la simulación
function toggleSimulation() {
    const button = document.getElementById('startSim');
    
    if (isRunning) {
        stopSimulation();
        button.textContent = 'Iniciar';
    } else {
        startSimulation();
        button.textContent = 'Pausar';
    }
}

// Inicia la simulación
function startSimulation() {
    generateSimulationData();
    currentTime = 0;
    isRunning = true;
    updateCharts();
    animate();
}

// Detiene la simulación
function stopSimulation() {
    isRunning = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
}

// Resetea la simulación y la interfaz
function resetSimulation() {
    stopSimulation();
    currentTime = 0;
    document.getElementById('startSim').textContent = 'Iniciar';
    updateDisplay();
    clearCanvas();
    updateAnalysis();
    
    // Limpiar gráficas
    if (positionChart && velocityChart) {
        positionChart.data.labels = [];
        positionChart.data.datasets[0].data = [];
        positionChart.update();
        
        velocityChart.data.labels = [];
        velocityChart.data.datasets[0].data = [];
        velocityChart.update();
    }
}

// =======================
// Animación de la simulación
// =======================
function animate() {
    if (!isRunning) return;
    
    const totalTime = parseFloat(document.getElementById('time').value);
    
    if (currentTime <= totalTime) {
        updateDisplay();    // Actualiza los datos mostrados
        drawAnimation();    // Dibuja el objeto en el canvas
        currentTime += 0.1; // Avanza el tiempo
        
        setTimeout(() => {
            animationId = requestAnimationFrame(animate);
        }, 100); // Controla la velocidad de la animación
    } else {
        stopSimulation();
        document.getElementById('startSim').textContent = 'Iniciar';
        updateAnalysis();
    }
}

// =======================
// Actualizar información mostrada en la interfaz
// =======================
function updateDisplay() {
    if (simulationData.length === 0) return;
    
    // Busca el dato más cercano al tiempo actual
    const currentData = simulationData.find(d => Math.abs(d.time - currentTime) < 0.05) || simulationData[0];
    
    if (currentData) {
        document.getElementById('currentTime').textContent = `Tiempo: ${currentTime.toFixed(1)}s`;
        document.getElementById('currentPos').textContent = `Posición: ${currentData.position}m`;
        document.getElementById('currentVel').textContent = `Velocidad: ${currentData.velocity}m/s`;
    }
}

// =======================
// Dibuja la animación en el canvas
// =======================
function drawAnimation() {
    const canvas = document.getElementById('animationCanvas');
    const ctx = canvas.getContext('2d');
    
    if (simulationData.length === 0) return;
    
    const currentData = simulationData.find(d => Math.abs(d.time - currentTime) < 0.05) || simulationData[0];
    
    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Línea de referencia (suelo)
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, canvas.height/2);
    ctx.lineTo(canvas.width - 50, canvas.height/2);
    ctx.stroke();
    
    // Escalado y posición del objeto
    const maxRange = Math.max(100, Math.abs(Math.max(...simulationData.map(d => d.position))) * 1.2);
    const scale = (canvas.width - 100) / (2 * maxRange);
    const centerX = canvas.width / 2;
    const objectX = centerX + currentData.position * scale;
    
    // Dibuja el objeto (círculo)
    ctx.fillStyle = isRunning ? '#e74c3c' : '#95a5a6';
    ctx.beginPath();
    ctx.arc(objectX, canvas.height/2, 12, 0, 2 * Math.PI);
    ctx.fill();
    
    // Dibuja el vector velocidad (flecha)
    if (Math.abs(currentData.velocity) > 0.1) {
        const arrowLength = Math.min(50, Math.abs(currentData.velocity) * 3);
        const arrowDirection = currentData.velocity > 0 ? 1 : -1;
        
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(objectX, canvas.height/2 - 25);
        ctx.lineTo(objectX + arrowLength * arrowDirection, canvas.height/2 - 25);
        
        // Punta de flecha
        ctx.lineTo(objectX + (arrowLength - 8) * arrowDirection, canvas.height/2 - 30);
        ctx.moveTo(objectX + arrowLength * arrowDirection, canvas.height/2 - 25);
        ctx.lineTo(objectX + (arrowLength - 8) * arrowDirection, canvas.height/2 - 20);
        ctx.stroke();
        
        // Etiqueta de velocidad
        ctx.fillStyle = '#3498db';
        ctx.font = '12px Arial';
        ctx.fillText(`v = ${currentData.velocity} m/s`, objectX - 25, canvas.height/2 + 35);
    }
    
    // Muestra la posición
    ctx.fillStyle = '#2c3e50';
    ctx.font = '12px Arial';
    ctx.fillText(`x = ${currentData.position} m`, objectX - 25, canvas.height/2 - 35);
}

// =======================
// Limpia el canvas y dibuja el estado inicial
// =======================
function clearCanvas() {
    const canvas = document.getElementById('animationCanvas');
    const ctx = canvas.getContext('2d');
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Línea base
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, canvas.height/2);
    ctx.lineTo(canvas.width - 50, canvas.height/2);
    ctx.stroke();
    
    // Dibuja el objeto en la posición inicial
    const x0 = parseFloat(document.getElementById('x0').value) || 0;
    const centerX = canvas.width / 2;
    const scale = (canvas.width - 100) / 200;
    const objectX = centerX + x0 * scale;
    
    ctx.fillStyle = '#95a5a6';
    ctx.beginPath();
    ctx.arc(objectX, canvas.height/2, 12, 0, 2 * Math.PI);
    ctx.fill();
}

// =======================
// Configuración de las gráficas (Chart.js)
// =======================
function setupCharts() {
    const posCtx = document.getElementById('positionChart').getContext('2d');
    const velCtx = document.getElementById('velocityChart').getContext('2d');
    
    positionChart = new Chart(posCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Posición (m)', data: [], borderColor: '#e74c3c', backgroundColor: 'rgba(231, 76, 60, 0.1)', borderWidth: 2, tension: 0.1, fill: true }] },
        options: { responsive: true, maintainAspectRatio: false }
    });
    
    velocityChart = new Chart(velCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Velocidad (m/s)', data: [], borderColor: '#3498db', backgroundColor: 'rgba(52, 152, 219, 0.1)', borderWidth: 2, tension: 0.1, fill: true }] },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// =======================
// Actualiza los datos de las gráficas
// =======================
function updateCharts() {
    if (simulationData.length === 0) return;
    
    const times = simulationData.map(d => d.time);
    const positions = simulationData.map(d => d.position);
    const velocities = simulationData.map(d => d.velocity);
    
    positionChart.data.labels = times;
    positionChart.data.datasets[0].data = positions;
    positionChart.update();
    
    velocityChart.data.labels = times;
    velocityChart.data.datasets[0].data = velocities;
    velocityChart.update();
}

// =======================
// Cambia los parámetros según el escenario seleccionado
// =======================
function updateScenario() {
    const scenario = document.getElementById('scenario').value;
    
    switch(scenario) {
        case 'MRU':
            document.getElementById('a').value = 0;
            break;
        case 'FRENADO':
            document.getElementById('v0').value = 20;
            document.getElementById('a').value = -3;
            break;
        default:
            break;
    }
    
    updateParameters();
}

// =======================
// Actualiza parámetros y vista previa al cambiar inputs
// =======================
function updateParameters() {
    clearCanvas();
    if (isRunning) {
        generateSimulationData();
        updateCharts();
    }
}

// =======================
// Análisis automático de la simulación (resultados clave)
// =======================
function updateAnalysis() {
    const analysisDiv = document.getElementById('analysis');
    const contentDiv = document.getElementById('analysisContent');
    
    if (simulationData.length === 0) {
        analysisDiv.style.display = 'none';
        return;
    }
    
    const finalData = simulationData[simulationData.length - 1];
    const maxPosition = Math.max(...simulationData.map(d => d.position));
    const minPosition = Math.min(...simulationData.map(d => d.position));
    const stopTime = simulationData.find(d => Math.abs(d.velocity) < 0.1)?.time;
    const directionChangeTime = simulationData.find(d => d.velocity < 0 && simulationData[0].velocity > 0)?.time;
    
    let analysisHTML = `
        <p><strong>Posición final:</strong> ${finalData.position} m</p>
        <p><strong>Velocidad final:</strong> ${finalData.velocity} m/s</p>
        <p><strong>Distancia recorrida:</strong> ${Math.abs(maxPosition - minPosition).toFixed(2)} m</p>
    `;
    
    if (stopTime) {
        analysisHTML += `<p><strong>Se detiene en:</strong> ${stopTime} s</p>`;
    }
    
    if (directionChangeTime) {
        analysisHTML += `<p><strong>Cambia de dirección en:</strong> ${directionChangeTime} s</p>`;
    }
    
    contentDiv.innerHTML = analysisHTML;
    analysisDiv.style.display = 'block';
}