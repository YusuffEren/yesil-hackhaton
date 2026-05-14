import { motion } from "motion/react";

export function OccupancyGauge({ percentage, size = 100, strokeWidth = 9 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  const getColor = (pct) => {
    if (pct < 50) return "#22c55e"; // Müsait (Green)
    if (pct < 75) return "#f59e0b"; // Orta Yoğun (Amber)
    if (pct < 90) return "#f97316"; // Kalabalık (Orange)
    return "#ef4444"; // Dolu (Red)
  };

  const statusColor = getColor(percentage);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90 w-full h-full">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-gray-100"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={statusColor}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: "easeOut" }}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-gray-900 leading-none">{Math.round(percentage)}%</span>
        <span className="text-[10px] text-gray-400 font-medium mt-0.5">Doluluk</span>
      </div>
    </div>
  );
}
