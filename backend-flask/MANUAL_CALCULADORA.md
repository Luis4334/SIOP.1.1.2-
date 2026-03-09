# Manual de Usuario y Técnico: Calculadora de Producción SIOP

## 1. Introducción
La **Calculadora de Producción** es una herramienta integrada en la plataforma SIOP diseñada para predecir el comportamiento de fases (agua, aceite, gas) y calcular gradientes y presiones de fondo en pozos petroleros.

Este manual describe el flujo de trabajo, los datos requeridos y las fórmulas matemáticas exactas que el sistema utiliza internamente.

---

## 2. Flujo de Trabajo

El proceso está dividido en 4 pestañas secuenciales:
1.  **Conversor API:** (Opcional) Convierte grados API a densidades.
2.  **Yacimiento:** Calcula las fracciones de agua ($f_w$) y aceite ($f_o$) teóricas basadas en parámetros del yacimiento.
3.  **Mezcla:** Define las propiedades finales de la mezcla y calcula el gradiente de presión.
4.  **Presiones:** Calcula la Presión de Fondo Fluyente ($P_{wf}$) o la Presión en Superficie/Revestidor ($P_{csg}$).

---

## 3. Detalle de Cálculos y Fórmulas

### Pestaña 1: Conversor API
Convierte la gravedad API del agua y del crudo a densidad en libras por pie cúbico ($lb/ft^3$).

**Fórmula Utilizada:**
$$ \rho = \frac{141.5}{API + 131.5} \times 62.4 $$

*Donde:*
*   $62.4$: Densidad del agua fresca en $lb/ft^3$.

> **Nota:** Para el gas, el sistema acepta la entrada directa de la densidad o gravedad específica (SG).

---

### Pestaña 2: Yacimiento (Predicción de Fases)
Este módulo estima la fracción de agua ($BSW$ o $f_w$) que producirá el pozo basándose en la movilidad de los fluidos y las presiones.

**Datos de Entrada:**
*   **Permeabilidades ($mD$):** $k_w$ (agua), $k_o$ (crudo).
*   **Viscosidades ($cP$):** $\mu_w$ (agua), $\mu_o$ (crudo).
*   **Presiones de Yacimiento ($psi$):** $P_{ew}$ (agua), $P_{eo}$ (crudo).
*   **Presiones en Cara de Arena ($psi$):** $P_{sw}$ (agua), $P_{so}$ (crudo).

**Algoritmo de Cálculo:**

1.  **Relación de Movilidad ($M$):**
    $$ M = \frac{k_w}{k_o} \times \frac{\mu_o}{\mu_w} $$

2.  **Relación de Presiones de Yacimiento ($R_p$):**
    $$ R_p = \frac{P_{ew}}{P_{eo}} $$

3.  **Factor de Reducción de Presión ($F$):**
    $$ F = \frac{1 - (P_{sw} / P_{ew})}{1 - (P_{so} / P_{eo})} $$

4.  **Relación Caudal Agua/Aceite ($q_w/q_o$):**
    $$ \frac{q_w}{q_o} = M \times R_p \times F $$

5.  **Cálculo de Fracciones ($f_w$ y $f_o$):**
    $$ f_w (BSW) = \frac{q_w/q_o}{1 + q_w/q_o} $$
    $$ f_o = 1 - f_w $$

---

### Pestaña 3: Propiedades de Mezcla
Calcula la densidad promedio de la mezcla de fluidos y su gradiente de presión hidrostática.

**Cálculo Auxiliar (Opcional):**
Si no tiene las fracciones ($f_w, f_o$), puede ingresarlas usando caudales ($q_o, q_w$):
*   $$ F_o = \frac{q_o}{q_o + q_w} $$
*   $$ F_w = \frac{q_w}{q_o + q_w} $$

**Cálculo del Gradiente:**
El sistema toma las fracciones ingresadas ($f_w, f_o$) y la fracción de gas ($f_g$) y realiza una **normalización** para asegurar que la suma sea exactamente 1.0.

1.  **Normalización:**
    $$ Suma = f_w + f_o + f_g $$
    $$ f_{w\_norm} = f_w / Suma $$
    $$ f_{o\_norm} = f_o / Suma $$
    $$ f_{g\_norm} = f_g / Suma $$

2.  **Densidad de Mezcla ($\rho_{mix}$):**
    $$ \rho_{mix} = (f_{w\_norm} \times \rho_w) + (f_{o\_norm} \times \rho_o) + (f_{g\_norm} \times \rho_g) $$

3.  **Gradiente de Presión ($G$):**
    $$ G \ (psi/ft) = \frac{\rho_{mix}}{144} $$

---

### Pestaña 4: Cálculo de Presiones
Determina la presión en un punto de interés (fondo o superficie) considerando la columna hidrostática y las pérdidas por fricción.

**Variables:**
*   $G$: Gradiente calculado en el paso anterior ($psi/ft$).
*   $H$: Altura de la columna de fluido o profundidad del pozo ($ft$).
*   $\Delta P_{friccion}$: Pérdidas de presión por rozamiento en la tubería ($psi$).

**Escenario A: Calcular $P_{wf}$ (Presión de Fondo Fluyente)**
Si se conoce la presión en superficie (Casing/Revestidor):
$$ P_{wf} = P_{csg} + (G \times H) - \Delta P_{friccion} $$

**Escenario B: Calcular $P_{csg}$ (Presión en Revestidor)**
Si se conoce la presión de fondo:
$$ P_{csg} = P_{wf} - (G \times H) + \Delta P_{friccion} $$

---

## Consideraciones Generales
*   **Sistema de Unidades:** El sistema opera en unidades de campo (psi, ft, lb/ft³, cP, mD).
*   **Validaciones:** El sistema impide divisiones por cero (ej. si la suma de fracciones es 0 o si viscosidades claves son 0).
*   **Persistencia:** Los cálculos realizados se mantienen en memoria mientras navega entre pestañas, pero se perderán si recarga el navegador, a menos que utilice el botón "Guardar en BD" (si está configurado).
