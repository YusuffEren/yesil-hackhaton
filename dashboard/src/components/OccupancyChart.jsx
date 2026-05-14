import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const data = [
  { time: "08:00", doluluk: 12 },
  { time: "09:00", doluluk: 28 },
  { time: "10:00", doluluk: 45 },
  { time: "11:00", doluluk: 67 },
  { time: "12:00", doluluk: 82 },
  { time: "13:00", doluluk: 91 },
  { time: "14:00", doluluk: 78 },
  { time: "15:00", doluluk: 65 },
  { time: "16:00", doluluk: 55 },
  { time: "17:00", doluluk: 70 },
  { time: "18:00", doluluk: 85 },
  { time: "19:00", doluluk: 72 },
  { time: "20:00", doluluk: 48 },
  { time: "21:00", doluluk: 30 },
];

export function OccupancyChart() {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 style={{ fontWeight: 600 }}>Günlük Doluluk Trendi</h2>
          <p className="text-sm text-gray-400 mt-0.5">Tüm lokasyonlar — bugün</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg">
          <div className="w-2 h-2 rounded-full bg-violet-500" />
          Ortalama doluluk %
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart key="occupancy-area-chart" data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="occupancyChartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis key="xaxis" dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
          <YAxis key="yaxis" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
          <Tooltip
            key="tooltip"
            contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 12 }}
            formatter={(v) => [`${v}%`, "Doluluk"]}
          />
          <Area
            key="area-doluluk"
            type="monotone"
            dataKey="doluluk"
            stroke="#8b5cf6"
            strokeWidth={2.5}
            fill="url(#occupancyChartGradient)"
            dot={false}
            activeDot={{ r: 5, fill: "#8b5cf6" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
