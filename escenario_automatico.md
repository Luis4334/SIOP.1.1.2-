# Escenario de prueba: Ciclo de Sierra en modo AUTOMÁTICO
# Objetivo: Ver PV oscilar entre P_ref ± Delta_P, con SP = P_ref + Delta_P, AO-01 curvo en Subida y meseta en AO_01_max en Bajada.

# 1) Parámetros recomendados (ajustables según tu simulador)
P_ref = 83.5          # Presión de referencia (bar)
Delta_P = 0.4         # Banda de histéresis (±0.4 bar)
AO_01_max = 90       # Meseta superior en bajada (%)
Kp = 2.0             # Proporcional
Ki = 0.1             # Integral
Kd = 0.05            # Derivativo
Ts = 1.0             # Tiempo de muestreo (s)

# 2) Comportamiento esperado
# - Subida (Periodo_Subida=1):
#   * SP = P_ref + Delta_P = 83.9
#   * AO-01 = salida del PID (curva ascendente)
#   * Cuando PV >= 83.9 → cambia a Bajada
# - Bajada (Periodo_Subida=0):
#   * AO-01 = AO_01_max = 90%
#   * Cuando PV <= P_ref - Delta_P (83.1) → cambia a Subida

# 3) Pasos para activar
# a) En la vista PID, introduce los valores anteriores.
# b) Marca "Inicializar en modo Automático".
# c) Haz clic en "Inicializar".
# d) Si LOCK_MANUAL=1, primero desbloquea: POST /api/mode {"mode":"AUTOMATIC","unlock":true}
# e) Abre "Tendencia: Ciclo de Sierra" y activa las casillas AO_01_PID y AO_01_usuario.

# 4) Qué observar en SierraTrend
# - PV (línea azul) oscilando entre 83.1 y 83.9
# - SP (línea naranja) fijo en 83.9
# - AO-01 (línea principal) curvo en Subida, plano en 90% en Bajada
# - AO_01_PID traza la curva PID; AO_01_usuario permanece plano (no escribe en AUTO)

# 5) Diagnóstico rápido (si no cicla)
# - Verifica que PV (Presion_Casing) varíe dentro del rango simulado.
# - Revisa LOCK_MANUAL: SELECT valor_actual FROM configuracion_actual WHERE tag_variable='LOCK_MANUAL';
# - Confirma modo: GET /api/mode
# - Auditoría: SELECT id, tag, percent, source, mode, created_at FROM ao_audit ORDER BY id DESC LIMIT 20;

# 6) Ajustes si el ciclo es muy rápido/lento
# - Más rápido: reduce Ki/Kd o aumenta Ts.
# - Más lento: aumenta Ki/Kd o reduce Ts.
# - Cambia amplitud: modifica Delta_P.
# - Cambia meseta: modifica AO_01_max.

# 7) Vuelta a MANUAL
# - Cambia a MANUAL con POST /api/mode {"mode":"MANUAL"}
# - Aplica un valor manual (ej. 50%).
# - AO-01 debe quedar plano en 50% sin picos.

# Nota: Si el simulador Modbus no está generando variación en Presion_Casing, el ciclo no avanzará.
#       Asegúrate de que comunicacion-modbus-fastrolando.py esté corriendo y escribiendo PV en BD.
