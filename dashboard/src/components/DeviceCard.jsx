import { motion } from "motion/react";
import { MapPin, Droplets, Wind, TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { getDeviceStatus, deviceAvgSaturation, deviceTotalFlow } from "../App";
import { FilterGauge } from "./FilterGauge";

const STATUS_CONFIG = {
  temiz:   { label: "Temiz",           bg: "bg-green-100",  text: "text-green-700",  icon: CheckCircle,  iconColor: "text-green-500" },
  izle:    { label: "İzle",            bg: "bg-amber-100",  text: "text-amber-700",  icon: Clock,        iconColor: "text-amber-500" },
  uyari:   { label: "Uyarı",           bg: "bg-orange-100", text: "text-orange-700", icon: AlertTriangle, iconColor: "text-orange-500" },
  kritik:  { label: "Filtre Değiştir", bg: "bg-red-100",    text: "text-red-700",    icon: AlertTriangle, iconColor: "text-red-500" },
};

export function DeviceCard({ device, index, onClick }) {
  const avgSat = deviceAvgSaturation(device);
  const totalFlow = deviceTotalFlow(device);
  const status = getDeviceStatus(avgSat);
  const cfg = STATUS_CONFIG[status];
  const StatusIcon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      onClick={onClick}
    className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 transition-all ${onClick ? "cursor-pointer hover:shadow-md hover:border-sky-200" : ""}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-gray-900 truncate" style={{ fontWeight: 600 }}>{device.name}</h3>
          <div className="flex items-center gap-1 mt-0.5">
            <MapPin size={11} className="text-gray-400 shrink-0" />
            <span className="text-xs text-gray-400 truncate">{device.location}</span>
          </div>
        </div>
        <span className={`ml-2 shrink-0 flex items-center gap-1 text-xs px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.text}`} style={{ fontWeight: 500 }}>
          <StatusIcon size={11} />
          {cfg.label}
        </span>
      </div>

      {/* Gauge + metrics */}
      <div className="flex items-center justify-between">
        <div className="space-y-2.5">
          {/* Pollution */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
              <Droplets size={13} className="text-sky-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">Kirlilik</p>
              <p className="text-sm text-gray-900" style={{ fontWeight: 600 }}>{device.pollutionPpm} <span className="text-gray-400" style={{ fontWeight: 400 }}>ppm</span></p>
            </div>
          </div>

          {/* Flow rate */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
              <Wind size={13} className="text-violet-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">Debi</p>
              <p className="text-sm text-gray-900" style={{ fontWeight: 600 }}>{totalFlow.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} <span className="text-gray-400" style={{ fontWeight: 400 }}>L/dk</span></p>
            </div>
          </div>

          {/* Trend */}
          <div className="flex items-center gap-1.5">
            {device.trend === "up" ? <TrendingUp size={13} className="text-red-400" /> :
             device.trend === "down" ? <TrendingDown size={13} className="text-green-400" /> :
             <Minus size={13} className="text-gray-300" />}
            <span className="text-xs text-gray-400">
              Kirlilik {device.trend === "up" ? "artıyor" : device.trend === "down" ? "azalıyor" : "stabil"}
            </span>
          </div>
        </div>

        <FilterGauge saturation={avgSat} size={100} strokeWidth={9} />
      </div>

      {/* Filtered total */}
      <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between text-xs text-gray-400">
        <span>Toplam filtrelenen</span>
        <span className="text-gray-700" style={{ fontWeight: 500 }}>{device.filteredTotal.toLocaleString("tr-TR")} m³</span>
      </div>
    </motion.div>
  );
}
