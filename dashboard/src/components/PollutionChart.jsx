import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

export function PollutionChart({ data = [] }) {
  const chartData = data.length > 0 ? data : [
    { time: "06:00", kirlilik: 38,  filtreSat: 22 },
    { time: "07:00", kirlilik: 62,  filtreSat: 28 },
    { time: "08:00", kirlilik: 95,  filtreSat: 35 },
    { time: "09:00", kirlilik: 148, filtreSat: 42 },
    { time: "10:00", kirlilik: 187, filtreSat: 51 },
    { time: "11:00", kirlilik: 224, filtreSat: 59 },
    { time: "12:00", kirlilik: 312, filtreSat: 68 },
    { time: "13:00", kirlilik: 278, filtreSat: 74 },
    { time: "14:00", kirlilik: 241, filtreSat: 79 },
    { time: "15:00", kirlilik: 195, filtreSat: 83 },
    { time: "16:00", kirlilik: 162, filtreSat: 86 },
    { time: "17:00", kirlilik: 134, filtreSat: 89 },
    { time: "18:00", kirlilik: 108, filtreSat: 91 },
  ];

  const SAFE_LIMIT = 150; // ppm eşiği

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 style={{ fontWeight: 600 }}>Günlük Kirlilik & Filtre Doluluk Trendi</h2>
          <p className="text-sm text-gray-400 mt-0.5">Ortalama petrol konsantrasyonu (ppm) — bugün</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap justify-end">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <div className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            Kirlilik (ppm)
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <div className="w-2.5 h-2.5 rounded-full bg-orange-400" />
            Filtre doluluk %
          </div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart key="pollution-chart" data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -10 }}>
          <defs>
            <linearGradient id="pollutionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="saturationGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f97316" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis key="xaxis" dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
          <YAxis key="yaxis" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
          <Tooltip
            key="tooltip"
            contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 12 }}
            formatter={(value, name) =>
              name === "kirlilik" ? [`${value} ppm`, "Kirlilik"] : [`${value}%`, "Filtre Doluluk"]
            }
          />
          <ReferenceLine key="refline" y={SAFE_LIMIT} stroke="#ef4444" strokeDasharray="4 3" strokeWidth={1.5}
            label={{ value: "Limit 150 ppm", position: "right", fontSize: 10, fill: "#ef4444" }} />
          <Area key="area-kirlilik" type="monotone" dataKey="kirlilik"
            stroke="#0ea5e9" strokeWidth={2.5} fill="url(#pollutionGrad)"
            dot={false} activeDot={{ r: 5, fill: "#0ea5e9" }} isAnimationActive={false} />
          <Area key="area-sat" type="monotone" dataKey="filtreSat"
            stroke="#f97316" strokeWidth={2} fill="url(#saturationGrad)"
            dot={false} activeDot={{ r: 4, fill: "#f97316" }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
