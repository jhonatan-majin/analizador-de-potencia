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
  // --- ESTADOS GLOBALES ---
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [frequency, setFrequency] = useState(60);
  const [offset, setOffset] = useState(0);
  const [isThreePhase, setIsThreePhase] = useState(false);
  const requestRef = useRef<number>(null);

  // --- ESTADO DE SEÑALES ---
  const [signals, setSignals] = useState({
    v1: { name: "Voltaje", amp: 170, phase: 0, color: "#10b981" },
    i1: { name: "Corriente", amp: 15, phase: -45, color: "#3b82f6" },
  });

  // --- LOOP DE ANIMACIÓN ---
  const animate = () => {
    if (isPlaying) {
      const step = 0.0005 * speed * (frequency / 60);
      setOffset((prev) => prev + step);
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [isPlaying, speed, frequency]);

  // --- CÁLCULOS DE INGENIERÍA ---
  const vPeak = signals.v1.amp;
  const iPeak = signals.i1.amp;
  const vpp = vPeak * 2;
  const vRms = vPeak / Math.sqrt(2);
  const iRms = iPeak / Math.sqrt(2);

  let phaseDiff = signals.v1.phase - signals.i1.phase;
  while (phaseDiff > 180) phaseDiff -= 360;
  while (phaseDiff < -180) phaseDiff += 360;

  const phiRad = (phaseDiff * Math.PI) / 180;
  const factorPotencia = Math.abs(Math.cos(phiRad));

  const multiplier = isThreePhase ? 3 : 1;
  const pActiva = vRms * iRms * factorPotencia * multiplier;
  const pReactiva = vRms * iRms * Math.sin(phiRad) * multiplier;
  const pAparente = Math.sqrt(pActiva ** 2 + pReactiva ** 2);

  // --- CÁLCULO DE CORRECCIÓN (Capacitancia necesaria en uF) ---
  // Solo se calcula si la carga es inductiva (pReactiva > 0)
  const capuF =
    pReactiva > 0
      ? (pReactiva / (2 * Math.PI * frequency * Math.pow(vRms, 2))) * 1000000
      : 0;

  // --- ALERTA DE MULTA ---
  const hayMulta = factorPotencia < 0.85;

  const getStatus = () => {
    if (Math.abs(phaseDiff) < 1)
      return { label: "RESISTIVO PURO", color: "text-white" };
    if (phaseDiff > 0)
      return { label: "INDUCTIVO (ATRASO)", color: "text-amber-400" };
    return { label: "CAPACITIVO (ADELANTO)", color: "text-cyan-400" };
  };
  const status = getStatus();

  const currentScaleFactor = vPeak / (iPeak || 1);

  // --- FUNCIONES LÓGICAS ---
  const handleCorrection = () => {
    const newAmp = iPeak * factorPotencia;
    setSignals((prev) => ({
      ...prev,
      i1: { ...prev.i1, phase: prev.v1.phase, amp: newAmp < 1 ? 1 : newAmp },
    }));
  };

  const handleExportPDF = () => {
    setIsPlaying(false);
    setTimeout(() => window.print(), 100);
  };

  const generateWaveform = (
    amp: number,
    phase: number,
    shiftDeg = 0,
    scale = 1
  ) => {
    const points = [];
    const totalPhaseRad = ((phase + shiftDeg) * Math.PI) / 180;
    const timeRange = 2 / frequency;
    const step = timeRange / 100;
    for (let t = 0; t <= timeRange; t += step) {
      points.push({
        x: t,
        y:
          amp *
          scale *
          Math.sin(2 * Math.PI * frequency * (t + offset) + totalPhaseRad),
      });
    }
    return points;
  };

  const datasets = [
    {
      label: "Voltaje A",
      data: generateWaveform(signals.v1.amp, signals.v1.phase),
      borderColor: signals.v1.color,
      borderWidth: 2,
      tension: 0.4,
      pointRadius: 0,
    },
    {
      label: "Corriente A (Escalada)",
      data: generateWaveform(
        signals.i1.amp,
        signals.i1.phase,
        0,
        currentScaleFactor * 0.8
      ),
      borderColor: signals.i1.color,
      borderWidth: 2,
      borderDash: [5, 5],
      tension: 0.4,
      pointRadius: 0,
    },
  ];

  if (isThreePhase) {
    datasets.push({
      label: "Voltaje B",
      data: generateWaveform(signals.v1.amp, signals.v1.phase, -120),
      borderColor: "#a855f7",
      borderWidth: 1,
      tension: 0.4,
      pointRadius: 0,
    });
    datasets.push({
      label: "Voltaje C",
      data: generateWaveform(signals.v1.amp, signals.v1.phase, 120),
      borderColor: "#f97316",
      borderWidth: 1,
      tension: 0.4,
      pointRadius: 0,
    });
  }

  const polarDatasets: {
    label: string;
    data: { x: number; y: number }[] | { x: number; y: number }[];
    borderColor: string;
    showLine: boolean;
    pointRadius: number[];
    borderDash?: number[];
  }[] = [];
  const phases = isThreePhase ? [0, -120, 120] : [0];
  const phaseColors = [signals.v1.color, "#a855f7", "#f97316"];

  phases.forEach((deg, i) => {
    const radV = ((signals.v1.phase + deg) * Math.PI) / 180;
    polarDatasets.push({
      label: `V${i}`,
      data: [
        { x: 0, y: 0 },
        { x: vPeak * Math.cos(radV), y: vPeak * Math.sin(radV) },
      ],
      borderColor: phaseColors[i],
      showLine: true,
      pointRadius: [0, 3],
    });
    if (i === 0) {
      const radI = (signals.i1.phase * Math.PI) / 180;
      polarDatasets.push({
        label: "I",
        data: [
          { x: 0, y: 0 },
          {
            x: iPeak * currentScaleFactor * 0.8 * Math.cos(radI),
            y: iPeak * currentScaleFactor * 0.8 * Math.sin(radI),
          },
        ],
        borderColor: signals.i1.color,
        borderDash: [5, 5],
        showLine: true,
        pointRadius: [0, 3],
      });
    }
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-4 md:p-6 selection:bg-blue-500">
      <style>{`
        @keyframes blink-red {
          0%, 100% { background-color: rgba(244, 63, 94, 0.2); border-color: #f43f5e; }
          50% { background-color: rgba(244, 63, 94, 0.6); border-color: #ffffff; }
        }
        .animate-multa { animation: blink-red 0.8s infinite; }
        @media print {
          .no-print { display: none !important; }
          body { background: white; color: black; }
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <header className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-xl">
          <div>
            <h1 className="text-2xl font-black bg-gradient-to-r from-emerald-400 to-blue-500 bg-clip-text text-transparent uppercase">
              Analizador de Potencia Pro
            </h1>
            <p className="text-[10px] text-slate-500 font-mono italic">
              Cálculo de Reactiva y Compensación de Capacitores
            </p>
          </div>
          <div className="flex gap-2 mt-4 md:mt-0 no-print">
            <button
              onClick={() => setIsThreePhase(!isThreePhase)}
              className="px-3 py-2 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800"
            >
              {isThreePhase ? "SISTEMA 3Φ" : "SISTEMA 1Φ"}
            </button>
            <button
              onClick={handleExportPDF}
              className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold"
            >
              📄 PDF
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`px-6 py-2 rounded-lg text-xs font-bold ${
                isPlaying ? "bg-rose-500" : "bg-emerald-500"
              }`}
            >
              {isPlaying ? "PAUSA" : "RUN"}
            </button>
          </div>
        </header>

        {/* ALERTA DE MULTA */}
        {hayMulta && (
          <div className="animate-multa border-2 p-3 rounded-xl text-center shadow-2xl no-print">
            <span className="text-white font-black text-lg tracking-widest">
              ⚠️ ¡PELIGRO: MULTA INMINENTE! (FP BAJO {factorPotencia.toFixed(3)}
              ) ⚠️
            </span>
          </div>
        )}

        {/* METRICS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Potencia Activa (P)"
            value={`${pActiva.toFixed(1)} W`}
            color="text-emerald-400"
          />
          <MetricCard
            label="Potencia Reactiva (Q)"
            value={`${pReactiva.toFixed(1)} VAR`}
            color="text-amber-400"
          />

          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col justify-center items-center relative overflow-hidden">
            <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">
              Factor de Potencia
            </span>
            <span className="text-3xl font-black">
              {factorPotencia.toFixed(3)}
            </span>
            <span className={`text-[10px] font-bold ${status.color}`}>
              {status.label}
            </span>
            {factorPotencia < 0.99 && (
              <button
                onClick={handleCorrection}
                className="mt-2 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 px-2 py-1 rounded no-print"
              >
                ⚡ CORREGIR A 1.0
              </button>
            )}
          </div>

          <div className="bg-blue-900/30 p-4 rounded-xl border border-blue-500/50 flex flex-col justify-center items-center shadow-lg">
            <span className="text-[10px] text-blue-300 uppercase font-bold mb-1">
              Capacitor Necesario
            </span>
            <span className="text-3xl font-black text-white">
              {capuF.toFixed(1)} <small className="text-sm">µF</small>
            </span>
            <span className="text-[9px] text-blue-400 italic">
              Para compensar Q
            </span>
          </div>
        </div>

        {/* DETAILS STRIP */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800 font-mono text-xs">
          <div>
            <span className="text-slate-500 block text-[10px]">Vrms</span>
            <span className="text-white text-base">{vRms.toFixed(1)} V</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Irms</span>
            <span className="text-white text-base">{iRms.toFixed(1)} A</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">
              Potencia Aparente (S)
            </span>
            <span className="text-blue-400 text-base">
              {pAparente.toFixed(1)} VA
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">
              Ángulo de Fase (φ)
            </span>
            <span className="text-amber-400 text-base">
              {phaseDiff.toFixed(1)}°
            </span>
          </div>
        </div>

        {/* VISUALS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-4 no-print">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-4">
                Parámetros de Red
              </h4>
              <label className="text-[10px] text-slate-400 flex justify-between mb-1">
                FRECUENCIA <span>{frequency} Hz</span>
              </label>
              <input
                type="range"
                min="10"
                max="120"
                value={frequency}
                onChange={(e) => setFrequency(+e.target.value)}
                className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 mb-4"
              />
              <label className="text-[10px] text-slate-400 flex justify-between mb-1">
                VELOCIDAD <span>x{speed}</span>
              </label>
              <input
                type="range"
                min="0.1"
                max="5"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(+e.target.value)}
                className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-slate-400"
              />
            </div>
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
          </div>

          <div className="lg:col-span-6 bg-slate-900 p-4 rounded-2xl border border-slate-800 h-[450px]">
            <Line
              data={{ datasets }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                scales: {
                  x: {
                    type: "linear",
                    grid: { color: "#1e293b" },
                    ticks: { display: false },
                  },
                  y: {
                    grid: { color: "#1e293b" },
                    ticks: { color: "#64748b" },
                  },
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

          <div className="lg:col-span-3 bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
            <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-4">
              Diagrama Fasorial
            </h3>
            <div className="w-full aspect-square relative">
              <Scatter
                data={{ datasets: polarDatasets }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { min: -250, max: 250, display: false },
                    y: { min: -250, max: 250, display: false },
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

const MetricCard = ({ label, value, color }: any) => (
  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg">
    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">
      {label}
    </p>
    <p className={`text-xl lg:text-2xl font-black ${color}`}>{value}</p>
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
      <h3 className="font-bold text-xs text-white mb-3 uppercase tracking-wider">
        {signal.name}
      </h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-[9px] text-slate-400 mb-1">
            AMPLITUD <span>{signal.amp}</span>
          </div>
          <input
            type="range"
            min="1"
            max="250"
            value={signal.amp}
            onChange={(e) => update("amp", +e.target.value)}
            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white"
          />
        </div>
        <div>
          <div className="flex justify-between text-[9px] text-slate-400 mb-1">
            FASE <span>{signal.phase}°</span>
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
