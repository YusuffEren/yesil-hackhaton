import { useState } from 'react';
import { MapPin, X, CheckCircle2, Plus } from 'lucide-react';

export default function AddDevicePanel({ selectedPos, onClose, onAdd }) {
  const [name, setName] = useState('');
  const [filterCount, setFilterCount] = useState('');

  const handleSubmit = () => {
    if (!selectedPos) return;
    const stationId = name.trim() || `NEW-${Date.now().toString(36).toUpperCase()}`;
    onAdd({
      station_id: stationId,
      name: name.trim() || stationId,
      lat: selectedPos.lat,
      lng: selectedPos.lng,
      filter_count: parseInt(filterCount) || 1,
      initial_oil_saturation: 0,
      initial_water_flow_rate: 0,
    });
  };

  return (
    <div className="add-device-panel">
      {/* Header */}
      <div className="add-device-header">
        <div>
          <h3>Yeni Cihaz Ekle</h3>
          <p>Haritada seçilen konuma cihaz yerleştirilecek</p>
        </div>
        <button className="add-device-close" onClick={onClose}><X size={18} /></button>
      </div>

      {/* Location Info */}
      {selectedPos ? (
        <div className="add-device-location selected">
          <CheckCircle2 size={16} />
          <div>
            <strong>Konum seçildi</strong>
            <span>{selectedPos.lat.toFixed(5)}, {selectedPos.lng.toFixed(5)}</span>
          </div>
        </div>
      ) : (
        <div className="add-device-location pending">
          <MapPin size={16} />
          <div>
            <strong>Konum seçin</strong>
            <span>Haritaya tıklayarak konum belirleyin</span>
          </div>
        </div>
      )}

      {/* Form */}
      <div className="add-device-form">
        <label>
          <span>Cihaz Adı <small>(isteğe bağlı)</small></span>
          <input
            type="text" placeholder="örn. Manisa KF-07"
            value={name} onChange={e => setName(e.target.value)}
          />
        </label>
        <label>
          <span>Kaç filtre var?</span>
          <input
            type="text" placeholder="örn. 4"
            value={filterCount} onChange={e => setFilterCount(e.target.value)}
          />
        </label>
      </div>

      {/* Starting Values */}
      <div className="add-device-defaults">
        <h4>Başlangıç değerleri</h4>
        <div className="add-device-defaults-grid">
          <div><span>Yağ doygunluğu</span><strong>%0</strong></div>
          <div><span>Debi</span><strong>0 L/dk</strong></div>
          <div><span>Kirlilik</span><strong>0 ppm</strong></div>
          <div><span>Durum</span><strong>Temiz</strong></div>
        </div>
      </div>

      {/* Actions */}
      <div className="add-device-actions">
        <button className="add-device-cancel" onClick={onClose}>İptal</button>
        <button className="add-device-submit" onClick={handleSubmit} disabled={!selectedPos}>
          <Plus size={15} /> Ekle
        </button>
      </div>
    </div>
  );
}
