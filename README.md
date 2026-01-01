![Preview del Proyecto](./public/screenshot.png)

# ⚡ Power Analyzer Pro

Un analizador de potencia eléctrica de precisión desarrollado con **Next.js 15**, **Chart.js** y **Tailwind CSS**. Esta herramienta permite simular sistemas monofásicos y trifásicos, visualizar ondas en tiempo real y calcular la corrección del factor de potencia para optimizar el consumo industrial.

## 🚀 Características Principales

- **Osciloscopio Digital:** Visualización de ondas senoidales de voltaje y corriente con desfase dinámico.
- **Triángulo de Potencias Interactivo:** Gráfico en tiempo real de $P$ (Activa), $Q$ (Reactiva) y $S$ (Aparente).
- **Alerta de Multa Industrial:** Notificación visual crítica cuando el Factor de Potencia (FP) es inferior a **0.85**.
- **Calculadora de Compensación:** Generación automática del valor de capacitancia en microfaradios ($\mu F$) para llevar el FP a la unidad.
- **Análisis Fasorial:** Representación de vectores de fase para sistemas de 1 y 3 fases.

---

## 📈 Guía de Referencia Técnica

| Parámetro                 | Unidad | Descripción                                                                              |
| :------------------------ | :----- | :--------------------------------------------------------------------------------------- |
| **Factor de Potencia**    | adim.  | Relación entre potencia activa y aparente ($\cos \phi$). Objetivo ideal: > 0.85.         |
| **Potencia Activa (P)**   | W      | La energía real que se transforma en trabajo (calor, movimiento).                        |
| **Potencia Reactiva (Q)** | VAR    | Energía que no realiza trabajo útil pero es necesaria para crear campos magnéticos.      |
| **Capacitancia (µF)**     | µF     | Capacidad necesaria para contrarrestar el efecto inductivo de motores y transformadores. |

---

## ❓ Preguntas Frecuentes (FAQ) sobre el Factor de Potencia

### 1. ¿Por qué se cobra una multa por bajo Factor de Potencia?

Las empresas eléctricas penalizan un FP bajo (usualmente $< 0.85$ o $0.90$ según la región) porque las cargas inductivas exigen una corriente mayor para realizar el mismo trabajo útil. Esto satura las líneas de transmisión y transformadores de la red pública innecesariamente.

### 2. ¿Cómo soluciona este software el problema?

La herramienta calcula la **Potencia Reactiva ($Q$)** excedente y utiliza la fórmula:
$$C = \frac{Q}{2\pi \cdot f \cdot V_{rms}^2} \cdot 10^6$$
Esto indica el tamaño del banco de capacitores que debe instalarse para neutralizar la reactiva y eliminar la multa.

---

## 🛠️ Stack Tecnológico

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Lenguaje:** [TypeScript](https://www.typescriptlang.org/) (Tipado estricto para modelos físicos)
- **Gráficos:** [Chart.js](https://www.chartjs.org/) con `react-chartjs-2`
- **Estilos:** [Tailwind CSS](https://tailwindcss.com/) (Dark Mode & UI Industrial)
- **Despliegue:** [Vercel](https://vercel.com/)

---

## ⚙️ Instalación y Uso Local

1.  **Clonar el repositorio:**
    ```bash
    git clone [https://github.com/tu-usuario/power-analyzer-pro.git](https://github.com/jhonatan-majin/analizador-de-potencia.git)
    ```
2.  **Instalar dependencias:**
    ```bash
    npm install
    ```
3.  **Ejecutar entorno de desarrollo:**
    ```bash
    npm run dev
    ```
4.  **Construir para producción:**
    ```bash
    npm run build
    ```

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Consulta el archivo `LICENSE` para más detalles.

---

© 2026 - Ingeniería y Desarrollo de Software
