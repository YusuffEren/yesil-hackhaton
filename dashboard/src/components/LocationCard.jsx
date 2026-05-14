import { motion } from "motion/react";
import { MapPin, Users, Clock, TrendingUp, TrendingDown } from "lucide-react";
import { OccupancyGauge } from "./OccupancyGauge";

export function LocationCard({ name, address, capacity, current, trend, lastUpdated, index }) {
  const percentage = Math.round((current / capacity) * 100);

  const getStatusLabel = (pct) => {
    if (pct < 50) return { label: "Müsait", bg: "bg-green-100", text: "text-green-700" };
    if (pct < 75) return { label: "Orta Yoğun", bg: "bg-amber-100", text: "text-amber-700" };
    if (pct < 90) return { label: "Kalabalık", bg: "bg-orange-100", text: "text-orange-700" };
    return { label: "Dolu", bg: "bg-red-100", text: "text-red-700" };
  };

  const status = getStatusLabel(percentage);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-gray-900 truncate" style={{ fontWeight: 600 }}>{name}</h3>
          <div className="flex items-center gap-1 mt-1">
            <MapPin size={12} className="text-gray-400 shrink-0" />
            <span className="text-xs text-gray-400 truncate">{address}</span>
          </div>
        </div>
        <span className={`ml-2 shrink-0 text-xs px-2.5 py-1 rounded-full ${status.bg} ${status.text}`} style={{ fontWeight: 500 }}>
          {status.label}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-gray-400" />
            <span className="text-sm text-gray-600">
              <span className="text-gray-900" style={{ fontWeight: 600 }}>{current}</span>
              <span className="text-gray-400"> / {capacity} kişi</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-gray-400" />
            <span className="text-xs text-gray-400">{lastUpdated}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {trend === "up" ? (
              <TrendingUp size={14} className="text-red-400" />
            ) : trend === "down" ? (
              <TrendingDown size={14} className="text-green-400" />
            ) : (
              <div className="w-3.5 h-0.5 bg-gray-300 rounded" />
            )}
            <span className="text-xs text-gray-400">
              {trend === "up" ? "Artıyor" : trend === "down" ? "Azalıyor" : "Stabil"}
            </span>
          </div>
        </div>
        <OccupancyGauge percentage={percentage} size={100} strokeWidth={9} />
      </div>
    </motion.div>
  );
}
