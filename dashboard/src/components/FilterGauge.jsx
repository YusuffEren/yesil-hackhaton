import { motion } from "motion/react";

export function FilterGauge({ saturation, size = 120, strokeWidth = 10 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * Math.PI * 2;
  const offset = circumference - (saturation / 100) * circumference;

  const getColor = (pct) => {
    if (pct < 40) return "#22c55e";
    if (pct < 65) return "#f59e0b";
    if (pct < 85) return "#f97316";
    return "#ef4444";
  };

  const color = getColor(saturation);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={strokeWidth} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl" style={{ color, fontWeight: 700 }}>{saturation.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%</span>
        <span className="text-xs text-gray-400" style={{ marginTop: -2 }}>filtre</span>
      </div>
    </div>
  );
}
