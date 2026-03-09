# SIOP 1.1 – Sistema de Monitoreo y Alarmas en Tiempo Real

Este proyecto es una solución integral para el monitoreo industrial en tiempo real. Combina un backend robusto en Flask, comunicación en tiempo real con Socket.IO, persistencia de datos en MySQL y una interfaz de usuario moderna y reactiva.

## 📋 Descripción General

SIOP 1.1 permite visualizar variables de proceso (como presión, temperatura, flujo) en tiempo real, gestionar alarmas configurables y controlar procesos mediante lazos PID. El sistema está diseñado para ser modular, separando la adquisición de datos (simulada o real), el almacenamiento, el procesamiento y la visualización.

### Componentes Principales

1.  **Simulador Modbus (`comunicacion-modbus-fastrolando.py`)**:
    *   Simula la lectura de sensores industriales (Modbus).
    *   Genera datos aleatorios dentro de rangos definidos.
    *   Calcula promedios por lote y los escribe en la base de datos MySQL.
    *   Actúa como la fuente de verdad de los datos del proceso.

2.  **Base de Datos (MySQL)**:
    *   Almacena la configuración actual de las variables (`configuracion_actual`).
    *   Guarda el histórico de valores agregados (`valores_agregados`).
    *   Gestiona la configuración y el registro de eventos de alarmas (`Tabla_Configuracion_Alarmas`, `Tabla_Registro_Alarmas`).

3.  **Backend (Flask + Socket.IO)**:
    *   Expone una API REST para la configuración y consulta de datos.
    *   Mantiene una conexión WebSocket (Socket.IO) con el frontend para enviar actualizaciones en tiempo real (push).
    *   Ejecuta tareas en segundo plano para monitorear alarmas y ejecutar la lógica de control PID.

4.  **Frontend (HTML/JS + Vue SPA)**:
    *   **Dashboard**: Vista principal con medidores (gauges) y gráficas de tendencia en tiempo real.
    *   **SPA (Single Page Application)**: Módulo embebido en Vue.js para la gestión avanzada (configuración de alarmas, logs, control PID).

---

## 🚀 Cómo Funciona el Proyecto

El flujo de datos es continuo y cíclico:

1.  **Generación de Datos**:
    *   El script `comunicacion-modbus-fastrolando.py` se ejecuta independientemente.
    *   Lee (simula) variables cada 0.5 segundos.
    *   Cada 5 muestras, calcula un promedio y lo inserta en la tabla `configuracion_actual` (valor instantáneo) y `valores_agregados` (histórico).

2.  **Detección y Procesamiento**:
    *   El backend (`app.py`) tiene un hilo en segundo plano (`background_data_fetch`) que consulta la base de datos cada segundo.
    *   Lee los nuevos valores de `configuracion_actual`.
    *   **Evalúa Alarmas**: Compara los valores con los límites configurados (HH, H, L, LL). Si se detecta una alarma, se registra en la base de datos y se notifica al cliente.
    *   **Control PID**: Si hay controladores activos, calcula la salida necesaria basada en el Setpoint y la Variable de Proceso (PV), y escribe la acción de control.

3.  **Visualización en Tiempo Real**:
    *   El backend emite eventos `update_data` a través de Socket.IO.
    *   El navegador recibe estos eventos y actualiza instantáneamente:
        *   La aguja de los medidores (Gauges).
        *   La gráfica de tendencias (ECharts/amCharts).
        *   Las tablas de alarmas y estado.

---

## 📂 Estructura del Proyecto

```
SIOP_1_1/
├── backend-flask/
│   ├── app.py                 # Servidor principal Flask y lógica de backend
│   ├── requirements.txt       # Dependencias de Python
│   ├── templates/
│   │   └── index.html         # Plantilla HTML principal
│   └── static/
│       ├── output.css         # Estilos compilados (Tailwind)
│       ├── scripts/           # Scripts del Dashboard (Socket.IO, Gráficas)
│       │   ├── socket.js
│       │   ├── dashboard_echarts.js
│       │   ├── gauge_temperatura.js
│       │   └── ...
│       └── js/                # Scripts de la SPA (Vue.js)
│           └── spa.js
├── comunicacion-modbus-fastrolando.py  # Simulador de adquisición de datos Modbus
├── vendor/                    # Archivos para instalación offline (wheels)
└── README.md                  # Documentación del proyecto
```

---

## 🛠️ Instalación y Configuración

### Requisitos Previos
*   **Python 3.10+**
*   **MySQL Server** (local o remoto)
*   **Navegador Web** moderno

### 1. Configuración de la Base de Datos
Asegúrate de tener una base de datos llamada `siop` en MySQL. El sistema espera las siguientes credenciales por defecto (ajustables en `app.py` y el script modbus):
*   **Host**: `localhost`
*   **User**: `root`
*   **Password**: `` (vacío) o tu contraseña
*   **Database**: `siop`

Las tablas necesarias (`configuracion_actual`, `valores_agregados`, `Tabla_Configuracion_Alarmas`, etc.) deben existir. Si no tienes el script SQL de creación, el sistema intentará operar con las tablas existentes.

### 2. Instalación del Backend
1.  Navega a la carpeta `backend-flask`:
    ```bash
    cd backend-flask
    ```
2.  Crea un entorno virtual (recomendado):
    ```bash
    python -m venv .venv
    .venv\Scripts\activate
    ```
3.  Instala las dependencias:
    ```bash
    pip install -r requirements.txt
    ```
    *(Para instalación offline, usa los wheels en la carpeta `vendor` si están disponibles)*.

### 3. Ejecución

Necesitarás dos terminales abiertas:

**Terminal 1: Backend**
```bash
cd backend-flask
.venv\Scripts\activate
python app.py
```
*El servidor iniciará en `http://127.0.0.1:5000`*

**Terminal 2: Simulador de Datos**
```bash
# Desde la raíz del proyecto
python comunicacion-modbus-fastrolando.py
```
*Verás logs indicando la captura y escritura de datos en la BD.*

---

## 🖥️ Uso de la Interfaz

Abre tu navegador en `http://127.0.0.1:5000`.

### Dashboard Principal
*   **Gráfica de Tendencias**: Muestra la evolución de las variables en tiempo real.
*   **Medidores (Gauges)**: Visualización analógica de variables críticas (ej. Temperatura).

### Menú SPA (Barra Lateral/Navegación)
*   **Home**: Vista general.
*   **Alarm Config**: Permite establecer los límites de alarma (Alto, Muy Alto, Bajo, Muy Bajo) para cada variable.
*   **Alarm Log**: Historial de todas las alarmas activadas y su estado.
*   **PID Control**: Interfaz para ajustar los parámetros del controlador PID (Kp, Ki, Kd, Setpoint) y ver la respuesta del sistema.

---

## 🎛️ Control PID en Modo AUTOMATIC (cómo funciona)

### Conceptos (PV / SP / AO)
*   **PV (Process Variable)**: Variable medida del proceso. En este proyecto típicamente es `Presion_Casing`.
*   **SP (Set Point)**: Valor objetivo de la PV.
*   **AO (Actuating Output / salida)**: Señal de control (0–100 %) que el sistema escribe para actuar sobre el proceso.

### Tags relevantes (tabla `configuracion_actual`)
*   **PV**: `Presion_Casing` (u otro `pv_tag` configurado).
*   **SP**: `SP`.
*   **Salida global/efectiva**: `AO-01`.
*   **Salida calculada por PID (AUTOMATIC)**: `AO_01_PID`.
*   **Salida manual (MANUAL)**: `AO_01_usuario`.
*   **Candado de manual**: `LOCK_MANUAL` (0/1).
*   **Ciclo de sierra**:
    *   `P_ref`
    *   `Delta_P`
    *   `AO-01_max`
    *   `Periodo_Subida` (1=subida, 0=bajada)

### Dónde corre el PID
La lógica principal del control corre en el hilo de backend `background_data_fetch` (en `backend-flask/app.py`).

En cada ciclo:
1.  **Lee PV** desde `configuracion_actual` (por ejemplo `Presion_Casing`).
2.  **Calcula el setpoint** del ciclo de sierra:
    *   `SP = P_ref + Delta_P`
    *   También persiste `SP` en la tabla.
3.  **Calcula la salida** con el PID:
    *   `u = pid(pv)`
4.  **Escribe la salida**:
    *   `AO_01_PID = u`
    *   `AO-01 = u` (salida efectiva)
5.  **Emite eventos al frontend** (Socket.IO) para que la UI actualice en tiempo real.

### Ciclo de Sierra (Periodo_Subida / Periodo_Bajada)
El sistema implementa un modo de control tipo “ciclo de sierra” para la presión:

*   **Subida (`Periodo_Subida=1`)**:
    *   Se usa el PID para controlar la salida.
    *   Si `PV >= (P_ref + Delta_P)`:
        *   Cambia a **bajada** (`Periodo_Subida=0`).
        *   La salida se fuerza a `AO-01_max`.
*   **Bajada (`Periodo_Subida=0`)**:
    *   La salida se mantiene fija en `AO-01_max`.
    *   Cuando `PV <= (P_ref - Delta_P)`:
        *   Cambia a **subida** (`Periodo_Subida=1`).
        *   Se vuelve a aplicar PID.

### LOCK_MANUAL y cambio de modo (por qué a veces pide unlock)
Cuando operas en **MANUAL**, el backend activa `LOCK_MANUAL=1` para evitar que el lazo automático sobrescriba la salida.

Para volver a AUTOMATIC:
*   Desde la UI (toggle de modo) el sistema envía `unlock=true` al endpoint `/api/mode`.
*   Si llamas a la API manualmente, debes enviar `unlock=true` al pedir `AUTOMATIC`.

---

## ✅ Escenarios de prueba recomendados (Presión Casing 80–180)

> Nota: En simulación puedes ajustar el rango en `comunicacion-modbus-fastrolando.py` (por ejemplo 80–130) para que sea más estable durante pruebas.

### Escenario 1: Validar dirección de control (solo proporcional)
Objetivo: verificar si la salida se mueve en la dirección esperada cuando PV está por debajo/encima del SP.

1.  Configura PID en `#/pid`:
    *   `Kp = 0.5` (ajustable)
    *   `Ki = 0`
    *   `Kd = 0`
    *   `Tiempo (s) = 1`
2.  Configura ciclo de sierra:
    *   `Delta_P = 0` (para que `SP = P_ref`)
    *   `P_ref = 120` (por ejemplo)
3.  Activa `AUTOMATIC`.
4.  Observa `AO_01_PID` mientras PV cambia:
    *   Si `PV < SP`, el controlador debe mover la salida en la dirección que reduzca el error.
    *   Si `PV > SP`, debe moverse en la dirección contraria.

### Escenario 2: Probar subida/bajada del ciclo de sierra
Objetivo: confirmar el cambio automático entre PID (subida) y `AO-01_max` (bajada).

1.  Elige valores:
    *   `P_ref = 120`
    *   `Delta_P = 10`  → umbral alto `130` y umbral bajo `110`
    *   `AO-01_max = 90`
2.  Activa `AUTOMATIC`.
3.  Interpreta el comportamiento:
    *   Cuando `PV` sube y cruza **130**, el sistema pasa a **bajada** y fija `AO-01` en `AO-01_max`.
    *   Cuando `PV` baja y cruza **110**, vuelve a **subida** y el PID retoma control.

### Escenario 3: Agregar integral para eliminar offset (con cuidado)
Objetivo: que el error tienda a cero de forma más estable.

1.  Parte del escenario proporcional.
2.  Ajusta:
    *   `Ki = 0.02` a `0.10` (pequeño)
    *   Mantén `Kd = 0`
3.  Si observas oscilaciones grandes o saturación (0% o 100%), reduce `Ki`.

---

## 📈 Vista: Sierra Trend (`#/sierra-trend`)

La vista **Sierra Trend** es una pantalla de diagnóstico para entender el ciclo de sierra y el control.

### Qué muestra
*   Gráfica (ECharts) de:
    *   `PV`
    *   `SP`
    *   `AO-01`
    *   `AO_01_PID` (opcional)
    *   `AO_01_usuario` (opcional)
*   Tabla con los registros más recientes (ordenados del más nuevo al más viejo).

### Cómo interpretar AO-01 vs AO_01_PID vs AO_01_usuario
*   **`AO-01`**: salida efectiva del sistema (lo que “manda” al proceso).
*   **`AO_01_PID`**: salida calculada por el PID (solo es relevante en AUTOMATIC).
*   **`AO_01_usuario`**: valor manual aplicado por el usuario (solo relevante en MANUAL).

### Interpretación rápida del ciclo
*   Si `Periodo_Subida` indica **Subida**:
    *   `AO_01_PID` debería estar activo (PID controlando).
*   Si indica **Bajada**:
    *   `AO-01` tiende a fijarse en `AO-01_max`.

---

## 🔌 API Reference

El backend expone varios endpoints útiles para integración:

*   `GET /api/mode`: Devuelve el modo actual `{ "mode": "MANUAL" | "AUTOMATIC" }`.
*   `POST /api/mode`: Cambia el modo de control.
    *   Body ejemplo: `{ "mode": "AUTOMATIC", "unlock": true }`
    *   Si existe `LOCK_MANUAL=1` y se solicita `AUTOMATIC` sin `unlock=true`, el backend puede rechazar el cambio.
*   `GET /api/latest`: Obtiene los últimos valores de todas las variables.
*   `GET /api/tags`: Lista todas las variables disponibles.
*   `GET /api/alarm_log`: Obtiene el historial de alarmas.
*   `POST /api/manual/output`: Fuerza un valor de salida manual (para control).
*   `POST /api/pid/init`: Inicializa/reinicia un lazo PID en memoria (Kp/Ki/Kd/SP) y parámetros del ciclo de sierra.
*   `POST /api/pid/update`: Actualiza los parámetros de un lazo PID.
*   `GET /api/pid/step`: Ejecuta un paso de diagnóstico del PID (lee PV y devuelve métricas PID).

---

## ⚠️ Solución de Problemas (Troubleshooting)

*   **No se ven datos en la gráfica**:
    *   Verifica que `comunicacion-modbus-fastrolando.py` esté corriendo y no muestre errores de conexión a la BD.
    *   Revisa la consola del navegador (F12) para errores de conexión con Socket.IO.

*   **Error de conexión a MySQL**:
    *   Verifica las credenciales en `app.py` (línea ~25) y en `comunicacion-modbus-fastrolando.py` (línea ~8).
    *   Asegúrate de que el servicio MySQL esté iniciado.

*   **La interfaz se ve desordenada**:
    *   Asegúrate de que los archivos estáticos (CSS/JS) se estén cargando correctamente. Si estás offline, verifica que no haya dependencias de CDNs externos bloqueadas.

---

## 📝 Notas de Desarrollo

*   **Modo Offline**: El proyecto está preparado para funcionar en entornos sin internet si se configuran correctamente las librerías en `vendor`.
*   **Personalización**: Puedes agregar nuevas variables modificando la lista `VARIABLES_LOTE` en el script de python y asegurándote de que existan en la base de datos.
