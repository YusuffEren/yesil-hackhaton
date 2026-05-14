import { useState, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Droplets, AlertTriangle, RefreshCw, BarChart3, Settings, Search, Map, LayoutGrid, X, Bell } from "lucide-react";
import { DeviceCard } from "./components/DeviceCard";
import { PollutionChart } from "./components/PollutionChart";
import { StatCard } from "./components/StatCard";
import { MapView } from "./components/MapView";
import { MapFilters } from "./components/MapFilters";
import { AddDeviceModal } from "./components/AddDeviceModal";
import { DraggableDeviceButton } from "./components/DraggableDeviceButton";
import { DeviceDetailDrawer } from "./components/DeviceDetailDrawer";
import { DeviceListPanel } from "./components/DeviceListPanel";

// ─── Station Metadata with Manisa coordinates ───
let stationMeta = {
  'MAN-01': { name: 'Manisa KF-01', location: 'Organize Sanayi Bölgesi, Manisa', lat: 38.6370, lng: 27.4280, filter_count: 6 },
  'MAN-02': { name: 'Manisa LF-02', location: 'Merkez Sanayi Sitesi, Manisa',   lat: 38.6120, lng: 27.3950, filter_count: 4 },
  'MAN-03': { name: 'Manisa SF-03', location: 'Turgutlu Sanayi, Manisa',         lat: 38.5000, lng: 27.7100, filter_count: 8 },
  'MAN-04': { name: 'Manisa KF-04', location: 'Akhisar OSB, Manisa',             lat: 38.9200, lng: 27.8400, filter_count: 3 },
  'MAN-05': { name: 'Manisa PKF-05', location: 'Salihli Sanayi Bölgesi, Manisa', lat: 38.4800, lng: 28.1400, filter_count: 5 },
  'MAN-06': { name: 'Manisa SF-06', location: 'Soma Termik, Manisa',             lat: 39.1850, lng: 27.6100, filter_count: 4 },
  'MAN-07': { name: 'Manisa KF-07', location: 'Kırkağaç OSB, Manisa',            lat: 39.1100, lng: 27.6700, filter_count: 6 },
  'MAN-08': { name: 'Manisa LF-08', location: 'Alaşehir Sanayi, Manisa',         lat: 38.3500, lng: 28.5200, filter_count: 6 },
  'MAN-09': { name: 'Manisa SF-09', location: 'Demirci OSB, Manisa',             lat: 39.0400, lng: 28.6600, filter_count: 4 },
  'MAN-10': { name: 'Manisa PKF-10', location: 'Gördes Sanayi, Manisa',          lat: 38.9300, lng: 28.2900, filter_count: 6 },
};

// Computed helpers
export function deviceAvgSaturation(device) {
  if (!device.filters.length) return 0;
  return device.filters.reduce((s, f) => s + f.saturation, 0) / device.filters.length;
}
export function deviceTotalFlow(device) {
  return device.filters.reduce((s, f) => s + f.flowRate, 0);
}

export function getDeviceStatus(saturation) {
  if (saturation < 40) return "temiz";
  if (saturation < 65) return "izle";
  if (saturation < 85) return "uyari";
  return "kritik";
}

const BASE_STATS = [
  { id: "critical", label: "Kritik Cihaz",  sub: "Filtre değişimi gerekli", icon: AlertTriangle, color: "#ef4444", bgColor: "bg-red-50" },
  { id: "active",   label: "Aktif Cihaz",   sub: "Tümü çevrimiçi",          icon: BarChart3,    color: "#22c55e", bgColor: "bg-green-50" },
];

const DEFAULT_FILTERS = { status: [], trend: [], saturationMin: 0 };

const deterministicRandom = (seed) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

export default function App() {
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [view, setView] = useState("dashboard");
  const [selectedId, setSelectedId] = useState(null);
  const [visibleIds, setVisibleIds] = useState([]);
  const [mapFilters, setMapFilters] = useState(DEFAULT_FILTERS);
  const [devices, setDevices] = useState([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [placementMode, setPlacementMode] = useState(false);
  const [pendingCoords, setPendingCoords] = useState(null);
  const [isDraggingButton, setIsDraggingButton] = useState(false);
  const [detailDeviceId, setDetailDeviceId] = useState(null);
  const [listPanel, setListPanel] = useState(null);
  const [history, setHistory] = useState([]);

  const fetchData = async () => {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const stRes = await fetch(`${baseUrl}/api/stations`);
      const stData = await stRes.json();
      
      const newDevices = stData.map((station, idx) => {
        const meta = stationMeta[station.station_id] || { 
          name: station.station_id, location: "Bilinmeyen Konum", 
          lat: 38.7 + (Math.random()*0.1), lng: 27.9 + (Math.random()*0.1), filter_count: 6 
        };
        
        const filterCount = meta.filter_count || 6;
        const avgOil = station.latest_oil_saturation;
        const flowPerFilter = station.latest_water_flow_rate / filterCount;
        
        // Deterministic filters so they don't jitter
        const seedBase = Array.from(station.station_id).reduce((s, c) => s + c.charCodeAt(0), 0);
        const filters = Array.from({ length: filterCount }).map((_, i) => ({
          id: i + 1,
          saturation: Math.max(0, Math.min(100, avgOil + (deterministicRandom(seedBase + i + 1) * 30 - 15))),
          flowRate: Math.max(0, flowPerFilter + (deterministicRandom(seedBase + i + 10) * (flowPerFilter * 0.4) - (flowPerFilter * 0.2)))
        }));

        return {
          id: station.station_id,
          name: meta.name,
          location: meta.location,
          filters: filters,
          pollutionPpm: Math.round(avgOil * 2.5),
          trend: avgOil > 70 ? "up" : avgOil > 40 ? "down" : "stable",
          lastUpdated: new Date(station.last_updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          filteredTotal: Math.round(station.latest_water_flow_rate * 60 * 24),
          lat: meta.lat,
          lng: meta.lng
        };
      });

      setDevices(newDevices);
      setVisibleIds(prev => prev.length === 0 ? newDevices.map(d => d.id) : prev);

      // Update history for chart
      if (newDevices.length > 0) {
        const avgPollution = Math.round(newDevices.reduce((s, d) => s + d.pollutionPpm, 0) / newDevices.length);
        const avgSat = Math.round(newDevices.reduce((s, d) => s + deviceAvgSaturation(d), 0) / newDevices.length);
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        setHistory(prev => {
          const next = [...prev, { time: timeStr, kirlilik: avgPollution, filtreSat: avgSat }];
          return next.slice(-20); // Keep last 20 points
        });
      }
    } catch (e) {
      console.error("Fetch error:", e);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setSyncing(true);
    fetchData().finally(() => setTimeout(() => setSyncing(false), 500));
  };

  const handleBoundsChange = useCallback((ids) => setVisibleIds(ids), []);
  const handleSelectLocation = useCallback((id) => setSelectedId(id), []);
  const handleMapClick = useCallback((lat, lng) => {
    if (!addModalOpen) return;
    setPendingCoords({ lat, lng });
  }, [addModalOpen]);

  const handleAddDevice = useCallback(async (deviceData) => {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const stationId = deviceData.name.replace(/\s+/g, '-').toUpperCase() + '-' + Math.floor(Math.random()*1000);
      const res = await fetch(`${baseUrl}/api/stations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          station_id: stationId,
          name: deviceData.name,
          lat: deviceData.lat,
          lng: deviceData.lng,
          filter_count: deviceData.filterCount,
          initial_oil_saturation: 0,
          initial_water_flow_rate: 0
        }),
      });
      if (res.ok) {
        stationMeta[stationId] = {
          name: deviceData.name,
          location: 'Yeni Eklenen Cihaz',
          lat: deviceData.lat,
          lng: deviceData.lng,
          filter_count: deviceData.filterCount
        };
        fetchData();
        closeAddModal();
      } else {
        const err = await res.json();
        alert('Hata: ' + err.detail);
      }
    } catch (error) {
      console.error('Add device error:', error);
      alert('Cihaz eklenemedi.');
    }
  }, []);

  const closeAddModal = () => { setAddModalOpen(false); setPlacementMode(false); setPendingCoords(null); };

  const handleDropOnMap = useCallback((lat, lng) => {
    setPendingCoords({ lat, lng });
    setAddModalOpen(true);
    setPlacementMode(true);
    setIsDraggingButton(false);
  }, []);

  const filterActive = mapFilters.status.length > 0 || mapFilters.trend.length > 0 || mapFilters.saturationMin > 0;

  const filterMatchIds = useMemo(() => {
    if (!filterActive) return null;
    return devices.filter((d) => {
      const avg = deviceAvgSaturation(d);
      const st = getDeviceStatus(avg);
      if (mapFilters.status.length > 0 && !mapFilters.status.includes(st)) return false;
      if (mapFilters.trend.length > 0 && !mapFilters.trend.includes(d.trend)) return false;
      if (avg < mapFilters.saturationMin) return false;
      return true;
    }).map((d) => d.id);
  }, [mapFilters, filterActive, devices]);

  const textFiltered = devices.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.location.toLowerCase().includes(search.toLowerCase())
  );

  const mapFilteredDevices = view === "map"
    ? devices.filter((d) => visibleIds.includes(d.id) && (filterMatchIds === null || filterMatchIds.includes(d.id)))
    : textFiltered;

  const selectedDevice = selectedId != null ? devices.find((d) => d.id === selectedId) : null;

  const mapLocations = devices.map((d) => ({
    id: d.id,
    name: d.name,
    address: d.location,
    capacity: 100,
    current: deviceAvgSaturation(d),
    lat: d.lat,
    lng: d.lng,
  }));

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 w-16 bg-white border-r border-gray-100 flex flex-col items-center py-6 gap-6 z-20 hidden md:flex">
        <div className="w-8 h-8 bg-sky-600 rounded-xl flex items-center justify-center">
          <Droplets size={16} className="text-white" />
        </div>
        <div className="flex flex-col gap-4 mt-4">
          {[{ icon: BarChart3, id: "dashboard" }, { icon: Map, id: "map" }].map(({ icon: Icon, id }) => (
            <button key={id} onClick={() => setView(id)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${view === id ? "bg-sky-100 text-sky-600" : "text-gray-400 hover:bg-gray-50"}`}>
              <Icon size={18} />
            </button>
          ))}
          <button className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-50 transition-colors"><Bell size={18} /></button>
        </div>
        <button className="mt-auto w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-50 transition-colors"><Settings size={18} /></button>
      </aside>

      <main className="md:pl-16">
        <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="md:hidden w-8 h-8 bg-sky-600 rounded-xl flex items-center justify-center">
                <Droplets size={16} className="text-white" />
              </div>
              <div>
                <h1 className="text-gray-900" style={{ lineHeight: 1.2 }}>Su Arıtma Filtre Takip Sistemi</h1>
                <p className="text-xs text-gray-400 hidden sm:block">Sanayi Suyu Petrol Filtrasyonu</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center bg-gray-100 rounded-xl p-1 gap-1">
                <button onClick={() => setView("dashboard")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${view === "dashboard" ? "bg-white shadow-sm text-gray-900" : "text-gray-400 hover:text-gray-600"}`}>
                  <LayoutGrid size={14} /><span>Dashboard</span>
                </button>
                <button onClick={() => setView("map")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${view === "map" ? "bg-white shadow-sm text-gray-900" : "text-gray-400 hover:text-gray-600"}`}>
                  <Map size={14} /><span>Harita</span>
                </button>
              </div>
              {view === "dashboard" && (
                <div className="relative hidden sm:block">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input type="text" placeholder="Cihaz ara..." value={search} onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-400 transition-all w-48" />
                </div>
              )}
              <button onClick={handleRefresh}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-gray-200">
                <RefreshCw size={14} className={syncing ? "animate-spin text-sky-500" : ""} />
                <span className="hidden sm:inline">Yenile</span>
              </button>
              <div className="flex items-center gap-2 bg-green-50 border border-green-100 text-green-700 text-xs px-3 py-2 rounded-xl">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
                Canlı
              </div>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {view === "dashboard" ? (
            <motion.div key="dashboard" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}
              className="max-w-6xl mx-auto px-6 py-8 space-y-8">
              {(() => {
                const criticalDevices = devices.filter((d) => getDeviceStatus(deviceAvgSaturation(d)) === "kritik");
                const activeDevices = devices;
                const stats = [
                  { ...BASE_STATS[0], value: String(criticalDevices.length) },
                  { ...BASE_STATS[1], value: String(activeDevices.length) },
                ];
                return (
                  <div className="grid grid-cols-2 gap-4">
                    {stats.map((stat, i) => (
                      <StatCard key={stat.id} {...stat} index={i} onClick={() => setListPanel(stat.id)} />
                    ))}
                  </div>
                );
              })()}
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5 }}>
                <PollutionChart data={history} />
              </motion.div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-gray-900" style={{ fontWeight: 600 }}>Filtrasyon Cihazları</h2>
                  <span className="text-sm text-gray-400">{textFiltered.length} cihaz</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {textFiltered.map((device, i) => (
                    <DeviceCard key={device.id} device={device} index={i} onClick={() => setDetailDeviceId(device.id)} />
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
              className="flex flex-col lg:flex-row h-[calc(100vh-73px)]">
              {/* Map */}
              <div className="relative flex-1 lg:flex-[1.6]">
                <MapFilters filters={mapFilters} onChange={setMapFilters}
                  totalCount={devices.length}
                  matchCount={filterMatchIds === null ? devices.length : filterMatchIds.length} />

                <AnimatePresence>
                  {isDraggingButton && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                      className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-sky-600 text-white text-xs px-4 py-2 rounded-full shadow-lg pointer-events-none flex items-center gap-2">
                      <Map size={13} />
                      Cihazı yerleştirmek istediğiniz konuma bırakın
                    </motion.div>
                  )}
                  {placementMode && !isDraggingButton && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                      className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-sky-600 text-white text-xs px-4 py-2 rounded-full shadow-lg pointer-events-none flex items-center gap-2">
                      <Map size={13} />
                      {pendingCoords ? "Konum seçildi — formu doldurun" : "Haritaya tıklayarak konum seçin"}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="absolute bottom-4 left-3 z-10 bg-white shadow-sm border border-gray-100 rounded-xl px-3 py-2 flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span className="text-gray-500">Eşleşen:</span>
                  <span className="text-gray-900" style={{ fontWeight: 600 }}>{mapFilteredDevices.length} cihaz</span>
                  {filterActive && (
                    <button onClick={() => setMapFilters(DEFAULT_FILTERS)}
                      className="ml-1 text-xs text-sky-600 hover:text-sky-800 transition-colors" style={{ fontWeight: 500 }}>
                      Temizle
                    </button>
                  )}
                </div>

                <MapView
                  locations={mapLocations}
                  filteredIds={filterMatchIds}
                  selectedId={selectedId}
                  placementMode={placementMode}
                  pendingCoords={pendingCoords}
                  isDragTarget={isDraggingButton}
                  onSelectLocation={handleSelectLocation}
                  onBoundsChange={handleBoundsChange}
                  onMapClick={handleMapClick}
                  onDropCoords={handleDropOnMap}
                />

                <AddDeviceModal
                  open={addModalOpen}
                  pendingCoords={pendingCoords}
                  onPickCoords={() => {}}
                  onSubmit={handleAddDevice}
                  onClose={closeAddModal}
                />
              </div>

              {/* Side panel */}
              <div className="lg:w-80 xl:w-96 flex flex-col bg-gray-50 border-t lg:border-t-0 lg:border-l border-gray-100 overflow-hidden">
                {/* Draggable add button */}
                <div className="px-4 pt-4 pb-4 border-b border-gray-100 bg-white">
                  <DraggableDeviceButton
                    onDragStart={() => setIsDraggingButton(true)}
                    onDragEnd={() => setIsDraggingButton(false)}
                  />
                </div>
                <div className="px-4 pt-3 pb-3 border-b border-gray-100 bg-white">
                  <div className="flex items-center justify-between">
                    <h2 style={{ fontWeight: 600 }}>Cihazlar</h2>
                    <div className="flex items-center gap-1.5">
                      {filterActive && <span className="text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full" style={{ fontWeight: 500 }}>Filtreli</span>}
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{mapFilteredDevices.length} cihaz</span>
                    </div>
                  </div>
                  {(visibleIds.length < devices.length || filterActive) && (
                    <p className="text-xs text-sky-600 mt-1">
                      {filterActive ? "Filtre aktif — eşleşmeyenler haritada soluk görünür" : "Haritayı kaydırarak daha fazla cihaz görün"}
                    </p>
                  )}
                </div>

                {/* Selected device detail */}
                <AnimatePresence>
                  {selectedDevice && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                      <div className="mx-4 mt-4 bg-sky-50 border border-sky-100 rounded-xl p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="text-xs text-sky-500 mb-0.5" style={{ fontWeight: 500 }}>Seçili Cihaz</p>
                            <p className="text-gray-900" style={{ fontWeight: 600 }}>{selectedDevice.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{selectedDevice.location}</p>
                          </div>
                          <button onClick={() => setSelectedId(null)} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={16} /></button>
                        </div>
                        {(() => {
                          const avg = deviceAvgSaturation(selectedDevice);
                          const total = deviceTotalFlow(selectedDevice);
                          const barColor = avg > 85 ? "#ef4444" : avg > 65 ? "#f97316" : "#22c55e";
                          return (
                            <div className="space-y-2">
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-500">Ort. Doygunluk</span>
                                <span style={{ fontWeight: 600, color: barColor }}>{avg.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%</span>
                              </div>
                              <div className="h-1.5 bg-sky-100 rounded-full overflow-hidden">
                                <motion.div className="h-full rounded-full" style={{ background: barColor }}
                                  initial={{ width: 0 }} animate={{ width: `${avg}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
                              </div>
                              <div className="flex justify-between text-xs pt-1">
                                <span className="text-gray-500">Kirlilik: <span style={{ fontWeight: 600 }}>{selectedDevice.pollutionPpm} ppm</span></span>
                                <span className="text-gray-500">Toplam debi: <span style={{ fontWeight: 600 }}>{total.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} L/dk</span></span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Device list */}
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                  <AnimatePresence mode="popLayout">
                    {mapFilteredDevices.length === 0 ? (
                      <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12 text-gray-400">
                        <Droplets size={28} className="mx-auto mb-2 opacity-40" />
                        <p className="text-sm">Bu alanda cihaz yok</p>
                        <p className="text-xs mt-1">Haritayı kaydırın</p>
                      </motion.div>
                    ) : (
                      mapFilteredDevices.map((device) => {
                        const isSelected = selectedId === device.id;
                        const avg = deviceAvgSaturation(device);
                        const statusColor = avg < 40 ? "bg-green-500" : avg < 65 ? "bg-amber-500" : avg < 85 ? "bg-orange-500" : "bg-red-500";
                        const statusLabel = avg < 40 ? "Temiz" : avg < 65 ? "İzle" : avg < 85 ? "Uyarı" : "Kritik";
                        const criticalCount = device.filters.filter(f => f.saturation >= 85).length;

                        return (
                          <motion.button key={device.id} layout
                            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.2 }}
                            onClick={() => { setSelectedId(isSelected ? null : device.id); setDetailDeviceId(device.id); }}
                            className={`w-full text-left bg-white rounded-xl p-4 border transition-all ${isSelected ? "border-sky-300 shadow-md shadow-sky-100 ring-1 ring-sky-200" : "border-gray-100 hover:border-gray-200 hover:shadow-sm"}`}>
                            <div className="flex items-start gap-3">
                              <div className={`mt-0.5 shrink-0 w-2.5 h-2.5 rounded-full ${statusColor}`} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="text-sm text-gray-900 truncate" style={{ fontWeight: 500 }}>{device.name}</p>
                                  <span className={`text-xs px-1.5 py-0.5 rounded-md ml-1 shrink-0 ${statusColor.replace("bg-", "bg-").replace("500", "100")} ${statusColor.replace("bg-", "text-").replace("500", "700")}`} style={{ fontWeight: 500 }}>{statusLabel}</span>
                                </div>
                                <p className="text-xs text-gray-400 truncate mt-0.5">{device.location}</p>
                                <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                                  <span>Ort. doygunluk: <span className="text-gray-700" style={{ fontWeight: 500 }}>{avg.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%</span></span>
                                  <span>{device.filters.length} filtre{criticalCount > 0 && <span className="text-red-500 ml-1">• {criticalCount} kritik</span>}</span>
                                </div>
                                <div className="mt-1.5 h-1 bg-gray-100 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${statusColor}`} style={{ width: `${avg}%` }} />
                                </div>
                              </div>
                            </div>
                          </motion.button>
                        );
                      })
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <DeviceDetailDrawer
        device={devices.find((d) => d.id === detailDeviceId) ?? null}
        onClose={() => setDetailDeviceId(null)}
      />

      <DeviceListPanel
        open={listPanel === "critical"}
        variant="critical"
        title="Kritik Cihazlar"
        subtitle="Filtre değişimi gerektiren cihazlar"
        devices={devices.filter((d) => getDeviceStatus(deviceAvgSaturation(d)) === "kritik")}
        onClose={() => setListPanel(null)}
        onDeviceClick={(id) => { setListPanel(null); setDetailDeviceId(id); }}
      />

      <DeviceListPanel
        open={listPanel === "active"}
        variant="active"
        title="Aktif Cihazlar"
        subtitle="Şu an çevrimiçi olan tüm cihazlar"
        devices={devices}
        onClose={() => setListPanel(null)}
        onDeviceClick={(id) => { setListPanel(null); setDetailDeviceId(id); }}
      />
    </div>
  );
}
