import { useState, useEffect } from 'react';
import { 
  X, MapPin, AlertTriangle, Droplet, Wind, Layers, TrendingUp, 
  TrendingDown, Minus, RefreshCw, AlertCircle
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Area, AreaChart, ReferenceLine, BarChart, Bar, Cell
} from 'recharts';

// Custom Tooltip for charts
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{
      background: 'white', border: '1px solid #e2e8f0', borderRadius: '10px',
      padding: '0.625rem 0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '0.75rem',
    }}>
      <p style={{ fontWeight: 600, marginBottom: '0.25rem', color: '#1e293b' }}>{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color, margin: '0.125rem 0' }}>
          {entry.name}: <strong>{Math.round(entry.value)}</strong>
        </p>
      ))}
    </div>
  );
};

export default function DeviceDetailPanel({ station, meta, onClose }) {
  const [activeTab, setActiveTab] = useState('genel');
  const [historyData, setHistoryData] = useState([]);
  const [filtersData, setFiltersData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Parse total filter count, default to 6
  const filterCount = meta.filter_count || 6;
  const oil = station.latest_oil_saturation;
  const flow = station.latest_water_flow_rate;

  useEffect(() => {
    let isMounted = true;
    
    const loadDetails = async () => {
      setIsLoading(true);
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${baseUrl}/api/history/${station.station_id}?limit=24`);
        const data = await res.json();
        
        if (isMounted) {
          // Format history data
          const formattedHistory = data.reverse().map(d => {
            const date = new Date(d.timestamp);
            return {
              time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              kirlilik: d.oil_saturation_percentage * 2.5, // Mock ppm calculation
              doluluk: parseFloat(d.oil_saturation_percentage)
            };
          });
          setHistoryData(formattedHistory);

          // Generate mock individual filter data based on the current average
          const generatedFilters = Array.from({ length: filterCount }).map((_, i) => {
            // Random variation around the average (-15% to +15%)
            let filterOil = oil + (Math.random() * 30 - 15);
            filterOil = Math.max(0, Math.min(100, filterOil)); // Clamp between 0-100
            
            // Random flow around the average divided by filter count
            const avgFlowPerFilter = flow / filterCount;
            let filterFlow = avgFlowPerFilter + (Math.random() * (avgFlowPerFilter * 0.4) - (avgFlowPerFilter * 0.2));
            
            return {
              id: `f${i+1}`,
              name: `Filtre ${i+1}`,
              oil: filterOil,
              flow: filterFlow
            };
          });
          
          setFiltersData(generatedFilters);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Failed to load history:", err);
        if (isMounted) setIsLoading(false);
      }
    };

    loadDetails();
    
    return () => { isMounted = false; };
  }, [station.station_id, oil, flow, filterCount]);

  // Derived values
  const getBadge = (val) => {
    if (val > 85) return { class: 'critical', text: 'Değişim Gerekli', icon: <AlertTriangle size={12}/> };
    if (val > 70) return { class: 'warning', text: 'Uyarı', icon: <AlertTriangle size={12}/> };
    return { class: 'normal', text: 'Temiz', icon: null };
  };

  const getTrend = (val) => {
    if (val > 70) return { text: 'Artıyor', class: 'up', icon: <TrendingUp size={16} color="#ef4444" /> };
    if (val > 40) return { text: 'Azalıyor', class: 'down', icon: <TrendingDown size={16} color="#22c55e" /> };
    return { text: 'Stabil', class: 'stable', icon: <Minus size={16} color="#94a3b8" /> };
  };

  const stationBadge = getBadge(oil);
  const trend = getTrend(oil);
  
  // How many filters need replacement?
  const criticalFiltersCount = filtersData.filter(f => f.oil > 85).length;

  return (
    <div className="device-detail-panel">
      {/* Header */}
      <div className="detail-header">
        <div className="detail-title-row">
          <div className="detail-title">
            <h2>{meta.name}</h2>
            <span className={`badge ${stationBadge.class}`}>
              {stationBadge.icon} {stationBadge.class === 'critical' ? 'Filtre Değiştir' : stationBadge.text}
            </span>
          </div>
          <button className="detail-close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="detail-meta">
          <span><MapPin size={12} /> {meta.location}</span>
          <span>•</span>
          <span>Az önce güncellendi</span>
        </div>
      </div>

      <div className="detail-scrollable">
        {/* Summary Cards */}
        <div className="summary-cards">
          <div className="summary-card">
            <div className="icon-wrapper blue"><Droplet size={16} /></div>
            <div className="summary-info">
              <span>Kirlilik</span>
              <strong>{Math.round(oil * 2.5)} <small>ppm</small></strong>
            </div>
          </div>
          <div className="summary-card">
            <div className="icon-wrapper purple"><Wind size={16} /></div>
            <div className="summary-info">
              <span>Toplam Debi</span>
              <strong>{Math.round(flow)} <small>L/dk</small></strong>
            </div>
          </div>
          <div className="summary-card">
            <div className="icon-wrapper yellow"><Layers size={16} /></div>
            <div className="summary-info">
              <span>Filtreler</span>
              <strong>{filterCount} <small>adet</small></strong>
            </div>
          </div>
          <div className="summary-card">
            <div className="icon-wrapper default">{trend.icon}</div>
            <div className="summary-info">
              <span>Trend</span>
              <strong>{trend.text}</strong>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="detail-tabs">
          <button 
            className={`tab-btn ${activeTab === 'genel' ? 'active' : ''}`}
            onClick={() => setActiveTab('genel')}
          >
            <TrendingUp size={14} /> Genel Bakış
          </button>
          <button 
            className={`tab-btn ${activeTab === 'filtreler' ? 'active' : ''}`}
            onClick={() => setActiveTab('filtreler')}
          >
            <Layers size={14} /> Filtreler ({filterCount})
          </button>
        </div>

        {/* Warning Banner */}
        {criticalFiltersCount > 0 && (
          <div className="warning-banner">
            <AlertCircle size={16} />
            <span><strong>{criticalFiltersCount} filtre</strong> değişim gerektiriyor</span>
          </div>
        )}

        {/* Tab Content */}
        {isLoading ? (
          <div className="loading-state">Yükleniyor...</div>
        ) : (
          <div className="tab-content">
            
            {/* GENEL BAKIŞ TAB */}
            {activeTab === 'genel' && (
              <div className="genel-tab">
                {/* Trend Chart */}
                <div className="detail-card">
                  <div className="detail-card-header">
                    <div>
                      <h3>Kirlilik & Filtre Doluluk Trendi</h3>
                      <p>Son 12 saatlik ölçümler</p>
                    </div>
                    <div className="chart-legend">
                      <div className="legend-item"><div className="legend-dot blue"></div> Kirlilik (ppm)</div>
                      <div className="legend-item"><div className="legend-dot orange"></div> Doluluk %</div>
                    </div>
                  </div>
                  <div style={{ height: 200, width: '100%' }}>
                    <ResponsiveContainer>
                      <AreaChart data={historyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorKirlilikDetail" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorDolulukDetail" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                        <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                        <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                        <ReferenceLine y={160} yAxisId="left" stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1} />
                        <RechartsTooltip content={<CustomTooltip />} />
                        <Area yAxisId="left" type="monotone" dataKey="kirlilik" name="Kirlilik (ppm)" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorKirlilikDetail)" />
                        <Area yAxisId="right" type="monotone" dataKey="doluluk" name="Doluluk %" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorDolulukDetail)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bar Chart */}
                <div className="detail-card">
                  <div className="detail-card-header">
                    <div>
                      <h3>Filtre Doygunluk Karşılaştırması</h3>
                      <p>Her filtrenin anlık doluluk oranı</p>
                    </div>
                    <div className="avg-text">
                      Ort: <strong>{Math.round(oil)}%</strong>
                    </div>
                  </div>
                  <div style={{ height: 180, width: '100%' }}>
                    <ResponsiveContainer>
                      <BarChart data={filtersData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={24}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="id" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={5}/>
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} domain={[0, 100]} />
                        <ReferenceLine y={85} stroke="#ef4444" strokeDasharray="4 4" />
                        <RechartsTooltip cursor={{fill: '#f8fafc'}} content={<CustomTooltip />} />
                        <Bar dataKey="oil" name="Doygunluk %" radius={[4, 4, 0, 0]}>
                          {filtersData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.oil > 85 ? '#ef4444' : entry.oil > 70 ? '#f97316' : '#22c55e'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* FİLTRELER TAB */}
            {activeTab === 'filtreler' && (
              <div className="filtreler-grid">
                {filtersData.map(f => {
                  const fBadge = getBadge(f.oil);
                  return (
                    <div key={f.id} className="filtre-card">
                      <div className="filtre-header">
                        <div className="filtre-title">
                          <Layers size={14} color="#94a3b8" />
                          <strong>{f.name}</strong>
                        </div>
                        {fBadge.text !== 'Temiz' && (
                          <span className={`badge ${fBadge.class}`}>{fBadge.icon} {fBadge.text}</span>
                        )}
                      </div>
                      
                      <div className="filtre-bar-container">
                        <div className="filtre-bar-labels">
                          <span>Yağ doygunluğu</span>
                          <strong style={{ color: f.oil > 85 ? '#ef4444' : f.oil > 70 ? '#f97316' : '#22c55e' }}>
                            {Math.round(f.oil)}%
                          </strong>
                        </div>
                        <div className="filtre-bar-bg">
                          <div 
                            className="filtre-bar-fill" 
                            style={{ 
                              width: `${f.oil}%`, 
                              background: f.oil > 85 ? '#ef4444' : f.oil > 70 ? '#f97316' : '#22c55e' 
                            }} 
                          />
                        </div>
                      </div>

                      <div className="filtre-metrics">
                        <div className="f-metric">
                          <Wind size={12} color="#94a3b8" />
                          <span>Debi</span>
                        </div>
                        <strong>{Math.round(f.flow)} L/dk</strong>
                      </div>

                      {f.oil > 85 && (
                        <div className="filtre-action">
                          <RefreshCw size={12} /> Değiştirilmeli
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
