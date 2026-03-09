# Manual – Control PID en Modo Automático (Ciclo de Sierra) y Vista Sierra Trend (SIOP 1.1)

Este documento describe **cómo funciona el control PID** del sistema SIOP 1.1 en **modo AUTOMATIC**, cómo opera el **ciclo de sierra** (subida/bajada) para la presión `Presion_Casing`, y cómo interpretar la vista **Sierra Trend**.

---

## 1) Conceptos básicos

### 1.1 PV / SP / AO

- **PV (Process Variable / Variable de Proceso):** el valor **medido** del proceso.
  - En este sistema normalmente es **`Presion_Casing`**.
- **SP (Set Point):** valor objetivo que se desea alcanzar con la PV.
  - En el ciclo de sierra, el SP es **dinámico** y alterna entre 2 valores.
- **AO (Actuator Output / salida al actuador):** señal (0–100 %) que se escribe para actuar sobre el proceso.
  - En este sistema la salida efectiva es **`AO-01`**.

### 1.2 Acción del lazo: Reverse Acting

En este proyecto se modela el caso típico:

- **Abrir la válvula (AO ↑)** hace que la **presión baje (PV ↓)**.

Eso significa que el lazo es **REVERSE ACTING**.

En el backend esto se implementa invirtiendo internamente el signo de `Kp/Ki/Kd` (pero en UI y DB se manejan como valores positivos para el usuario).

---

## 2) Tags (tabla `configuracion_actual`) usados por el control

Los valores importantes se guardan (y se leen) como tags en `configuracion_actual`:

### 2.1 Variables de proceso y setpoints

- **PV:** `Presion_Casing`
- **SP dinámico:** `SP`

### 2.2 Salidas (válvula)

- **Salida efectiva (lo que “se aplica”):** `AO-01`
- **Salida calculada por PID (AUTOMATIC):** `AO_01_PID`
- **Salida manual (MANUAL):** `AO_01_usuario`

### 2.3 Ciclo de sierra

- `P_ref` (presión de referencia)
- `Delta_P` (amplitud alrededor de `P_ref`)
- `AO-01_max` (apertura máxima utilizada en bajada)
- `Periodo_Subida` (1=subida, 0=bajada)

### 2.4 Seguridad / bloqueo

- `LOCK_MANUAL` (0/1): candado que impide que el modo automático sobrescriba la salida cuando estás en MANUAL.

### 2.5 Estabilización (opcional)

Para evitar conmutaciones rápidas si PV tiene ruido (o si se está depurando con PV artificial):

- `Saw_FilterAlpha` (0.0–1.0): filtro EWMA para PV usada en comparaciones.
- `Saw_MinPhase` (segundos): tiempo mínimo que dura una fase antes de permitir cambiar.
- `Saw_Timeout` (segundos): si PV no cruza umbrales, fuerza un cambio de fase pasado este tiempo (útil en depuración con PV estática).

---

## 3) Dónde corre el control

El control corre en el backend Flask (`backend-flask/app.py`) dentro del hilo:

- `background_data_fetch()`

En cada iteración (mientras `CONTROL_MODE == 'AUTOMATIC'`), el backend:

1. Lee la PV (`Presion_Casing`) desde `configuracion_actual`.
2. Lee parámetros del ciclo: `P_ref`, `Delta_P`, `AO-01_max`, `Periodo_Subida`.
3. Calcula el SP dinámico (alto/bajo) según la fase.
4. Calcula `AO_01_PID` con el PID.
5. Decide la salida efectiva `AO-01` según la fase (PID o máximo).
6. Escribe los tags (AO, SP, Periodo, etc.) en BD.
7. Emite eventos por Socket.IO y/o actualiza `GET /api/latest`.

---

## 4) Lógica del ciclo de sierra (modo AUTOMATIC)

La lógica implementada sigue esta idea:

### 4.1 Setpoints del ciclo

Con `P_ref` y `Delta_P`:

- **SP alto (subida):** `SP_high = P_ref + Delta_P`
- **SP bajo (bajada):** `SP_low  = P_ref - Delta_P`

Por eso, cuando ves que `SP` “salta” (por ejemplo a 66), es porque estás en la fase opuesta.

Ejemplo:

- `P_ref = 70`, `Delta_P = 4`
- `SP_high = 74`
- `SP_low = 66`

### 4.2 Fase SUBIDA (Periodo_Subida = 1)

Objetivo: llevar la presión hacia el setpoint alto.

- El backend fija: `SP = SP_high`.
- Calcula PID: `AO_01_PID = PID(PV)` (con límites 0–100).
- Aplica: `AO-01 = AO_01_PID`.

**Transición a BAJADA:**

- Si `P_casing >= P_ref + Delta_P` (umbral alto), entonces:
  - `Periodo_Subida = 0`
  - `AO-01 = AO-01_max`

### 4.3 Fase BAJADA (Periodo_Subida = 0)

Objetivo: bajar presión rápidamente abriendo a máximo.

- El backend fija: `SP = SP_low`.
- Aplica: `AO-01 = AO-01_max`.

**Transición a SUBIDA:**

- Si `P_casing <= P_ref - Delta_P` (umbral bajo), entonces:
  - `Periodo_Subida = 1`
  - `AO-01 = AO_01_PID` (vuelve el control al PID)

---

## 5) Por qué a veces AO salta a 0

El PID tiene límites de salida:

- `output_limits = (0, 100)`

Si el PID calcula una salida negativa o menor a 0 (por error/acción reversa), se **clampa** a 0.

Eso significa “válvula totalmente cerrada” (saturación en el límite inferior), no necesariamente un bug.

Recomendaciones para evitar saturación frecuente:

- Reducir `Ki` si es alto (integral puede empujar a extremos).
- No usar `Delta_P` extremadamente pequeño (ej. 0.1), porque vuelve el sistema muy sensible.
- Si en el proceso real nunca quieres cerrar por debajo de un mínimo, usa límites como `(5, 100)`.

---

## 6) API del PID y modo

### 6.1 Inicialización

- `POST /api/pid/init`

Inicializa/reinicia un PID en memoria. Requiere:

- `pv_tag` (por defecto `Presion_Casing`)
- `kp`, `ki`, `kd`
- `sample_time` (debe ser > 0)
- `set_point` (solo es relevante fuera del ciclo; en ciclo se sobrescribe con `SP` dinámico)
- `delta_p`, `p_ref`, `ao01_max` (para ciclo de sierra)

### 6.2 Actualización

- `POST /api/pid/update`

Actualiza tunings y parámetros en caliente.

### 6.3 Diagnóstico

- `GET /api/pid/step?id=default`

Ejecuta un paso diagnóstico y retorna métricas (P/I/D/error/output).

### 6.4 Cambio de modo

- `POST /api/mode` con body `{ "mode": "AUTOMATIC", "unlock": true }`

`unlock` es importante si `LOCK_MANUAL=1`.

---

## 7) Vista Sierra Trend (`#/sierra-trend`)

La vista **Sierra Trend** es una pantalla de diagnóstico que hace polling a:

- `GET /api/latest`

y grafica en el tiempo:

- **PV:** `Presion_Casing`
- **SP:** `SP`
- **AO aplicado:** `AO-01`
- **AO del PID:** `AO_01_PID` (opcional)
- **AO manual:** `AO_01_usuario` (opcional)

También muestra una tabla con los últimos registros y:

- `P_ref`, `Delta_P`, `AO-01_max`
- `Periodo_Subida` (Subida/Bajada)

### Interpretación rápida

- Si `Periodo_Subida = Subida`:
  - Deberías ver `SP = P_ref + Delta_P`.
  - `AO-01` debería tender a seguir `AO_01_PID`.

- Si `Periodo_Subida = Bajada`:
  - Deberías ver `SP = P_ref - Delta_P`.
  - `AO-01` debería tender a clavarse en `AO-01_max`.

---

## 8) Simulación de PV acoplada a AO (para pruebas)

Para poder probar el PID y el ciclo de sierra sin PLC/Modbus real, el proyecto incluye un simulador en:

- `comunicacion-modbus-fastrolando.py`

En modo simulación acoplada:

- El script **lee** `AO-01` desde `configuracion_actual`.
- Calcula una PV simulada `Presion_Casing` con un modelo de primer orden (respuesta inversa).
- Escribe `Presion_Casing` a la BD como cualquier otra variable.

### Parámetros principales

- `PV_SIM_ENABLED`: activa/desactiva la simulación acoplada.
- `PV_SIM_BASE`: presión base.
- `PV_SIM_GAIN`: cuánto baja la presión si AO sube.
- `PV_SIM_TAU_S`: “lentitud” del proceso.
- `PV_SIM_NOISE_STD`: ruido de sensor.

Modelo:

- `pv_eq = PV_SIM_BASE - PV_SIM_GAIN * (AO/100)`
- `PV = PV + (dt/tau) * (pv_eq - PV) + ruido`

---

## 9) Procedimiento de operación recomendado (AUTOMATIC)

1. Levanta MySQL.
2. Ejecuta backend: `backend-flask/app.py`.
3. Ejecuta simulador: `comunicacion-modbus-fastrolando.py`.
4. En UI (vista PID):
   - Define `P_ref`, `Delta_P`, `AO-01_max`.
   - Define `Kp/Ki/Kd` y `Tiempo(s)`.
   - Marca “Inicializar en modo Automático”.
   - Presiona **Inicializar**.
   - Presiona **Activar modo automático**.
5. Abre `#/sierra-trend` y verifica:
   - SP alterna `P_ref±Delta_P`.
   - `Periodo_Subida` cambia cuando PV cruza umbrales.
   - `AO-01` sigue PID en subida y se fija en max en bajada.

---

## 10) Ajustes típicos (tuning rápido)

- Empieza con `Kd = 0`.
- Usa `Kp` moderado (ej. 0.5–1.0).
- Usa `Ki` pequeño (ej. 0.02–0.1).
- Evita `Delta_P` demasiado pequeño.

Si `AO` se pega seguido en 0 o 100:

- Baja `Ki`.
- Baja `Kp`.
- Aumenta `Delta_P`.

---
