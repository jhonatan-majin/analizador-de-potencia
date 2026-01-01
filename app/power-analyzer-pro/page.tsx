"use client";
import React, { useState, useEffect, useRef } from "react";
import { Line, Scatter } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AnalizadorFinal = () => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [offset, setOffset] = useState(0);
  const requestRef = useRef<number>(null);

  // Estado inicial
  const [signals, setSignals] = useState({
    v1: { name: "Voltaje", amp: 120, freq: 60, phase: 0, color: "#10b981" }, // Emerald-500
    i1: { name: "Corriente", amp: 15, freq: 60, phase: -45, color: "#3b82f6" }, // Blue-500
  });

  // Loop de animación
  const animate = () => {
    if (isPlaying) {
      setOffset((prev) => prev + 0.0005 * speed);
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [isPlaying, speed]);

  // --- CÁLCULOS DE INGENIERÍA ---

  // 1. RMS
  const vRms = signals.v1.amp / Math.sqrt(2);
  const iRms = signals.i1.amp / Math.sqrt(2);

  // 2. Ángulo y Potencia
  // Diferencia de fase: Voltaje - Corriente
  let phaseDiff = signals.v1.phase - signals.i1.phase;
  // Normalizar ángulo entre -180 y 180
  while (phaseDiff > 180) phaseDiff -= 360;
  while (phaseDiff < -180) phaseDiff += 360;

  const phiRad = (phaseDiff * Math.PI) / 180;
  const factorPotencia = Math.abs(Math.cos(phiRad));

  const pActiva = vRms * iRms * factorPotencia; // W (Real)
  const pAparente = vRms * iRms; // VA (Total)
  const pReactiva = vRms * iRms * Math.sin(phiRad); // VAR (Imaginaria)

  // 3. Determinar Estado (Lead/Lag)
  const getStatus = () => {
    if (Math.abs(phaseDiff) < 1)
      return { label: "RESISTIVO PURO", color: "text-white" };
    if (phaseDiff > 0)
      return { label: "INDUCTIVO (ATRASO)", color: "text-amber-400" };
    return { label: "CAPACITIVO (ADELANTO)", color: "text-cyan-400" };
  };
  const status = getStatus();

  // 4. Factor de Escala Automático para visualización
  // Esto hace que la corriente se vea grande en el gráfico aunque su valor sea pequeño comparado al voltaje
  const currentScaleFactor = signals.v1.amp / (signals.i1.amp || 1);

  // --- GENERADORES DE GRÁFICOS ---

  const generateWaveform = (
    amp: number,
    freq: number,
    phase: number,
    scale = 1
  ) => {
    const points = [];
    const phaseRad = (phase * Math.PI) / 180;
    for (let t = 0; t <= 0.05; t += 0.0005) {
      points.push({
        x: t,
        y: amp * scale * Math.sin(2 * Math.PI * freq * (t + offset) + phaseRad),
      });
    }
    return points;
  };

  const lineData = {
    datasets: [
      {
        label: `Voltaje (${signals.v1.amp}Vp)`,
        data: generateWaveform(
          signals.v1.amp,
          signals.v1.freq,
          signals.v1.phase
        ),
        borderColor: signals.v1.color,
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 0,
      },
      {
        label: `Corriente (${
          signals.i1.amp
        }Ap) [Escalada x${currentScaleFactor.toFixed(1)}]`,
        data: generateWaveform(
          signals.i1.amp,
          signals.i1.freq,
          signals.i1.phase,
          currentScaleFactor * 0.8
        ), // 0.8 para que sea un poco menor al voltaje visualmente
        borderColor: signals.i1.color,
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 0,
        borderDash: [5, 5], // Línea punteada para diferenciar
      },
    ],
  };

  const polarData = {
    datasets: [
      {
        label: "Fasor V",
        data: [
          { x: 0, y: 0 },
          {
            x: signals.v1.amp * Math.cos((signals.v1.phase * Math.PI) / 180),
            y: signals.v1.amp * Math.sin((signals.v1.phase * Math.PI) / 180),
          },
        ],
        borderColor: signals.v1.color,
        backgroundColor: signals.v1.color,
        showLine: true,
        pointRadius: [0, 4],
      },
      {
        label: "Fasor I (Escalado)",
        data: [
          { x: 0, y: 0 },
          {
            x:
              signals.i1.amp *
              currentScaleFactor *
              0.8 *
              Math.cos((signals.i1.phase * Math.PI) / 180),
            y:
              signals.i1.amp *
              currentScaleFactor *
              0.8 *
              Math.sin((signals.i1.phase * Math.PI) / 180),
          },
        ],
        borderColor: signals.i1.color,
        backgroundColor: signals.i1.color,
        showLine: true,
        pointRadius: [0, 4],
      },
    ],
  };

  // --- FUNCIONES DE UTILIDAD ---

  const handleExport = () => {
    const report = {
      timestamp: new Date().toISOString(),
      system_metrics: {
        potencia_activa_W: pActiva.toFixed(2),
        potencia_reactiva_VAR: pReactiva.toFixed(2),
        potencia_aparente_VA: pAparente.toFixed(2),
        factor_potencia: factorPotencia.toFixed(3),
        estado: status.label,
      },
      input_signals: signals,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analisis_potencia_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="p-6 bg-slate-950 text-slate-100 min-h-screen font-sans selection:bg-blue-500 selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER & TOOLBAR */}
        <header className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-xl">
          <div>
            <h1 className="text-2xl font-black bg-gradient-to-r from-emerald-400 to-blue-500 bg-clip-text text-transparent">
              POWER ANALYZER PRO
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              SIMULADOR EN TIEMPO REAL v2.0
            </p>
          </div>

          <div className="flex gap-3 mt-4 md:mt-0">
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-2"
            >
              <span>📥</span> EXPORTAR DATOS
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`px-6 py-2 rounded-lg text-xs font-bold transition-all shadow-lg ${
                isPlaying
                  ? "bg-rose-500 hover:bg-rose-600 shadow-rose-500/20"
                  : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"
              }`}
            >
              {isPlaying ? "PAUSAR" : "REANUDAR"}
            </button>
          </div>
        </header>

        {/* METRICS DASHBOARD */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Potencia Activa (P)"
            value={`${Math.abs(pActiva).toFixed(1)} W`}
            color="text-emerald-400"
          />
          <MetricCard
            label="Potencia Reactiva (Q)"
            value={`${pReactiva.toFixed(1)} VAR`}
            color="text-amber-400"
          />
          <MetricCard
            label="Potencia Aparente (S)"
            value={`${pAparente.toFixed(1)} VA`}
            color="text-slate-100"
          />
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col justify-center items-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">
              FACTOR DE POTENCIA
            </span>
            <span className="text-3xl font-black text-white">
              {factorPotencia.toFixed(2)}
            </span>
            <span className={`text-[10px] font-bold mt-1 ${status.color}`}>
              {status.label}
            </span>
          </div>
        </div>

        {/* MAIN VISUALIZATION GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CONTROL PANEL (Left Side) */}
          <div className="lg:col-span-3 space-y-4">
            <ControlPanel
              signal={signals.v1}
              type="v1"
              update={(k: any, v: any) =>
                setSignals((s) => ({ ...s, v1: { ...s.v1, [k]: v } }))
              }
            />
            <ControlPanel
              signal={signals.i1}
              type="i1"
              update={(k: any, v: any) =>
                setSignals((s) => ({ ...s, i1: { ...s.i1, [k]: v } }))
              }
            />

            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <label className="text-[10px] text-slate-500 uppercase font-bold block mb-2">
                Velocidad de Simulación
              </label>
              <input
                type="range"
                min="0.1"
                max="3"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(+e.target.value)}
                className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-slate-400"
              />
            </div>
          </div>

          {/* OSCILLOSCOPE (Center) */}
          <div className="lg:col-span-6 bg-slate-900 p-2 rounded-2xl border border-slate-800 h-[450px] relative overflow-hidden group">
            <div className="absolute top-4 left-4 z-10 opacity-30 group-hover:opacity-100 transition-opacity">
              <span className="text-[10px] bg-black/50 px-2 py-1 rounded text-white border border-white/10">
                OSCILOSCOPIO
              </span>
            </div>
            <Line
              data={lineData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                interaction: { mode: "index", intersect: false },
                scales: {
                  x: {
                    type: "linear",
                    grid: { color: "#1e293b", tickLength: 0 },
                    ticks: { display: false },
                  },
                  y: { grid: { color: "#1e293b" }, ticks: { display: false } },
                },
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: { color: "#94a3b8", font: { size: 10 } },
                  },
                },
              }}
            />
          </div>

          {/* PHASOR DIAGRAM (Right Side) */}
          <div className="lg:col-span-3 bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center relative">
            <h3 className="absolute top-4 text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Diagrama Fasorial
            </h3>
            <div className="w-full aspect-square relative flex items-center justify-center mt-4">
              {/* Grid polar decorativo */}
              <div className="absolute inset-4 rounded-full border border-slate-800 opacity-50"></div>
              <div className="absolute inset-12 rounded-full border border-slate-800 opacity-50"></div>
              <div className="absolute inset-24 rounded-full border border-slate-800 opacity-50"></div>

              <Scatter
                data={polarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { min: -150, max: 150, display: false },
                    y: { min: -150, max: 150, display: false },
                  },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Sub-componentes para limpieza de código
const MetricCard = ({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) => (
  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg">
    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">
      {label}
    </p>
    <p className={`text-2xl font-black ${color} tracking-tight`}>{value}</p>
  </div>
);

const ControlPanel = ({ signal, type, update }: any) => (
  <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
    <div
      className={`absolute left-0 top-0 bottom-0 w-1 ${
        type === "v1" ? "bg-emerald-500" : "bg-blue-500"
      }`}
    ></div>
    <div className="pl-3">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-bold text-sm text-white">{signal.name}</h3>
        <span className="text-[10px] font-mono text-slate-400">
          {type === "v1" ? "FUENTE" : "CARGA"}
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>AMPLITUD</span>
            <span>
              {signal.amp} {type === "v1" ? "V" : "A"}
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="200"
            value={signal.amp}
            onChange={(e) => update("amp", +e.target.value)}
            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>FASE</span>
            <span>{signal.phase}°</span>
          </div>
          <input
            type="range"
            min="-180"
            max="180"
            value={signal.phase}
            onChange={(e) => update("phase", +e.target.value)}
            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white"
          />
        </div>
      </div>
    </div>
  </div>
);

export default AnalizadorFinal;
