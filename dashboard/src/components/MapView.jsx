import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// ─── Custom Marker Component ───
const CustomMarker = ({ loc, selectedId, filteredIds, onSelectLocation }) => {
  const isSelected = selectedId === loc.id;
  const isDimmed = filteredIds !== null && !filteredIds.includes(loc.id);
  const percentage = loc.current || 0;

  const icon = useMemo(() => {
    const status = percentage > 85 ? "critical" : percentage > 65 ? "warning" : percentage > 40 ? "watch" : "clean";
    const colors = {
      critical: "#ef4444",
      warning:  "#f97316",
      watch:    "#f59e0b",
      clean:    "#22c55e"
    };
    const color = isSelected ? "#0ea5e9" : colors[status];
    const size = 52;
    const opacity = isDimmed ? 0.3 : 1;
    
    const svgStr = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <defs>
          <filter id="shadow-${loc.id}" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
            <feOffset dx="0" dy="2" result="offsetblur"/>
            <feComponentTransfer><feFuncA type="linear" slope="0.2"/></feComponentTransfer>
            <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        ${status === 'critical' && !isDimmed ? `
          <circle cx="${size/2}" cy="${size/2}" r="22" fill="none" stroke="${color}" stroke-width="2" opacity="0.4">
            <animate attributeName="r" from="20" to="25" dur="1.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" from="0.4" to="0" dur="1.5s" repeatCount="indefinite" />
          </circle>
        ` : ''}
        <g filter="url(#shadow-${loc.id})">
          <circle cx="${size/2}" cy="${size/2}" r="18" fill="white" stroke="${color}" stroke-width="3" opacity="${opacity}"/>
          <circle cx="${size/2}" cy="${size/2}" r="14" fill="${color}" opacity="${opacity * 0.15}"/>
          <text x="${size/2}" y="${size/2 + 1}" text-anchor="middle" dominant-baseline="middle" 
                font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="800" fill="${color}" opacity="${opacity}">
            %${Math.round(percentage)}
          </text>
        </g>
      </svg>`;

    return L.divIcon({
      html: svgStr,
      className: 'custom-map-marker',
      iconSize: [size, size],
      iconAnchor: [size/2, size/2],
    });
  }, [percentage, isSelected, isDimmed, loc.id]);

  return (
    <Marker 
      position={[loc.lat, loc.lng]} 
      icon={icon}
      eventHandlers={{ click: () => onSelectLocation(loc.id) }}
      zIndexOffset={isSelected ? 1000 : 0}
    />
  );
};

// ─── Map Controller (FlyTo & Bounds) ───
const MapController = ({ selectedId, locations, onBoundsChange }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedId) {
      const loc = locations.find(l => l.id === selectedId);
      if (loc) {
        map.flyTo([loc.lat, loc.lng], 15, { duration: 1 });
      }
    }
  }, [selectedId, locations, map]);

  useEffect(() => {
    const handleMove = () => {
      const bounds = map.getBounds();
      const visible = locations.filter(l => bounds.contains([l.lat, l.lng])).map(l => l.id);
      onBoundsChange(visible);
    };
    map.on("moveend zoomend", handleMove);
    return () => map.off("moveend zoomend", handleMove);
  }, [map, locations, onBoundsChange]);

  return null;
};

// ─── Main View ───
export function MapView({ 
  locations, filteredIds, selectedId, placementMode, pendingCoords, 
  onSelectLocation, onBoundsChange, onMapClick, onDropCoords, isDragTarget 
}) {
  return (
    <div className="relative w-full h-full bg-gray-50 overflow-hidden">
      <MapContainer 
        center={[38.6191, 27.4289]} 
        zoom={13} 
        scrollWheelZoom={true}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; OpenStreetMap'
        />
        
        {locations.map(loc => (
          loc.lat && loc.lng && (
            <CustomMarker 
              key={loc.id} 
              loc={loc} 
              selectedId={selectedId} 
              filteredIds={filteredIds} 
              onSelectLocation={onSelectLocation} 
            />
          )
        ))}

        {pendingCoords && (
          <Marker 
            position={[pendingCoords.lat, pendingCoords.lng]} 
            icon={L.divIcon({
              html: `<div style="width:24px;height:24px;background:#0ea5e9;border:3px solid white;border-radius:50%;box-shadow:0 0 15px rgba(14,165,233,0.5);"></div>`,
              className: '',
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            })}
          />
        )}

        <MapController 
          selectedId={selectedId} 
          locations={locations} 
          onBoundsChange={onBoundsChange} 
        />
        
        <MapEvents onMapClick={onMapClick} />
      </MapContainer>
    </div>
  );
}

// ─── Internal Helper for Click Events ───
function MapEvents({ onMapClick }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    }
  });
  return null;
}
