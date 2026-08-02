"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Tooltip, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet's default icon path issues in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface MapComponentProps {
  warehouses: any[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

// Helper to pan to selected warehouse
function MapController({ selectedId, warehouses }: { selectedId: string | null, warehouses: any[] }) {
  const map = useMap();
  useEffect(() => {
    if (selectedId) {
      const w = warehouses.find(wh => wh.id === selectedId);
      if (w && w.latitude != null && w.longitude != null) {
        map.flyTo([w.latitude, w.longitude], 7, { animate: true, duration: 1.5 });
      }
    }
  }, [selectedId, warehouses, map]);
  return null;
}

export default function MapComponent({ warehouses, selectedId, onSelect }: MapComponentProps) {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Filter valid coordinates
  const validWarehouses = warehouses.filter(w => w.latitude != null && w.longitude != null);
  const center: [number, number] = [39.8283, -98.5795];
  const zoom = 4;

  return (
    <div className="w-full h-full relative z-0 bg-infocreon-bg">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%", background: "#0A0F0C" }}
        zoomControl={false}
      >
        {/* Dark CartoDB Base Map */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        <MapController selectedId={selectedId} warehouses={validWarehouses} />

        {validWarehouses.map((w, idx) => {
          const isEdgeCase = w.edge_case_flag != null && w.edge_case_flag !== "";
          const isSelected = w.id === selectedId;
          const popReach = w.pop_reach_millions || 0;
          
          // Map popReach to opacity for heatmap effect (0.1 to 0.4)
          const heatOpacity = Math.min(0.4, 0.1 + (popReach / 25) * 0.3);
          // Service radius in meters (1 mile = 1609.34 meters)
          const radiusMeters = (w.service_radius_mi || 100) * 1609.34;

          let iconHtml = "";
          if (isEdgeCase) {
            iconHtml = `<div class="relative flex h-4 w-4">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style="background-color: #E76F51;"></span>
              <div style="width: 16px; height: 16px; background-color: #E76F51; border: 2px dashed white; border-radius: 50%; box-shadow: 0 0 15px #E76F51;"></div>
            </div>`;
          } else {
            iconHtml = `<div style="width: 12px; height: 12px; background-color: ${isSelected ? '#7FB069' : '#F4B400'}; border: 2px solid ${isSelected ? '#fff' : 'rgba(255,255,255,0.8)'}; border-radius: 50%; box-shadow: 0 0 ${isSelected ? '20px #7FB069' : '10px #F4B400'}; transition: all 0.3s ease;"></div>`;
          }

          const customIcon = L.divIcon({
            className: "bg-transparent border-none",
            html: iconHtml,
            iconSize: isEdgeCase ? [16, 16] : [12, 12],
            iconAnchor: isEdgeCase ? [8, 8] : [6, 6]
          });

          return (
            <React.Fragment key={w.id || idx}>
              {/* Service Radius Circle (Heatmap pseudo-layer) */}
              <Circle
                center={[w.latitude, w.longitude]}
                radius={radiusMeters}
                pathOptions={{ 
                  color: isEdgeCase ? '#E76F51' : '#F4B400', 
                  fillColor: isEdgeCase ? '#E76F51' : '#F4B400', 
                  fillOpacity: isSelected ? heatOpacity + 0.2 : heatOpacity,
                  weight: isSelected ? 2 : 0 
                }}
              />

              <Marker 
                position={[w.latitude, w.longitude]}
                icon={customIcon}
                eventHandlers={{
                  click: () => onSelect(w.id),
                }}
              >
                <Tooltip className="custom-popup" direction="top" offset={[0, -10]} opacity={1}>
                  <div className="p-4 min-w-[240px] text-infocreon-primary font-sans">
                    <h3 className="font-black text-lg border-b border-infocreon-amber/20 pb-2 mb-3 text-white flex items-center justify-between">
                      {w.name}
                      {isEdgeCase && <span className="w-2 h-2 rounded-full bg-infocreon-coral animate-pulse ml-2"></span>}
                    </h3>
                    
                    <div className="flex flex-col gap-2 text-xs">
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Operator</span> <span className="font-medium text-infocreon-primary">{w.operator}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Tier</span> <span className="font-medium text-infocreon-primary">{w.tier}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Utilization</span> <span className="font-medium text-infocreon-amber">{w.utilization_pct != null ? `${w.utilization_pct}%` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">SLA (On-Time)</span> <span className={`font-medium ${w.sla_on_time_pct >= 90 ? 'text-infocreon-sage' : 'text-infocreon-coral'}`}>{w.sla_on_time_pct != null ? `${w.sla_on_time_pct}%` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Pop Reach</span> <span className="font-medium text-infocreon-amber/70">{w.pop_reach_millions != null ? `${w.pop_reach_millions}M` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Service Radius</span> <span className="font-medium text-infocreon-primary">{w.service_radius_mi != null ? `${w.service_radius_mi} mi` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-infocreon-secondary uppercase tracking-wider font-bold">Capacity</span> <span className="font-medium text-infocreon-primary">{w.capacity_pallets != null ? w.capacity_pallets.toLocaleString() : "N/A"} plts</span></div>
                      
                      {isEdgeCase && (
                        <div className="mt-3 p-2 bg-infocreon-coral/10 text-infocreon-coral rounded-md border border-infocreon-coral/30 font-mono text-[10px] uppercase tracking-widest text-center shadow-[0_0_10px_rgba(231,111,81,0.1)]">
                          Alert: {w.edge_case_flag}
                        </div>
                      )}
                    </div>
                  </div>
                </Tooltip>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}
