import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X, MapPin, Droplets, Wind, CheckCircle, Clock, AlertTriangle,
  RotateCcw, Layers, Activity, BarChart2, TrendingUp, TrendingDown, Minus,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar, Cell,
} from "recharts";
import { getDeviceStatus, deviceAvgSaturation, deviceTotalFlow } from "../App";

const STATUS_CFG = {
  temiz:  { label: "Temiz",           color: "#16a34a", bg: "#dcfce7", icon: CheckCircle },
  izle:   { label: "İzle",            color: "#d97706", bg: "#fef9c3", icon: Clock },
  uyari:  { label: "Uyarı",           color: "#ea580c", bg: "#ffedd5", icon: AlertTriangle },
  kritik: { label: "Değişim Gerekli", color: "#dc2626", bg: "#fee2e2", icon: AlertTriangle },
};

/* ---------- mock time-series generator ---------- */
function generateDeviceHistory(deviceId, basePollution, baseSat) {
  const seed = deviceId * 17;
  return Array.from({ length: 13 }, (_, i) => {
    const noise = (((seed * (i + 3)) % 41) - 20);
    const satNoise = (((seed * (i + 7)) % 19) - 9);
    const hour = 6 + i;
    return {
      time: `${String(hour).padStart(2, "0")}:00`,
      kirlilik: Math.max(5, Math.round(basePollution + noise + i * 2)),
      doluluk: Math.min(99, Math.max(1, Math.round(baseSat + satNoise + i * 0.4))),
    };
  });
}

/* ---------- filter bar card ---------- */
function FilterCard({ filter, index }) {
  const status = getDeviceStatus(filter.saturation);
  const cfg = STATUS_CFG[status];
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 + index * 0.04, duration: 0.3 }}
      className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center">
            <Layers size={13} className="text-gray-400" />
          </div>
          <span className="text-sm text-gray-800" style={{ fontWeight: 600 }}>Filtre {filter.id}</span>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
          style={{ background: cfg.bg, color: cfg.color, fontWeight: 600 }}>
          <Icon size={10} />{cfg.label}
        </span>
      </div>

      {/* Saturation */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-gray-400">Yağ doygunluğu</span>
          <span style={{ fontWeight: 700, color: cfg.color }}>{filter.saturation.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%</span>
        </div>
        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: cfg.color }}
            initial={{ width: 0 }}
            animate={{ width: `${filter.saturation}%` }}
            transition={{ delay: 0.1 + index * 0.04, duration: 0.7, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Flow */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-gray-400">
          <Wind size={11} className="text-violet-400" />
          Debi
        </div>
        <span className="text-gray-700" style={{ fontWeight: 600 }}>{filter.flowRate.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} L/dk</span>
      </div>

      {status === "kritik" && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          className="mt-2.5 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5"
          style={{ fontWeight: 500 }}>
          <RotateCcw size={11} />Değiştirilmeli
        </motion.div>
      )}
    </motion.div>
  );
}

/* ---------- custom tooltip ---------- */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-3 py-2.5 text-xs space-y-1 min-w-[130px]">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-gray-500">{p.name === "kirlilik" ? "Kirlilik" : "Doluluk"}</span>
          </div>
          <span style={{ fontWeight: 700, color: p.color }}>
            {p.name === "kirlilik" ? `${p.value} ppm` : `${p.value.toFixed(2)}%`}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- main component ---------- */
export function DeviceDetailDrawer({ device, onClose }) {
  const [tab, setTab] = useState("overview");

  if (!device) return null;

  const avgSat = deviceAvgSaturation(device);
  const totalFlow = deviceTotalFlow(device);
  const criticalCount = device.filters.filter((f) => getDeviceStatus(f.saturation) === "kritik").length;
  const overallStatus = getDeviceStatus(avgSat);
  const overallCfg = STATUS_CFG[overallStatus];
  const StatusIcon = overallCfg.icon;

  const history = generateDeviceHistory(device.id, device.pollutionPpm, avgSat);

  const TrendIcon = device.trend === "up" ? TrendingUp : device.trend === "down" ? TrendingDown : Minus;
  const trendColor = device.trend === "up" ? "#ef4444" : device.trend === "down" ? "#22c55e" : "#9ca3af";
  const trendLabel = device.trend === "up" ? "Artıyor" : device.trend === "down" ? "Azalıyor" : "Stabil";

  return (
    <AnimatePresence>
      {device && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 z-40 backdrop-blur-[2px]"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-2xl bg-white z-50 flex flex-col shadow-2xl"
          >
            {/* ── Header ── */}
            <div className="px-6 py-4 border-b border-gray-100 bg-white">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <h2 className="text-gray-900" style={{ fontWeight: 700 }}>{device.name}</h2>
                    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full"
                      style={{ background: overallCfg.bg, color: overallCfg.color, fontWeight: 600 }}>
                      <StatusIcon size={11} />{overallCfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-gray-400" />
                    <span className="text-sm text-gray-400">{device.location}</span>
                    <span className="text-gray-200 mx-1">•</span>
                    <span className="text-xs text-gray-400">{device.lastUpdated}</span>
                  </div>
                </div>
                <button onClick={onClose}
                  className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 transition-colors shrink-0 mt-0.5">
                  <X size={17} />
                </button>
              </div>

              {/* Metric strip */}
              <div className="mt-4 grid grid-cols-4 gap-3">
                {[
                  { icon: Droplets, label: "Kirlilik", value: `${device.pollutionPpm}`, unit: "ppm", color: "#0ea5e9", bg: "bg-sky-50" },
                  { icon: Wind,     label: "Toplam Debi", value: `${totalFlow.toFixed(2)}`, unit: "L/dk", color: "#8b5cf6", bg: "bg-violet-50" },
                  { icon: Layers,   label: "Filtreler",   value: `${device.filters.length}`, unit: "adet", color: "#f59e0b", bg: "bg-amber-50" },
                  { icon: TrendIcon,label: "Trend",       value: trendLabel, unit: "", color: trendColor, bg: "bg-gray-50" },
                ].map(({ icon: Icon, label, value, unit, color, bg }) => (
                  <div key={label} className={`${bg} rounded-xl px-3 py-2.5`}>
                    <div className="flex items-center gap-1.5 mb-1">
                      <Icon size={13} style={{ color }} />
                      <span className="text-xs text-gray-400">{label}</span>
                    </div>
                    <p className="text-gray-900" style={{ fontWeight: 700 }}>
                      {value}{unit && <span className="text-xs text-gray-400 ml-1" style={{ fontWeight: 400 }}>{unit}</span>}
                    </p>
                  </div>
                ))}
              </div>

              {/* Tabs */}
              <div className="mt-4 flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
                {([
                  { id: "overview", label: "Genel Bakış", icon: Activity },
                  { id: "filters",  label: `Filtreler (${device.filters.length})`, icon: BarChart2 },
                ]).map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setTab(id)}
                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm transition-all ${tab === id ? "bg-white shadow-sm text-gray-900" : "text-gray-400 hover:text-gray-600"}`}
                    style={{ fontWeight: tab === id ? 600 : 400 }}>
                    <Icon size={14} />{label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Body ── */}
            <div className="flex-1 overflow-y-auto bg-gray-50">
              <AnimatePresence mode="wait">

                {/* ── OVERVIEW TAB ── */}
                {tab === "overview" && (
                  <motion.div key="overview"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="px-6 py-5 space-y-5">

                    {/* Critical banner */}
                    {criticalCount > 0 && (
                      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                        <AlertTriangle size={16} className="text-red-500 shrink-0" />
                        <p className="text-sm text-red-700" style={{ fontWeight: 500 }}>
                          {criticalCount} filtre değişim gerektiriyor
                        </p>
                      </motion.div>
                    )}

                    {/* Pollution + saturation trend chart */}
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-gray-900" style={{ fontWeight: 600 }}>Kirlilik & Filtre Doluluk Trendi</h3>
                          <p className="text-xs text-gray-400 mt-0.5">Son 12 saatlik ölçümler</p>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap justify-end">
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <div className="w-2 h-2 rounded-full bg-sky-500" />Kirlilik (ppm)
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <div className="w-2 h-2 rounded-full bg-orange-400" />Doluluk %
                          </div>
                        </div>
                      </div>
                      <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                          <defs>
                            <linearGradient id={`kg-${device.id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.18} />
                              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id={`sg-${device.id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f97316" stopOpacity={0.15} />
                              <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                          <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                          <Tooltip content={<ChartTooltip />} />
                          <ReferenceLine y={150} stroke="#ef4444" strokeDasharray="4 3" strokeWidth={1.5}
                            label={{ value: "150 ppm", position: "right", fontSize: 10, fill: "#ef4444" }} />
                          <Area type="monotone" dataKey="kirlilik"
                            stroke="#0ea5e9" strokeWidth={2.5} fill={`url(#kg-${device.id})`}
                            dot={false} activeDot={{ r: 5, fill: "#0ea5e9" }} isAnimationActive={false} />
                          <Area type="monotone" dataKey="doluluk"
                            stroke="#f97316" strokeWidth={2} fill={`url(#sg-${device.id})`}
                            dot={false} activeDot={{ r: 4, fill: "#f97316" }} isAnimationActive={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Per-filter saturation bar chart */}
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-gray-900" style={{ fontWeight: 600 }}>Filtre Doygunluk Karşılaştırması</h3>
                          <p className="text-xs text-gray-400 mt-0.5">Her filtrenin anlık doluluk oranı</p>
                        </div>
                        <div className="text-xs text-gray-400">
                          Ort. <span className="text-gray-700" style={{ fontWeight: 600 }}>{avgSat.toFixed(2)}%</span>
                        </div>
                      </div>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart
                          data={device.filters.map((f) => ({ name: `F${f.id}`, doluluk: f.saturation, flow: f.flowRate }))}
                          margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
                          barSize={28}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                          <Tooltip
                            formatter={(v) => [`${v}%`, "Doluluk"]}
                            contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 12 }}
                          />
                          <ReferenceLine y={85} stroke="#ef4444" strokeDasharray="4 3" strokeWidth={1.5}
                            label={{ value: "Kritik", position: "right", fontSize: 10, fill: "#ef4444" }} />
                          <Bar dataKey="doluluk" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                            {device.filters.map((f) => {
                              const s = getDeviceStatus(f.saturation);
                              const c = s === "kritik" ? "#ef4444" : s === "uyari" ? "#f97316" : s === "izle" ? "#f59e0b" : "#22c55e";
                              return <Cell key={f.id} fill={c} />;
                            })}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Filteredtotal footer */}
                    <div className="bg-white rounded-2xl px-5 py-4 border border-gray-100 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center">
                          <Droplets size={15} className="text-sky-500" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Toplam Filtrelenen</p>
                          <p className="text-gray-900" style={{ fontWeight: 700 }}>{device.filteredTotal.toLocaleString("tr-TR")} m³</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Son güncelleme</p>
                        <p className="text-sm text-gray-700" style={{ fontWeight: 600 }}>{device.lastUpdated}</p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ── FILTERS TAB ── */}
                {tab === "filters" && (
                  <motion.div key="filters"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="px-6 py-5">

                    {criticalCount > 0 && (
                      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                        className="mb-4 flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                        <AlertTriangle size={16} className="text-red-500 shrink-0" />
                        <p className="text-sm text-red-700" style={{ fontWeight: 500 }}>
                          {criticalCount} filtre değişim gerektiriyor
                        </p>
                      </motion.div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {device.filters.map((filter, i) => (
                        <FilterCard key={filter.id} filter={filter} index={i} />
                      ))}
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
