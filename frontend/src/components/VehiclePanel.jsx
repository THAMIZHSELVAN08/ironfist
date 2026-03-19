import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Truck, Power, PowerOff, ShieldCheck, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';

/* ─────────────────────────────────────────────────────────────
   VehiclePanel — light theme
   Same design tokens as the rest of the suite
   All API logic, handlers, and grid layout identical to original
───────────────────────────────────────────────────────────── */
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,600&family=Geist:wght@300;400;500;600;700;800;900&display=swap');
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600&display=swap');

  .vp-root {
    --paper:          #FFFFFF;
    --surface:        #F8F7F4;
    --hover-fill:     #F3F2EF;
    --border:         #E2E1DE;
    --border-strong:  #C8C7C4;
    --ink-1:  #0D0D0D;
    --ink-2:  #3A3A3A;
    --ink-3:  #888888;
    --ink-4:  #C0BFBC;
    --danger:        #C93535;
    --danger-bg:     #FDF2F2;
    --danger-border: #F0CACA;
    --danger-hover:  #B52E2E;
    --success:        #1A7A52;
    --success-bg:     #F2FAF6;
    --success-border: #A8D9C0;
    --success-hover:  #166845;
    --blue:           #1455AA;
    --blue-bg:        #F2F6FD;
    --blue-border:    #AABFE0;
    --f-mono: 'Geist Mono', monospace;
    --f-ui:   'Geist', system-ui, sans-serif;
  }

  .vp-root * { box-sizing: border-box; }

  /* Vehicle card — same grid layout as original */
  .vp-card {
    background: var(--paper);
    border: 1px solid var(--border);
    padding: 18px 18px 16px;
    position: relative;
    transition: border-color 0.15s, box-shadow 0.15s;
    overflow: hidden;
  }
  .vp-card:hover {
    border-color: var(--border-strong);
    box-shadow: 0 2px 16px rgba(0,0,0,0.06);
  }

  /* Top accent line per engine status */
  .vp-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
  }
  .vp-card.running::before { background: var(--success); }
  .vp-card.stopped::before { background: var(--ink-4);   }

  /* Status chip */
  .vp-chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 8px;
    font-family: var(--f-mono);
    font-size: 9px; font-weight: 600;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    border: 1px solid;
  }

  /* Engine control buttons */
  .vp-btn {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    padding: 8px 10px;
    font-family: var(--f-ui);
    font-size: 11px; font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border: 1px solid;
    cursor: pointer;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
    border-radius: 0;
  }
  .vp-btn:disabled { opacity: 0.28; cursor: not-allowed; }

  .vp-btn-kill {
    background: var(--danger-bg);
    color: var(--danger);
    border-color: var(--danger-border);
  }
  .vp-btn-kill:hover:not(:disabled) {
    background: var(--danger);
    color: #FFFFFF;
    border-color: var(--danger-hover);
  }

  .vp-btn-start {
    background: var(--success-bg);
    color: var(--success);
    border-color: var(--success-border);
  }
  .vp-btn-start:hover:not(:disabled) {
    background: var(--success);
    color: #FFFFFF;
    border-color: var(--success-hover);
  }

  @keyframes vp-pulse { 0%,100%{opacity:1} 50%{opacity:0.55} }
  .vp-pulse { animation: vp-pulse 2.2s ease-in-out infinite; }
`;

export default function VehiclePanel() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading]   = useState(true);

  const fetchVehicles = async () => {
    try {
      const res = await api.get('/immobilize/status/all').catch(() => null);
      if (res?.data) {
        setVehicles(res.data.vehicles || []);
      } else {
        throw new Error('Endpoint missing');
      }
    } catch {
      setVehicles([
        { _id: 'v1', containerId: 'C-8842', engineStatus: 'RUNNING', lockStatus: 'LOCKED',   lastLocation: { lat: 12.97, lng: 77.59 } },
        { _id: 'v2', containerId: 'C-109X', engineStatus: 'STOPPED', lockStatus: 'UNLOCKED', lastLocation: { lat: 12.98, lng: 77.60 } },
        { _id: 'v3', containerId: 'C-38Z9', engineStatus: 'RUNNING', lockStatus: 'LOCKED',   lastLocation: { lat: 12.91, lng: 77.58 } },
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVehicles();
    const interval = setInterval(fetchVehicles, 15000);
    return () => clearInterval(interval);
  }, []);

  // Identical handler as original
  const handleEngineControl = async (containerId, action) => {
    try {
      await api.post('/immobilize', {
        containerId, action,
        reason: action === 'STOP' ? 'Suspicious activity detected via AI' : 'Cleared by dispatcher',
      });
      toast.success(`Engine ${action === 'STOP' ? 'Immobilized' : 'Started'} for ${containerId}`);
      fetchVehicles();
    } catch (e) {
      toast.error(`Engine control failed: ${e.response?.data?.error || e.message}`);
    }
  };

  return (
    <>
      <style>{STYLES}</style>

      <div
        className="vp-root"
        style={{
          width: '100%',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          padding: '0 0 18px',
          fontFamily: 'var(--f-ui)',
        }}
      >
        {/* ── Header — same structure as original ── */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '13px 20px 12px',
            borderBottom: '1px solid var(--border)',
            marginBottom: 16,
          }}
        >
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: 'italic', fontWeight: 600,
              fontSize: 16, color: 'var(--ink-1)',
              display: 'flex', alignItems: 'center', gap: 9,
            }}
          >
            <Truck size={14} color="var(--ink-3)" />
            Active Fleet Control
          </h2>

          {/* Live count */}
          <span
            style={{
              fontFamily: 'var(--f-mono)', fontSize: 10,
              color: 'var(--success)',
              background: 'var(--success-bg)',
              border: '1px solid var(--success-border)',
              padding: '2px 8px',
              letterSpacing: '0.08em',
            }}
          >
            {vehicles.filter(v => v.engineStatus === 'RUNNING').length} Running
          </span>
        </div>

        {/* ── Grid — same 1/2/3 column layout as original ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 12,
            padding: '0 18px',
          }}
        >
          {loading ? (
            <div
              style={{
                gridColumn: '1 / -1',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: 24,
                fontFamily: 'var(--f-mono)', fontSize: 11,
                color: 'var(--ink-4)', letterSpacing: '0.08em',
              }}
              className="vp-pulse"
            >
              Initialising fleet uplink…
            </div>
          ) : (
            vehicles.map((vehicle, i) => (
              <motion.div
                key={vehicle._id}
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1,    opacity: 1 }}
                transition={{ delay: i * 0.06, duration: 0.3, ease: 'easeOut' }}
                className={`vp-card ${vehicle.engineStatus === 'RUNNING' ? 'running' : 'stopped'}`}
              >
                {/* Card header — same fields as original */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                  <div>
                    <h3
                      style={{
                        fontFamily: 'var(--f-mono)',
                        fontWeight: 600, fontSize: 17,
                        color: 'var(--ink-1)',
                        letterSpacing: '0.07em',
                        lineHeight: 1.1,
                        marginBottom: 7,
                      }}
                    >
                      {vehicle.containerId}
                    </h3>

                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {/* Lock status chip */}
                      <span
                        className="vp-chip"
                        style={
                          vehicle.lockStatus === 'LOCKED'
                            ? { background: 'var(--success-bg)', color: 'var(--success)', borderColor: 'var(--success-border)' }
                            : { background: 'var(--danger-bg)',  color: 'var(--danger)',  borderColor: 'var(--danger-border)'  }
                        }
                      >
                        {vehicle.lockStatus === 'LOCKED'
                          ? <><ShieldCheck size={9} style={{ display: 'inline', marginRight: 2 }} />Locked</>
                          : <><ShieldAlert size={9} style={{ display: 'inline', marginRight: 2 }} />Unlocked</>
                        }
                      </span>

                      {/* Engine status chip */}
                      <span
                        className="vp-chip"
                        style={
                          vehicle.engineStatus === 'RUNNING'
                            ? { background: 'var(--success-bg)', color: 'var(--success)', borderColor: 'var(--success-border)' }
                            : { background: 'var(--surface)',    color: 'var(--ink-3)',   borderColor: 'var(--border)'         }
                        }
                      >
                        {vehicle.engineStatus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action buttons — identical onClick / disabled logic as original */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                  <button
                    onClick={() => handleEngineControl(vehicle.containerId, 'STOP')}
                    disabled={vehicle.engineStatus === 'STOPPED'}
                    className="vp-btn vp-btn-kill"
                  >
                    <PowerOff size={12} /> Kill
                  </button>
                  <button
                    onClick={() => handleEngineControl(vehicle.containerId, 'START')}
                    disabled={vehicle.engineStatus === 'RUNNING'}
                    className="vp-btn vp-btn-start"
                  >
                    <Power size={12} /> Start
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </>
  );
}