import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { SlidersHorizontal, X, ChevronDown, TrendingUp, TrendingDown, Minus } from "lucide-react";

const STATUS_OPTIONS = [
  { id: "temiz",  label: "Temiz",           color: "#16a34a", bg: "bg-green-50",  border: "border-green-200" },
  { id: "izle",   label: "İzle",            color: "#d97706", bg: "bg-amber-50",  border: "border-amber-200" },
  { id: "uyari",  label: "Uyarı",           color: "#ea580c", bg: "bg-orange-50", border: "border-orange-200" },
  { id: "kritik", label: "Kritik",          color: "#dc2626", bg: "bg-red-50",    border: "border-red-200" },
];

const TREND_OPTIONS = [
  { id: "up",     label: "Artıyor",  icon: TrendingUp },
  { id: "down",   label: "Azalıyor", icon: TrendingDown },
  { id: "stable", label: "Stabil",   icon: Minus },
];

function toggle(arr, val) {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

const DEFAULT_FILTERS = { status: [], trend: [], saturationMin: 0 };

export function MapFilters({ filters, onChange, totalCount, matchCount }) {
  const [open, setOpen] = useState(false);

  const activeCount = filters.status.length + filters.trend.length + (filters.saturationMin > 0 ? 1 : 0);

  return (
    <div className="absolute top-3 right-3 z-20 flex flex-col gap-2 items-end">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm shadow-sm border transition-all ${
          activeCount > 0 ? "bg-sky-600 text-white border-sky-600" : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
        }`}
        style={{ fontWeight: 500 }}
      >
        <SlidersHorizontal size={15} />
        Filtrele
        {activeCount > 0 && (
          <span className="bg-white/25 rounded-full px-1.5 text-xs" style={{ fontWeight: 700 }}>{activeCount}</span>
        )}
        <ChevronDown size={14} className="transition-transform" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4 w-64 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-900" style={{ fontWeight: 600 }}>Filtreler</span>
              <div className="flex items-center gap-2">
                {activeCount > 0 && (
                  <button onClick={() => onChange(DEFAULT_FILTERS)} className="text-xs text-sky-600 hover:text-sky-700 transition-colors" style={{ fontWeight: 500 }}>
                    Temizle
                  </button>
                )}
                <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={15} /></button>
              </div>
            </div>

            <p className="text-xs text-gray-400 -mt-2">{matchCount} / {totalCount} cihaz eşleşiyor</p>

            {/* Status filter */}
            <div>
              <p className="text-xs text-gray-500 mb-2" style={{ fontWeight: 500 }}>Filtre Durumu</p>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const active = filters.status.includes(opt.id);
                  return (
                    <button key={opt.id}
                      onClick={() => onChange({ ...filters, status: toggle(filters.status, opt.id) })}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all ${active ? `${opt.bg} ${opt.border}` : "bg-gray-50 border-gray-100 hover:bg-gray-100"}`}
                      style={{ fontWeight: active ? 600 : 400, color: active ? opt.color : "#6b7280" }}>
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: opt.color, opacity: active ? 1 : 0.4 }} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Trend filter */}
            <div>
              <p className="text-xs text-gray-500 mb-2" style={{ fontWeight: 500 }}>Kirlilik Trendi</p>
              <div className="flex gap-1.5">
                {TREND_OPTIONS.map((opt) => {
                  const active = filters.trend.includes(opt.id);
                  const Icon = opt.icon;
                  return (
                    <button key={opt.id}
                      onClick={() => onChange({ ...filters, trend: toggle(filters.trend, opt.id) })}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs border transition-all ${active ? "bg-sky-50 border-sky-200 text-sky-700" : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"}`}
                      style={{ fontWeight: active ? 600 : 400 }}>
                      <Icon size={13} />{opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Saturation min slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-500" style={{ fontWeight: 500 }}>Min. Filtre Doluluk</p>
                <span className="text-xs text-sky-600" style={{ fontWeight: 600 }}>%{filters.saturationMin}+</span>
              </div>
              <input
                type="range" min={0} max={90} step={10}
                value={filters.saturationMin}
                onChange={(e) => onChange({ ...filters, saturationMin: Number(e.target.value) })}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-sky-600"
                style={{ background: `linear-gradient(to right, #0284c7 ${filters.saturationMin / 90 * 100}%, #e5e7eb ${filters.saturationMin / 90 * 100}%)` }}
              />
              <div className="flex justify-between text-xs text-gray-300 mt-1"><span>%0</span><span>%90</span></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
