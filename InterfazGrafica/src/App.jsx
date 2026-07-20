import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, ReferenceArea, ScatterChart, Scatter
} from "recharts";
import {
  Wifi, WifiOff, Play, Square, Gauge, History, BarChart3, SlidersHorizontal,
  Settings, Droplets, CheckCircle2, AlertTriangle, Activity, Download,
  FileSpreadsheet, Plus, Trash2, Pencil, ChevronRight, Cpu
} from "lucide-react";

/* ---------------------------------------------------------------
   TOKENS — paleta institucional ESPE (verde / rojo / blanco)
   bg: #FFFFFF   panel: #FFFFFF   accent (verde): #1B7A43
   amber→rojo de atención: #C81E2C   success: #178C4E   danger: #C81E2C
----------------------------------------------------------------*/

const FONT_DISPLAY = "'Space Grotesk', 'Segoe UI', sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Roboto Mono', monospace";

const COLORS = {
  bg: "#FFFFFF",
  panel: "#FFFFFF",
  panelAlt: "#F3F8F5",
  border: "#D8E3DC",
  borderSoft: "#E9F1EC",
  accent: "#1B7A43",
  accentDim: "#E3F5EA",
  amber: "#C81E2C",
  amberDim: "#FBE4E6",
  success: "#178C4E",
  danger: "#C81E2C",
  text: "#17231C",
  sub: "#5B6B62",
  sub2: "#8B968F",
};

const SIDEBAR_BG = "#0F3D26";
const SIDEBAR_BORDER = "#1B5238";
const SIDEBAR_TEXT = "#E7F3EC";
const SIDEBAR_SUB = "#9FC5AE";
const SIDEBAR_ACTIVE_BG = "#1B7A43";
const CHIP_GREEN_BORDER = "#8FCBA6";
const CHIP_RED_BORDER = "#F0A8AE";
const CHIP_RED_BG = "#FBE1E3";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Gauge },
  { id: "nueva", label: "Nueva dosificación", icon: Droplets },
  { id: "historial", label: "Historial", icon: History },
  { id: "graficas", label: "Gráficas", icon: BarChart3 },
  { id: "calibracion", label: "Calibración", icon: SlidersHorizontal },
  { id: "config", label: "Configuración", icon: Settings },
];

const STATE_LABELS = {
  idle: "Preparado",
  prepared: "Preparado",
  filling: "Llenando",
  stopping: "Bomba detenida",
  stabilizing: "Estabilizando",
  completed: "Completado",
  error: "Error",
};

const STATE_COLORS = {
  idle: COLORS.sub,
  prepared: COLORS.accent,
  filling: COLORS.amber,
  stopping: COLORS.amber,
  stabilizing: COLORS.amber,
  completed: COLORS.success,
  error: COLORS.danger,
};

const HISTORY_SEED = [
  { id: "#006", fecha: "18/07/2026", hora: "09:12", solicitado: 5.0, final: 5.08, error: 1.6, tFill: 6.2, tStab: 2.4, estado: "Exitoso" },
  { id: "#005", fecha: "17/07/2026", hora: "16:47", solicitado: 10.0, final: 9.92, error: 0.8, tFill: 11.4, tStab: 3.1, estado: "Exitoso" },
  { id: "#004", fecha: "17/07/2026", hora: "16:20", solicitado: 2.0, final: 2.31, error: 15.5, tFill: 2.9, tStab: 1.8, estado: "Fuera de rango" },
  { id: "#003", fecha: "16/07/2026", hora: "11:05", solicitado: 15.0, final: 14.88, error: 0.8, tFill: 16.0, tStab: 2.6, estado: "Exitoso" },
  { id: "#002", fecha: "16/07/2026", hora: "10:58", solicitado: 10.0, final: 9.95, error: 0.5, tFill: 11.1, tStab: 2.2, estado: "Exitoso" },
  { id: "#001", fecha: "16/07/2026", hora: "10:40", solicitado: 5.0, final: 5.08, error: 1.6, tFill: 6.2, tStab: 2.4, estado: "Exitoso" },
];

const CALIB_SEED = [
  { id: 1, lectura: 516, volumen: 0 },
  { id: 2, lectura: 470, volumen: 2 },
  { id: 3, lectura: 420, volumen: 4 },
  { id: 4, lectura: 370, volumen: 6 },
  { id: 5, lectura: 320, volumen: 8 },
];

/* ---------------------------------------------------------------
   SMALL PRIMITIVES
----------------------------------------------------------------*/

function Panel({ title, eyebrow, right, children, style, bodyStyle }) {
  return (
    <div style={{
      background: COLORS.panel, border: `1px solid ${COLORS.border}`,
      borderRadius: 10, display: "flex", flexDirection: "column", ...style,
    }}>
      {(title || right) && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 18px", borderBottom: `1px solid ${COLORS.borderSoft}`,
        }}>
          <div>
            {eyebrow && (
              <div style={{
                fontFamily: FONT_MONO, fontSize: 10.5, letterSpacing: 1.5,
                color: COLORS.sub2, textTransform: "uppercase", marginBottom: 3,
              }}>{eyebrow}</div>
            )}
            {title && <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 15, color: COLORS.text }}>{title}</div>}
          </div>
          {right}
        </div>
      )}
      <div style={{ padding: 18, flex: 1, ...bodyStyle }}>{children}</div>
    </div>
  );
}

function StatusChip({ ok, label, okText, badText }) {
  const good = ok;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, padding: "9px 12px",
      background: good ? COLORS.accentDim : CHIP_RED_BG,
      border: `1px solid ${good ? CHIP_GREEN_BORDER : CHIP_RED_BORDER}`,
      borderRadius: 7,
    }}>
      <div style={{
        width: 7, height: 7, borderRadius: "50%",
        background: good ? COLORS.accent : COLORS.danger,
        boxShadow: `0 0 6px ${good ? COLORS.accent : COLORS.danger}`,
      }} />
      <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.text, flex: 1 }}>{label}</span>
      <span style={{ fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 600, color: good ? COLORS.accent : COLORS.danger }}>
        {good ? okText : badText}
      </span>
    </div>
  );
}

function StateBadge({ state }) {
  const color = STATE_COLORS[state] || COLORS.sub;
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px",
      borderRadius: 20, background: color + "20", border: `1px solid ${color}55`,
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: "50%", background: color,
        boxShadow: `0 0 5px ${color}`,
      }} />
      <span style={{ fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 600, color, letterSpacing: 0.5 }}>
        {STATE_LABELS[state]?.toUpperCase()}
      </span>
    </div>
  );
}

function Metric({ label, value, unit, accent, size = 22 }) {
  return (
    <div>
      <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: COLORS.sub2, letterSpacing: 1, textTransform: "uppercase", marginBottom: 5 }}>
        {label}
      </div>
      <div style={{ fontFamily: FONT_MONO, fontSize: size, fontWeight: 600, color: accent || COLORS.text }}>
        {value}<span style={{ fontSize: size * 0.5, color: COLORS.sub, marginLeft: 4 }}>{unit}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   SIGNATURE ELEMENT: graduated cylinder with live liquid fill
----------------------------------------------------------------*/

function CylinderGauge({ current, target, phase }) {
  const maxScale = Math.max(target * 1.15, 1);
  const pct = Math.max(0, Math.min(1, current / maxScale));
  const H = 260, W = 120;
  const liquidTop = H - pct * (H - 20) - 10;
  const targetY = H - (target / maxScale) * (H - 20) - 10;

  const ticks = [];
  const tickCount = 6;
  for (let i = 0; i <= tickCount; i++) {
    const v = (maxScale / tickCount) * i;
    const y = H - (v / maxScale) * (H - 20) - 10;
    ticks.push({ v, y });
  }

  const glowColor = phase === "filling" ? COLORS.amber : phase === "completed" ? COLORS.success : COLORS.accent;

  return (
    <svg viewBox={`0 0 ${W} ${H + 30}`} width="100%" height="100%" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.95" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0.55" />
        </linearGradient>
        <clipPath id="cylClip">
          <rect x="30" y="10" width="60" height={H - 10} rx="6" />
        </clipPath>
      </defs>

      {/* glass body */}
      <rect x="30" y="10" width="60" height={H - 10} rx="6" fill="#FAFCFB" stroke={COLORS.border} strokeWidth="1.5" />

      {/* ticks */}
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1="22" y1={t.y} x2="30" y2={t.y} stroke={COLORS.sub2} strokeWidth="1" />
          <text x="16" y={t.y + 3} fontFamily={FONT_MONO} fontSize="8" fill={COLORS.sub2} textAnchor="end">
            {t.v.toFixed(0)}
          </text>
        </g>
      ))}

      {/* liquid */}
      <g clipPath="url(#cylClip)">
        <rect x="30" y={liquidTop} width="60" height={H - liquidTop} fill="url(#liquidGrad)">
          {phase === "filling" && (
            <animate attributeName="y" values={`${liquidTop};${liquidTop - 1.5};${liquidTop}`} dur="0.9s" repeatCount="indefinite" />
          )}
        </rect>
        {/* meniscus line */}
        <rect x="30" y={liquidTop} width="60" height="2.5" fill={glowColor} opacity="0.9" />
      </g>

      {/* target marker */}
      <line x1="28" y1={targetY} x2="92" y2={targetY} stroke={COLORS.text} strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
      <text x="94" y={targetY + 3} fontFamily={FONT_MONO} fontSize="8.5" fill={COLORS.text} opacity="0.7">obj.</text>

      {/* outline on top */}
      <rect x="30" y="10" width="60" height={H - 10} rx="6" fill="none" stroke={COLORS.border} strokeWidth="1.5" />

      {/* base */}
      <rect x="24" y={H} width="72" height="10" rx="2" fill={COLORS.panelAlt} stroke={COLORS.border} />
    </svg>
  );
}

/* ---------------------------------------------------------------
   NUEVA DOSIFICACIÓN — full lifecycle
----------------------------------------------------------------*/

function NuevaDosificacion({ onComplete }) {
  const [phase, setPhase] = useState("idle"); // idle, prepared, filling, stopping, stabilizing, completed
  const [target, setTarget] = useState(5.0);
  const [inputVal, setInputVal] = useState("5.00");
  const [current, setCurrent] = useState(0);
  const [sensorRaw, setSensorRaw] = useState(516);
  const [elapsed, setElapsed] = useState(0);
  const [stabElapsed, setStabElapsed] = useState(0);
  const [series, setSeries] = useState([]);
  const [pumpStopVolume, setPumpStopVolume] = useState(0);
  const [fillDuration, setFillDuration] = useState(0);
  const [manualStop, setManualStop] = useState(false);
  const tRef = useRef(null);

  const raw = (vol) => Math.round(516 - vol * 24.5 + (Math.random() - 0.5) * 3);

  useEffect(() => () => clearInterval(tRef.current), []);

  function startFilling() {
    setPhase("filling");
    setSeries([{ t: 0, v: 0 }]);
    setCurrent(0);
    setElapsed(0);
    setManualStop(false);
    const startTime = Date.now();
    tRef.current = setInterval(() => {
      const t = (Date.now() - startTime) / 1000;
      setElapsed(t);
      // approach target with a slightly noisy ramp, overshoot a touch like a real pump
      const rate = target / 6.0; // ~6s nominal fill for 'target' mL
      let v = Math.min(target * 1.02, rate * t + Math.sin(t * 3) * 0.03);
      v = Math.max(0, v);
      setCurrent(v);
      setSensorRaw(raw(v));
      setSeries((s) => [...s, { t: Number(t.toFixed(2)), v: Number(v.toFixed(3)) }]);
      if (v >= target) {
        clearInterval(tRef.current);
        setFillDuration(t);
        setPumpStopVolume(v);
        setPhase("stopping");
        setTimeout(() => beginStabilizing(v, t), 700);
      }
    }, 120);
  }

  function stopManually() {
    clearInterval(tRef.current);
    setManualStop(true);
    setFillDuration(elapsed);
    setPumpStopVolume(current);
    setPhase("stopping");
    setTimeout(() => beginStabilizing(current, elapsed), 700);
  }

  function beginStabilizing(atVolume, fillT) {
    setPhase("stabilizing");
    const stabStart = Date.now();
    let settleTarget = atVolume + (Math.random() * 0.12 + 0.02);
    let v = atVolume;
    tRef.current = setInterval(() => {
      const t = (Date.now() - stabStart) / 1000;
      setStabElapsed(t);
      const progress = Math.min(1, t / 2.4);
      v = atVolume + (settleTarget - atVolume) * (1 - Math.pow(1 - progress, 3));
      const jitter = (Math.random() - 0.5) * 0.01 * (1 - progress);
      const val = v + jitter;
      setCurrent(val);
      setSensorRaw(raw(val));
      setSeries((s) => [...s, { t: Number((fillT + t).toFixed(2)), v: Number(val.toFixed(3)) }]);
      if (progress >= 1) {
        clearInterval(tRef.current);
        finalize(val, fillT, t);
      }
    }, 150);
  }

  const [result, setResult] = useState(null);

  function finalize(finalVol, fillT, stabT) {
    const err = finalVol - target;
    const errPct = (Math.abs(err) / target) * 100;
    const r = {
      id: "#" + String(Math.floor(Math.random() * 900) + 100),
      solicitado: target,
      final: Number(finalVol.toFixed(2)),
      errorAbs: Number(err.toFixed(2)),
      errorPct: Number(errPct.toFixed(1)),
      tFill: Number(fillT.toFixed(1)),
      tStab: Number(stabT.toFixed(1)),
      tTotal: Number((fillT + stabT).toFixed(1)),
      pumpStopVolume: Number(pumpStopVolume.toFixed(2)),
      manualStop,
      ok: errPct <= 5,
    };
    setResult(r);
    setPhase("completed");
    onComplete && onComplete(r);
  }

  function reset() {
    clearInterval(tRef.current);
    setPhase("idle");
    setCurrent(0);
    setSeries([]);
    setElapsed(0);
    setStabElapsed(0);
    setResult(null);
    setManualStop(false);
  }

  const validVolume = !isNaN(parseFloat(inputVal)) && parseFloat(inputVal) > 0 && parseFloat(inputVal) <= 50;

  /* ---------- IDLE / INPUT ---------- */
  if (phase === "idle") {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18 }}>
        <Panel eyebrow="Control de dosificación" title="Nueva dosificación">
          <div style={{ marginBottom: 22 }}>
            <label style={{ fontFamily: FONT_DISPLAY, fontSize: 13.5, color: COLORS.sub, display: "block", marginBottom: 10 }}>
              ¿Cuánto líquido deseas dosificar?
            </label>
            <div style={{
              display: "flex", alignItems: "center", gap: 10,
              background: COLORS.panelAlt, border: `1px solid ${validVolume ? COLORS.border : COLORS.danger}`,
              borderRadius: 8, padding: "14px 18px",
            }}>
              <input
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                inputMode="decimal"
                style={{
                  background: "transparent", border: "none", outline: "none", flex: 1,
                  fontFamily: FONT_MONO, fontSize: 34, fontWeight: 600, color: COLORS.text, width: "100%",
                }}
              />
              <span style={{ fontFamily: FONT_MONO, fontSize: 18, color: COLORS.sub }}>mL</span>
            </div>
            {!validVolume && (
              <div style={{ marginTop: 8, color: COLORS.danger, fontFamily: FONT_MONO, fontSize: 11.5, display: "flex", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={13} /> Ingresa un volumen válido entre 0 y 50 mL
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
            <StatusChip ok={true} label="Arduino" okText="Conectado" />
            <StatusChip ok={true} label="Sensor" okText="Listo" />
            <StatusChip ok={true} label="Bomba" okText="Detenida" badText="Detenida" />
            <StatusChip ok={validVolume} label="Sistema" okText="Preparado" badText="Esperando volumen" />
          </div>

          <button
            disabled={!validVolume}
            onClick={() => { setTarget(parseFloat(inputVal)); setPhase("prepared"); }}
            style={{
              width: "100%", padding: "14px 0", borderRadius: 8, border: "none",
              background: validVolume ? COLORS.accent : COLORS.borderSoft,
              color: validVolume ? "#FFFFFF" : COLORS.sub2,
              fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 14.5, letterSpacing: 0.5,
              cursor: validVolume ? "pointer" : "not-allowed",
            }}
          >
            CONFIGURAR DOSIFICACIÓN
          </button>
        </Panel>

        <Panel eyebrow="Vista previa" title="Recipiente">
          <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 130, height: "100%" }}>
              <CylinderGauge current={0} target={validVolume ? parseFloat(inputVal) : 1} phase="idle" />
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  /* ---------- PREPARED ---------- */
  if (phase === "prepared") {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18 }}>
        <Panel eyebrow="Resumen" title="Dosificación configurada" right={<StateBadge state="prepared" />}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 22 }}>
            <Metric label="Volumen solicitado" value={target.toFixed(2)} unit="mL" accent={COLORS.accent} size={30} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
              <StatusChip ok label="Sensor" okText="Listo" />
              <StatusChip ok label="Bomba" okText="Lista" />
              <StatusChip ok label="Conexión Arduino" okText="Activa" />
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={reset} style={{
              padding: "13px 18px", borderRadius: 8, border: `1px solid ${COLORS.border}`,
              background: "transparent", color: COLORS.sub, fontFamily: FONT_DISPLAY, fontWeight: 600, cursor: "pointer",
            }}>Cancelar</button>
            <button onClick={startFilling} style={{
              flex: 1, padding: "13px 0", borderRadius: 8, border: "none",
              background: COLORS.accent, color: "#FFFFFF", fontFamily: FONT_DISPLAY, fontWeight: 700,
              fontSize: 14.5, letterSpacing: 0.5, cursor: "pointer", display: "flex", alignItems: "center",
              justifyContent: "center", gap: 8,
            }}>
              <Play size={16} fill="#FFFFFF" /> INICIAR
            </button>
          </div>
        </Panel>
        <Panel eyebrow="Vista previa" title="Recipiente">
          <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 130, height: "100%" }}>
              <CylinderGauge current={0} target={target} phase="prepared" />
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  /* ---------- FILLING / STOPPING / STABILIZING ---------- */
  if (phase === "filling" || phase === "stopping" || phase === "stabilizing") {
    const isFilling = phase === "filling";
    const isStab = phase === "stabilizing";
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Panel
            title={isFilling ? "PROCESO: LLENANDO" : isStab ? "BOMBA DETENIDA · ESTABILIZANDO MEDICIÓN" : "BOMBA DETENIDA"}
            eyebrow={manualStop && !isFilling ? "Detenido manualmente" : "Estado del sistema"}
            right={<StateBadge state={phase} />}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 18 }}>
              <Metric label="Solicitado" value={target.toFixed(2)} unit="mL" />
              <Metric label="Volumen actual" value={current.toFixed(2)} unit="mL" accent={isFilling ? COLORS.amber : COLORS.accent} />
              <Metric label="Lectura sensor" value={sensorRaw} unit="raw" />
              <Metric label={isStab ? "Estabilizando" : "Tiempo"} value={(isStab ? stabElapsed : elapsed).toFixed(1)} unit="s" accent={isStab ? COLORS.amber : undefined} />
            </div>

            <div style={{ marginBottom: 10, display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 11.5, color: COLORS.sub }}>
              <span>{current.toFixed(2)} mL / {target.toFixed(2)} mL</span>
              <span>{Math.min(100, (current / target) * 100).toFixed(0)}%</span>
            </div>
            <div style={{ height: 10, background: COLORS.panelAlt, borderRadius: 6, overflow: "hidden", border: `1px solid ${COLORS.border}` }}>
              <div style={{
                height: "100%", width: `${Math.min(100, (current / target) * 100)}%`,
                background: isFilling ? `linear-gradient(90deg, ${COLORS.amber}, ${COLORS.accent})` : COLORS.accent,
                transition: "width 0.12s linear",
              }} />
            </div>

            {isStab && (
              <div style={{
                marginTop: 16, padding: "10px 14px", borderRadius: 7,
                background: COLORS.amberDim, border: `1px solid ${CHIP_RED_BORDER}`,
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <Activity size={15} color={COLORS.amber} />
                <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.amber }}>
                  Estabilizando... {stabElapsed.toFixed(1)} s
                </span>
              </div>
            )}

            {isFilling && (
              <button onClick={stopManually} style={{
                marginTop: 18, width: "100%", padding: "14px 0", borderRadius: 8, border: `1px solid ${COLORS.danger}`,
                background: CHIP_RED_BG, color: COLORS.danger, fontFamily: FONT_DISPLAY, fontWeight: 700,
                fontSize: 14, letterSpacing: 0.5, cursor: "pointer", display: "flex", alignItems: "center",
                justifyContent: "center", gap: 8,
              }}>
                <Square size={15} fill={COLORS.danger} /> DETENER BOMBA
              </button>
            )}
          </Panel>

          <Panel eyebrow="Datos en tiempo real" title="Evolución del volumen en tiempo real" style={{ minHeight: 260 }}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={series}>
                <CartesianGrid stroke={COLORS.borderSoft} vertical={false} />
                <XAxis dataKey="t" tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Tiempo (s)", position: "insideBottom", offset: -4, fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
                <YAxis tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Volumen (mL)", angle: -90, position: "insideLeft", fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
                <Tooltip contentStyle={{ background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 6, fontFamily: FONT_MONO, fontSize: 11 }} labelStyle={{ color: COLORS.sub }} />
                <ReferenceLine y={target} stroke={COLORS.text} strokeDasharray="4 4" strokeOpacity={0.5} />
                <Line type="monotone" dataKey="v" stroke={COLORS.accent} strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>

        <Panel eyebrow="Recipiente" title="Nivel en vivo">
          <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 130, height: "100%" }}>
              <CylinderGauge current={current} target={target} phase={phase} />
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  /* ---------- COMPLETED ---------- */
  if (phase === "completed" && result) {
    const stopIdx = series.findIndex((p) => p.t >= result.tFill);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <Panel
          title="DOSIFICACIÓN COMPLETADA"
          eyebrow="Resultado final"
          right={
            <div style={{
              display: "flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 20,
              background: result.ok ? COLORS.accentDim : CHIP_RED_BG, border: `1px solid ${result.ok ? CHIP_GREEN_BORDER : CHIP_RED_BORDER}`,
            }}>
              {result.ok ? <CheckCircle2 size={14} color={COLORS.success} /> : <AlertTriangle size={14} color={COLORS.danger} />}
              <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: result.ok ? COLORS.success : COLORS.danger }}>
                {result.ok ? "Dosificación exitosa" : "Fuera del rango esperado"}
              </span>
            </div>
          }
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0, marginBottom: 18 }}>
            {[
              ["Volumen solicitado", result.solicitado.toFixed(2), "mL"],
              ["Volumen final", result.final.toFixed(2), "mL"],
              ["Error absoluto", result.errorAbs.toFixed(2), "mL"],
              ["Porcentaje de error", result.errorPct.toFixed(1), "%"],
            ].map(([l, v, u], i) => (
              <div key={i} style={{ padding: "0 20px", borderLeft: i > 0 ? `1px solid ${COLORS.borderSoft}` : "none" }}>
                <Metric label={l} value={v} unit={u} accent={i >= 2 ? (result.ok ? COLORS.success : COLORS.danger) : COLORS.text} size={24} />
              </div>
            ))}
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: FONT_MONO, fontSize: 12.5 }}>
            <tbody>
              {[
                ["Tiempo de llenado", result.tFill + " s"],
                ["Tiempo de estabilización", result.tStab + " s"],
                ["Tiempo total", result.tTotal + " s"],
                ["Detención", result.manualStop ? "Manual (usuario)" : "Automática (Arduino)"],
              ].map(([k, v], i) => (
                <tr key={i} style={{ borderTop: `1px solid ${COLORS.borderSoft}` }}>
                  <td style={{ padding: "9px 4px", color: COLORS.sub }}>{k}</td>
                  <td style={{ padding: "9px 4px", color: COLORS.text, textAlign: "right", fontWeight: 600 }}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button onClick={reset} style={{
              flex: 1, padding: "13px 0", borderRadius: 8, border: "none",
              background: COLORS.accent, color: "#FFFFFF", fontFamily: FONT_DISPLAY, fontWeight: 700,
              fontSize: 14, cursor: "pointer",
            }}>Nueva dosificación</button>
            <button style={{
              padding: "13px 18px", borderRadius: 8, border: `1px solid ${COLORS.border}`,
              background: "transparent", color: COLORS.sub, fontFamily: FONT_DISPLAY, fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 8,
            }}><FileSpreadsheet size={15} /> Guardar en historial</button>
          </div>
        </Panel>

        <Panel eyebrow="Gráfica final del proceso" title="Volumen respecto al tiempo">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={series}>
              <CartesianGrid stroke={COLORS.borderSoft} vertical={false} />
              <XAxis dataKey="t" tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Tiempo (s)", position: "insideBottom", offset: -4, fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
              <YAxis tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Volumen (mL)", angle: -90, position: "insideLeft", fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
              <Tooltip contentStyle={{ background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 6, fontFamily: FONT_MONO, fontSize: 11 }} labelStyle={{ color: COLORS.sub }} />
              {stopIdx > -1 && (
                <ReferenceLine x={series[stopIdx]?.t} stroke={COLORS.amber} strokeDasharray="4 4" label={{ value: "Bomba detenida", fill: COLORS.amber, fontFamily: FONT_MONO, fontSize: 10, position: "top" }} />
              )}
              <ReferenceLine y={target} stroke={COLORS.text} strokeOpacity={0.4} strokeDasharray="4 4" />
              <Line type="monotone" dataKey="v" stroke={COLORS.accent} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    );
  }

  return null;
}

/* ---------------------------------------------------------------
   DASHBOARD
----------------------------------------------------------------*/

function Dashboard({ onGoNueva }) {
  const last = HISTORY_SEED[0];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        <Panel eyebrow="Conexión" title="Arduino">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Wifi size={20} color={COLORS.accent} />
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.accent, fontWeight: 700 }}>Conectado</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: COLORS.sub2 }}>COM4 · 9600 baud</div>
            </div>
          </div>
        </Panel>
        <Panel eyebrow="Última dosificación" title={last.id}>
          <Metric label="Error" value={last.error} unit="%" accent={COLORS.success} size={24} />
        </Panel>
        <Panel eyebrow="Hoy" title="Dosificaciones">
          <Metric label="Completadas" value="1" unit="" size={24} />
        </Panel>
        <Panel eyebrow="Sensor" title="Estado">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Cpu size={20} color={COLORS.accent} />
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.text }}>Calibrado · 5 puntos</div>
          </div>
        </Panel>
      </div>

      <Panel eyebrow="Acción rápida" title="Iniciar una nueva dosificación">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontFamily: FONT_DISPLAY, color: COLORS.sub, fontSize: 13.5 }}>
            Configura un volumen objetivo y monitorea el proceso en tiempo real.
          </span>
          <button onClick={onGoNueva} style={{
            padding: "12px 20px", borderRadius: 8, border: "none", background: COLORS.accent,
            color: "#FFFFFF", fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 13.5, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8,
          }}>Nueva dosificación <ChevronRight size={15} /></button>
        </div>
      </Panel>

      <Panel eyebrow="Historial reciente" title="Últimas pruebas">
        <HistTable rows={HISTORY_SEED.slice(0, 4)} compact />
      </Panel>
    </div>
  );
}

/* ---------------------------------------------------------------
   HISTORIAL
----------------------------------------------------------------*/

function HistTable({ rows, compact }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: FONT_MONO, fontSize: 12 }}>
      <thead>
        <tr>
          {["ID", "Fecha", "Hora", "Solicitado", "Final", "Error %", "T. llenado", "T. estab.", "Estado"].map((h) => (
            <th key={h} style={{
              textAlign: "left", padding: "8px 10px", color: COLORS.sub2, fontWeight: 500,
              borderBottom: `1px solid ${COLORS.border}`, fontSize: 10.5, letterSpacing: 0.5, textTransform: "uppercase",
            }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.accent }}>{r.id}</td>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.sub }}>{r.fecha}</td>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.sub }}>{r.hora}</td>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.text }}>{r.solicitado.toFixed(2)} mL</td>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.text }}>{r.final.toFixed(2)} mL</td>
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: r.error <= 5 ? COLORS.success : COLORS.danger, fontWeight: 700 }}>{r.error.toFixed(1)}%</td>
            {!compact && <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.sub }}>{r.tFill.toFixed(1)} s</td>}
            {!compact && <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}`, color: COLORS.sub }}>{r.tStab.toFixed(1)} s</td>}
            {compact && <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}` }}></td>}
            {compact && <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}` }}></td>}
            <td style={{ padding: "9px 10px", borderBottom: `1px solid ${COLORS.borderSoft}` }}>
              <span style={{
                padding: "2.5px 9px", borderRadius: 20, fontSize: 10.5, fontWeight: 700,
                background: r.estado === "Exitoso" ? COLORS.accentDim : CHIP_RED_BG,
                color: r.estado === "Exitoso" ? COLORS.success : COLORS.danger,
              }}>{r.estado}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Historial() {
  return (
    <Panel
      eyebrow={`${HISTORY_SEED.length} registros`}
      title="Historial de dosificaciones"
      right={
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{
            display: "flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 7,
            border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.sub,
            fontFamily: FONT_MONO, fontSize: 11.5, cursor: "pointer",
          }}><Download size={13} /> CSV</button>
          <button style={{
            display: "flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 7,
            border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.sub,
            fontFamily: FONT_MONO, fontSize: 11.5, cursor: "pointer",
          }}><FileSpreadsheet size={13} /> XLSX</button>
        </div>
      }
    >
      <HistTable rows={HISTORY_SEED} />
    </Panel>
  );
}

/* ---------------------------------------------------------------
   GRÁFICAS
----------------------------------------------------------------*/

function Graficas() {
  const [selected, setSelected] = useState(HISTORY_SEED[0].id);
  const row = HISTORY_SEED.find((r) => r.id === selected);

  const data = useMemo(() => {
    const pts = [];
    const fillT = row.tFill, stabT = row.tStab;
    for (let t = 0; t <= fillT; t += fillT / 14) {
      pts.push({ t: Number(t.toFixed(2)), v: Number((row.final * (t / fillT) * (0.9 + 0.1 * Math.random())).toFixed(3)) });
    }
    pts.push({ t: Number(fillT.toFixed(2)), v: row.solicitado * 0.985 });
    for (let t = 0; t <= stabT; t += stabT / 10) {
      const prog = t / stabT;
      pts.push({ t: Number((fillT + t).toFixed(2)), v: Number((row.solicitado * 0.985 + (row.final - row.solicitado * 0.985) * prog).toFixed(3)) });
    }
    return pts;
  }, [row]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Panel
        eyebrow="Selecciona una prueba"
        title="Gráficas históricas"
        right={
          <select value={selected} onChange={(e) => setSelected(e.target.value)} style={{
            background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 6,
            color: COLORS.text, fontFamily: FONT_MONO, fontSize: 12, padding: "7px 10px",
          }}>
            {HISTORY_SEED.map((r) => <option key={r.id} value={r.id}>{r.id} · {r.solicitado.toFixed(2)} mL</option>)}
          </select>
        }
      >
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data}>
            <CartesianGrid stroke={COLORS.borderSoft} vertical={false} />
            <XAxis dataKey="t" tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Tiempo (s)", position: "insideBottom", offset: -4, fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
            <YAxis tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Volumen (mL)", angle: -90, position: "insideLeft", fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
            <Tooltip contentStyle={{ background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 6, fontFamily: FONT_MONO, fontSize: 11 }} labelStyle={{ color: COLORS.sub }} />
            <ReferenceLine x={row.tFill} stroke={COLORS.amber} strokeDasharray="4 4" label={{ value: "Bomba detenida", fill: COLORS.amber, fontFamily: FONT_MONO, fontSize: 10, position: "top" }} />
            <ReferenceLine y={row.solicitado} stroke={COLORS.text} strokeOpacity={0.4} strokeDasharray="4 4" />
            <Line type="monotone" dataKey="v" stroke={COLORS.accent} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Panel>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
        <Metric label="Solicitado" value={row.solicitado.toFixed(2)} unit="mL" />
        <Metric label="Final" value={row.final.toFixed(2)} unit="mL" />
        <Metric label="Error" value={row.error.toFixed(1)} unit="%" accent={row.error <= 5 ? COLORS.success : COLORS.danger} />
        <Metric label="Tiempo total" value={(row.tFill + row.tStab).toFixed(1)} unit="s" />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   CALIBRACIÓN
----------------------------------------------------------------*/

function Calibracion() {
  const [points, setPoints] = useState(CALIB_SEED);
  const [editing, setEditing] = useState(null);

  function addPoint() {
    const nid = Math.max(...points.map((p) => p.id)) + 1;
    setPoints([...points, { id: nid, lectura: 300, volumen: 10 }]);
  }
  function removePoint(id) {
    setPoints(points.filter((p) => p.id !== id));
  }
  function updatePoint(id, field, value) {
    setPoints(points.map((p) => (p.id === id ? { ...p, [field]: Number(value) } : p)));
  }

  const sorted = [...points].sort((a, b) => a.volumen - b.volumen);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
      <Panel
        eyebrow="Puntos de calibración"
        title="Lectura del sensor vs volumen real"
        right={
          <button onClick={addPoint} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 7,
            border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.accent,
            fontFamily: FONT_MONO, fontSize: 11.5, cursor: "pointer",
          }}><Plus size={13} /> Agregar punto</button>
        }
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: FONT_MONO, fontSize: 12.5 }}>
          <thead>
            <tr>
              {["Lectura sensor", "Volumen real (mL)", ""].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "8px 6px", color: COLORS.sub2, fontSize: 10.5, borderBottom: `1px solid ${COLORS.border}`, textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id}>
                <td style={{ padding: "7px 6px", borderBottom: `1px solid ${COLORS.borderSoft}` }}>
                  <input value={p.lectura} onChange={(e) => updatePoint(p.id, "lectura", e.target.value)} style={{
                    width: 70, background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 5,
                    color: COLORS.text, fontFamily: FONT_MONO, fontSize: 12, padding: "5px 8px",
                  }} />
                </td>
                <td style={{ padding: "7px 6px", borderBottom: `1px solid ${COLORS.borderSoft}` }}>
                  <input value={p.volumen} onChange={(e) => updatePoint(p.id, "volumen", e.target.value)} style={{
                    width: 70, background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 5,
                    color: COLORS.text, fontFamily: FONT_MONO, fontSize: 12, padding: "5px 8px",
                  }} />
                </td>
                <td style={{ padding: "7px 6px", borderBottom: `1px solid ${COLORS.borderSoft}`, textAlign: "right" }}>
                  <button onClick={() => removePoint(p.id)} style={{ background: "transparent", border: "none", color: COLORS.danger, cursor: "pointer" }}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel eyebrow="Curva de calibración" title="Lectura vs volumen">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={sorted}>
            <CartesianGrid stroke={COLORS.borderSoft} vertical={false} />
            <XAxis dataKey="volumen" tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Volumen real (mL)", position: "insideBottom", offset: -4, fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
            <YAxis dataKey="lectura" tick={{ fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} label={{ value: "Lectura sensor", angle: -90, position: "insideLeft", fill: COLORS.sub2, fontFamily: FONT_MONO, fontSize: 10 }} stroke={COLORS.border} />
            <Tooltip contentStyle={{ background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 6, fontFamily: FONT_MONO, fontSize: 11 }} labelStyle={{ color: COLORS.sub }} />
            <Line type="monotone" dataKey="lectura" stroke={COLORS.accent} strokeWidth={2} dot={{ r: 4, fill: COLORS.accent }} />
          </LineChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}

/* ---------------------------------------------------------------
   CONFIGURACIÓN
----------------------------------------------------------------*/

function ConfigField({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 11, color: COLORS.sub2, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 7 }}>{label}</div>
      {children}
    </div>
  );
}

function Configuracion() {
  const inputStyle = {
    width: "100%", background: COLORS.panelAlt, border: `1px solid ${COLORS.border}`, borderRadius: 7,
    color: COLORS.text, fontFamily: FONT_MONO, fontSize: 13, padding: "10px 12px", boxSizing: "border-box",
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
      <Panel eyebrow="Comunicación" title="Conexión serial">
        <ConfigField label="Puerto"><input defaultValue="COM4" style={inputStyle} /></ConfigField>
        <ConfigField label="Baud rate"><input defaultValue="9600" style={inputStyle} /></ConfigField>
        <ConfigField label="Reconexión automática">
          <div style={{ display: "flex", gap: 10 }}>
            <StatusChip ok label="Activada" okText="Sí" />
          </div>
        </ConfigField>
      </Panel>
      <Panel eyebrow="Proceso" title="Parámetros de dosificación">
        <ConfigField label="Volumen máximo permitido"><input defaultValue="50 mL" style={inputStyle} /></ConfigField>
        <ConfigField label="Tiempo máx. de estabilización"><input defaultValue="4.0 s" style={inputStyle} /></ConfigField>
        <ConfigField label="Umbral de error aceptable"><input defaultValue="5.0 %" style={inputStyle} /></ConfigField>
      </Panel>
    </div>
  );
}

/* ---------------------------------------------------------------
   APP SHELL
----------------------------------------------------------------*/

export default function LiquidFlowApp() {
  const [nav, setNav] = useState("nueva");
  const connected = true;

  return (
    <div style={{
      display: "flex", minHeight: 640, background: COLORS.bg, color: COLORS.text,
      fontFamily: FONT_DISPLAY, borderRadius: 12, overflow: "hidden", border: `1px solid ${COLORS.border}`,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        input:focus { outline: 1px solid ${COLORS.accent}; }
        select:focus { outline: 1px solid ${COLORS.accent}; }
      `}</style>

      {/* SIDEBAR */}
      <div style={{
        width: 232, background: SIDEBAR_BG, borderRight: `1px solid ${SIDEBAR_BORDER}`,
        display: "flex", flexDirection: "column", padding: "20px 14px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 28 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 7, background: COLORS.accentDim,
            display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${CHIP_GREEN_BORDER}`,
          }}>
            <Droplets size={16} color={COLORS.accent} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: 0.3, color: SIDEBAR_TEXT }}>LiquidFlow</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 9, color: SIDEBAR_SUB, letterSpacing: 0.5 }}>SISTEMA DE DOSIFICACIÓN</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setNav(item.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 11, padding: "10px 12px", borderRadius: 7,
                  border: "none", cursor: "pointer", textAlign: "left",
                  background: active ? COLORS.accentDim : "transparent",
                  color: active ? COLORS.accent : SIDEBAR_SUB,
                  fontFamily: FONT_DISPLAY, fontSize: 13, fontWeight: active ? 600 : 500,
                }}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div style={{
          marginTop: 12, padding: "11px 12px", borderRadius: 8,
          background: connected ? COLORS.accentDim : CHIP_RED_BG,
          border: `1px solid ${connected ? CHIP_GREEN_BORDER : CHIP_RED_BORDER}`,
          display: "flex", alignItems: "center", gap: 9,
        }}>
          {connected ? <Wifi size={15} color={COLORS.accent} /> : <WifiOff size={15} color={COLORS.danger} />}
          <div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 700, color: connected ? COLORS.accent : COLORS.danger }}>
              {connected ? "Arduino conectado" : "Arduino desconectado"}
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 9.5, color: COLORS.sub2 }}>COM4 · 9600 baud</div>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ flex: 1, padding: "22px 26px", overflow: "auto" }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 11, color: COLORS.sub2, letterSpacing: 1, textTransform: "uppercase" }}>
            LiquidFlow / {NAV_ITEMS.find((n) => n.id === nav)?.label}
          </div>
        </div>

        {nav === "dashboard" && <Dashboard onGoNueva={() => setNav("nueva")} />}
        {nav === "nueva" && <NuevaDosificacion />}
        {nav === "historial" && <Historial />}
        {nav === "graficas" && <Graficas />}
        {nav === "calibracion" && <Calibracion />}
        {nav === "config" && <Configuracion />}
      </div>
    </div>
  );
}