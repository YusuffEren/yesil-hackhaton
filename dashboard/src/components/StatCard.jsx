import { motion } from "motion/react";

export function StatCard({ label, value, sub, icon: Icon, color, bgColor, index, onClick }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      onClick={onClick}
      className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 transition-all ${onClick ? "cursor-pointer hover:shadow-md hover:border-gray-200 active:scale-[0.98]" : ""}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{label}</p>
          <p className="mt-1 text-3xl text-gray-900" style={{ fontWeight: 700 }}>{value}</p>
          <p className="mt-1 text-xs text-gray-400">{sub}</p>
        </div>
        <div className={`p-2.5 rounded-xl ${bgColor}`}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
      {onClick && (
        <p className="mt-3 text-xs" style={{ color, fontWeight: 500 }}>Detayları gör →</p>
      )}
    </motion.div>
  );
}
