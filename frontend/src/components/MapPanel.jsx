import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import api from '../services/api';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   MapPanel — light theme
   Tile layer swapped to CartoDB Positron (clean light map)
   Popup styled to match the white-ink design system
   All logic / props identical to original
───────────────────────────────────────────────────────────── */

// Fix Leaflet default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom truck icon — same as original
const truckIcon = new L.Icon({
  iconUrl:     'https://cdn-icons-png.flaticon.com/512/3063/3063822.png',
  iconSize:    [32, 32],
  iconAnchor:  [16, 32],
  popupAnchor: [0, -34],
  className:   'mp-truck-icon',
});

// Alert truck — same as original
const alertTruckIcon = new L.Icon({
  ...truckIcon.options,
  className: 'mp-truck-icon mp-truck-alert',
});

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700;800;900&display=swap');
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap');

  .mp-root {
    --paper:          #FFFFFF;
    --surface:        #F8F7F4;
    --border:         #E2E1DE;
    --border-strong:  #C8C7C4;
    --ink-1:  #0D0D0D;
    --ink-2:  #3A3A3A;
    --ink-3:  #888888;
    --ink-4:  #C0BFBC;
    --danger: #C93535;
    --success:#1A7A52;
    --blue:   #1455AA;
    --f-mono: 'Geist Mono', monospace;
    --f-ui:   'Geist', system-ui, sans-serif;
  }

  /* ── Leaflet container background ── */
  .mp-root .leaflet-container {
    background: var(--surface) !important;
    font-family: var(--f-ui);
  }

  /* ── Popup  ── */
  .mp-root .leaflet-popup-content-wrapper {
    background: var(--paper);
    border: 1px solid var(--border);
    border-radius: 0 !important;
    box-shadow: 0 4px 20px rgba(0,0,0,0.10);
    padding: 0;
  }
  .mp-root .leaflet-popup-content {
    margin: 0;
    font-family: var(--f-ui);
    font-size: 12.5px;
    color: var(--ink-1);
  }
  .mp-root .leaflet-popup-tip {
    background: var(--paper);
  }
  .mp-root .leaflet-popup-close-button {
    color: var(--ink-3) !important;
    font-size: 16px;
  }

  /* ── Truck icons ── */
  .mp-truck-icon {
    filter: saturate(0.6) brightness(0.4);
    transition: filter 0.2s;
  }
  .mp-truck-alert {
    filter: hue-rotate(130deg) saturate(2.5) brightness(0.8);
  }

  /* ── Geofence circle ── */
  .mp-root .leaflet-interactive {
    stroke-dasharray: 6, 10;
  }

  @keyframes mp-pulse { 0%,100%{opacity:1} 50%{opacity:0.55} }
  .mp-pulse { animation: mp-pulse 2.4s ease-in-out infinite; }
`;

export default function MapPanel() {
  const [locations, setLocations] = useState([]);
  const [center, setCenter]       = useState([12.9716, 77.5946]);
  const geofenceRadius            = 5000;

  const fetchLocations = async () => {
    try {
      const res = await api.get('/gps/all');
      setLocations(res.data.locations || []);
      if (res.data.locations?.length > 0) {
        setCenter([res.data.locations[0].lat, res.data.locations[0].lng]);
      }
    } catch {
      setLocations([
        { _id: 'mock1', containerId: 'C-8842', lat: 12.9716, lng: 77.5946, speed: 45, anomalyStatus: 'NORMAL'  },
        { _id: 'mock2', containerId: 'C-109X', lat: 12.9810, lng: 77.6040, speed: 0,  anomalyStatus: 'ANOMALY', anomalyDetails: 'Long stop detected' },
      ]);
    }
  };

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <style>{STYLES}</style>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="mp-root"
        style={{
          width: '100%', height: '100%',
          display: 'flex', flexDirection: 'column',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* ── Header overlay — same position/structure as original ── */}
        <div
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0,
            height: 52,
            background: 'linear-gradient(to bottom, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0) 100%)',
            zIndex: 1000,
            pointerEvents: 'none',
            display: 'flex', alignItems: 'flex-start',
            padding: '13px 18px 0',
          }}
        >
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: 'italic', fontWeight: 600,
              fontSize: 16, color: 'var(--ink-1)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <Activity size={14} color="var(--ink-3)" className="mp-pulse" />
            Global Tracking Grid
          </h2>
        </div>

        {/* ── Map — same props as original ── */}
        <div style={{ flex: 1, width: '100%', position: 'relative', zIndex: 10 }}>
          <MapContainer
            center={center}
            zoom={12}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%', zIndex: 1 }}
          >
            {/* Light tile layer — CartoDB Positron */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />

            {/* Geofence circle — same center / radius as original, recoloured */}
            <Circle
              center={[12.9716, 77.5946]}
              radius={geofenceRadius}
              pathOptions={{
                color:       '#1455AA',
                fillColor:   '#1455AA',
                fillOpacity: 0.05,
                weight:      1.5,
                dashArray:   '6, 10',
              }}
            />

            {/* Markers — same logic as original */}
            {locations.map((loc) => (
              <Marker
                key={loc._id}
                position={[loc.lat, loc.lng]}
                icon={loc.anomalyStatus === 'ANOMALY' ? alertTruckIcon : truckIcon}
              >
                <Popup className="mp-popup">
                  {/* Popup content — same data fields */}
                  <div style={{ padding: '12px 14px', minWidth: 180 }}>
                    <div
                      style={{
                        fontFamily: "'Geist Mono', monospace",
                        fontSize: 11, fontWeight: 600,
                        color: 'var(--ink-1)',
                        letterSpacing: '0.08em',
                        paddingBottom: 8,
                        borderBottom: '1px solid var(--border)',
                        marginBottom: 8,
                      }}
                    >
                      {loc.containerId}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: 'var(--ink-3)', fontFamily: "'Geist', sans-serif" }}>Speed</span>
                        <span style={{ fontFamily: "'Geist Mono', monospace", fontWeight: 500, color: 'var(--ink-1)' }}>{loc.speed} km/h</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                        <span style={{ color: 'var(--ink-3)', fontFamily: "'Geist', sans-serif" }}>Status</span>
                        <span
                          style={{
                            fontFamily: "'Geist Mono', monospace",
                            fontSize: 10, fontWeight: 600,
                            padding: '1px 7px',
                            border: '1px solid',
                            color:       loc.anomalyStatus === 'ANOMALY' ? '#9B1C1C' : '#166534',
                            background:  loc.anomalyStatus === 'ANOMALY' ? '#FDF2F2' : '#F0FDF4',
                            borderColor: loc.anomalyStatus === 'ANOMALY' ? '#F0CACA' : '#A8D9C0',
                            letterSpacing: '0.08em',
                          }}
                        >
                          {loc.anomalyStatus}
                        </span>
                      </div>
                    </div>

                    {loc.anomalyDetails && (
                      <p
                        style={{
                          marginTop: 8, padding: '6px 8px',
                          background: '#FDF2F2',
                          border: '1px solid #F0CACA',
                          fontFamily: "'Geist', sans-serif",
                          fontSize: 11, color: '#9B1C1C',
                          lineHeight: 1.4,
                        }}
                      >
                        {loc.anomalyDetails}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </motion.div>
    </>
  );
}