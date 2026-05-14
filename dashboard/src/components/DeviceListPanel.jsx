import { motion, AnimatePresence } from "motion/react";
import { X, AlertTriangle, CheckCircle, MapPin, Layers, Wind, Droplets } from "lucide-react";
import { getDeviceStatus, deviceAvgSaturation, deviceTotalFlow } from "../App";

const STATUS_COLORS = {
  temiz:  { bg: "bg-green-50",  text: "text-green-700",  bar: "#22c55e" },
  izle:   { bg: "bg-amber-50",  text: "text-amber-700",  bar: "#f59e0b" },
  uyari:  { bg: "bg-orange-50", text: "text-orange-700", bar: "#f97316" },
  kritik: { bg: "bg-red-50",    text: "text-red-700",    bar: "#ef4444" },
};

const STATUS_LABELS = {
  temiz: "Temiz", izle: "İzle", uyari: "Uyarı", kritik: "Kritik",
};

function DeviceRow({ device, index, onClick }) {
  const avg = deviceAvgSaturation(device);
  const totalFlow = deviceTotalFlow(device);
  const status = getDeviceStatus(avg);
  const col = STATUS_COLORS[status];
  const criticalFilters = device.filters.filter((f) => getDeviceStatus(f.saturation) === "kritik").length;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      onClick={onClick}
      className={`bg-white rounded-2xl p-4 border border-gray-100 shadow-sm ${onClick ? "cursor-pointer hover:border-sky-200 hover:shadow-md transition-all" : ""}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-gray-900 truncate" style={{ fontWeight: 600 }}>{device.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <MapPin size={11} className="text-gray-400 shrink-0" />
            <span className="text-xs text-gray-400 truncate">{device.location}</span>
          </div>
        </div>
        <span className={`ml-2 shrink-0 text-xs px-2.5 py-1 rounded-full ${col.bg} ${col.text}`} style={{ fontWeight: 600 }}>
          {STATUS_LABELS[status]}
        </span>
      </div>

      {/* Saturation bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-gray-400">Ort. doluluk</span>
          <span style={{ fontWeight: 700, color: col.bar }}>{avg.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: col.bar }}
            initial={{ width: 0 }}
            animate={{ width: `${avg}%` }}
            transition={{ delay: index * 0.05 + 0.1, duration: 0.6, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <Layers size={12} className="text-amber-400 shrink-0" />
          <span className="text-gray-400">{device.filters.length} filtre</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Droplets size={12} className="text-sky-400 shrink-0" />
          <span className="text-gray-400">{device.pollutionPpm} ppm</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Wind size={12} className="text-violet-400 shrink-0" />
          <span className="text-gray-400">{totalFlow.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} L/dk</span>
        </div>
      </div>

      {criticalFilters > 0 && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5">
          <AlertTriangle size={11} />
          <span style={{ fontWeight: 500 }}>{criticalFilters} filtre değişim gerektiriyor</span>
        </div>
      )}
    </motion.div>
  );
}

export function DeviceListPanel({ open, title, subtitle, devices, onClose, onDeviceClick, variant }) {
  const accentColor = variant === "critical" ? "text-red-600" : "text-green-600";
  const accentBg = variant === "critical" ? "bg-red-50" : "bg-green-50";
  const accentBorder = variant === "critical" ? "border-red-100" : "border-green-100";
  const Icon = variant === "critical" ? AlertTriangle : CheckCircle;
  const iconColor = variant === "critical" ? "text-red-500" : "text-green-500";

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/25 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-gray-50 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-gray-100 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <div className={`w-7 h-7 rounded-lg ${accentBg} ${accentBorder} border flex items-center justify-center`}>
                    <Icon size={14} className={iconColor} />
                  </div>
                  <h2 style={{ fontWeight: 700 }}>{title}</h2>
                </div>
                <p className="text-xs text-gray-400 ml-9">{subtitle}</p>
              </div>
              <button onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 transition-colors shrink-0">
                <X size={16} />
              </button>
            </div>

            {/* Count banner */}
            <div className={`mx-4 mt-4 flex items-center gap-2.5 ${accentBg} border ${accentBorder} rounded-xl px-4 py-3`}>
              <Icon size={15} className={iconColor} />
              <p className={`text-sm ${accentColor}`} style={{ fontWeight: 500 }}>
                {devices.length} cihaz {variant === "critical" ? "filtre değişimi gerektiriyor" : "aktif ve çevrimiçi"}
              </p>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {devices.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <CheckCircle size={32} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Cihaz bulunamadı</p>
                </div>
              ) : (
                devices.map((device, i) => (
                  <DeviceRow
                    key={device.id}
                    device={device}
                    index={i}
                    onClick={onDeviceClick ? () => onDeviceClick(device.id) : undefined}
                  />
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
