import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Shield, Fingerprint, LogOut, Radio, Activity, LayoutDashboard, KeyRound, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

// Subcomponents — unchanged
import MapPanel from '../components/MapPanel';
import RequestsPanel from '../components/RequestsPanel';
import AlertsPanel from '../components/AlertsPanel';
import VehiclePanel from '../components/VehiclePanel';
import AddDriverModal from '../components/AddDriverModal';

/* ─────────────────────────────────────────────────────────────
   DESIGN SYSTEM  —  Editorial Light / Apple–Google Clarity
   ─────────────────────────────────────────────────────────────
   Philosophy : Typography IS the UI. Every element earns its
                space. White surface breathes. Black commands.
                Colour only where meaning demands it.

   Display    : Playfair Display  — authoritative editorial serif
                for the wordmark & panel headings
   Numbers    : Geist Mono        — Apple-adjacent, ultra-legible
                tabular data font
   Body / UI  : Geist — geometric grotesque, warm &
                precise, favoured by top-tier SaaS products
   ─────────────────────────────────────────────────────────────
   Palette    :
     Surface   #F8F7F4  warm off-white (not blinding pure white)
     Paper     #FFFFFF  cards & panels
     Ink-1     #0D0D0D  near-black  — headings & primary text
     Ink-2     #3A3A3A  dark grey   — secondary text
     Ink-3     #888888  mid grey    — muted labels
     Ink-4     #C4C4C4  light grey  — borders & dividers
     Ink-5     #EFEFED  off-white   — hover fills

     Accent    #111111  black       — active states
     Red       #D63B3B  danger
     Amber     #C27A1A  warning
     Green     #1E8A5E  success
     Blue      #1A5FBF  info / pending
─────────────────────────────────────────────────────────────── */

const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600&family=Geist:wght@300;400;500;600;700;800;900&display=swap');
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    /* ── Surfaces ── */
    --surface:        #F8F7F4;
    --paper:          #FFFFFF;
    --paper-raised:   #FFFFFF;
    --hover-fill:     #F0EFEc;
    --active-fill:    #EAEAE8;

    /* ── Ink / Typography ── */
    --ink-1:          #0D0D0D;
    --ink-2:          #3A3A3A;
    --ink-3:          #888888;
    --ink-4:          #C0BFBC;
    --ink-5:          #E8E7E4;

    /* ── Borders ── */
    --border:         #E2E1DE;
    --border-strong:  #C8C7C4;
    --border-focus:   #0D0D0D;

    /* ── Semantic colours ── */
    --danger:         #C93535;
    --danger-bg:      #FDF2F2;
    --danger-border:  #F0CACA;

    --amber:          #B8720F;
    --amber-bg:       #FDFAF2;
    --amber-border:   #EDD9A3;

    --success:        #1A7A52;
    --success-bg:     #F2FAF6;
    --success-border: #A8D9C0;

    --blue:           #1455AA;
    --blue-bg:        #F2F6FD;
    --blue-border:    #AABFE0;

    /* ── Font stacks ── */
    --f-display:  'Playfair Display', Georgia, 'Times New Roman', serif;
    --f-mono:     'Geist Mono', 'SF Mono', 'Fira Code', monospace;
    --f-ui:       'Geist', system-ui, sans-serif;
  }

  html, body { height: 100%; }

  body {
    background: var(--surface);
    color: var(--ink-1);
    font-family: var(--f-ui);
    font-size: 13px;
    line-height: 1.55;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* ── Font helpers ── */
  .f-display { font-family: var(--f-display); }
  .f-mono    { font-family: var(--f-mono);    }
  .f-ui      { font-family: var(--f-ui);      }

  /* Legacy aliases */
  .mono    { font-family: var(--f-mono); }
  .orbitron {
    font-family: var(--f-display);
    font-weight: 600;
    font-style: italic;
  }

  /* ── Scrollbar — invisible but functional ── */
  ::-webkit-scrollbar       { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--ink-4); border-radius: 2px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--ink-3); }

  /* ── Panel / card ── */
  .panel {
    background: var(--paper);
    border: 1px solid var(--border);
    border-radius: 0;
    position: relative;
    overflow: hidden;
  }

  /* Hairline top accent — near-invisible, just lifts the card */
  .panel::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: var(--ink-1);
    opacity: 0.06;
  }

  /* ── Sidebar panel ── */
  .sidebar-panel {
    background: var(--paper);
    border-right: 1px solid var(--border);
  }

  /* ── Header panel ── */
  .header-panel {
    background: var(--paper);
    border-bottom: 1px solid var(--border);
  }

  /* ── Nav button ── */
  .nav-item {
    position: relative;
    display: flex; align-items: center;
    width: 100%; padding: 9px 12px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    cursor: pointer;
    font-family: var(--f-ui);
    font-size: 12.5px; font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--ink-3);
    text-align: left;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
    gap: 10px;
  }
  .nav-item:hover {
    background: var(--hover-fill);
    color: var(--ink-2);
  }
  .nav-item.active {
    background: var(--ink-1);
    color: #FFFFFF;
    border-color: var(--ink-1);
  }
  .nav-item.active .nav-icon { color: #FFFFFF; }

  /* ── Stat card ── */
  .stat-card {
    background: var(--paper);
    border: 1px solid var(--border);
    border-radius: 0;
    padding: 20px 22px 18px;
    position: relative; overflow: hidden;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .stat-card:hover {
    border-color: var(--border-strong);
    box-shadow: 0 2px 16px rgba(0,0,0,0.05);
  }
  .stat-card .accent-line {
    position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
  }

  /* ── Label micro-text ── */
  .label {
    font-family: var(--f-ui);
    font-size: 10px; font-weight: 700;
    letter-spacing: 0.10em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  /* ── Status badge ── */
  .badge {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 18px; height: 17px; padding: 0 5px;
    font-family: var(--f-mono); font-size: 9.5px; font-weight: 500;
    border-radius: 3px;
    letter-spacing: 0.04em;
  }

  /* ── Table rows ── */
  .trow {
    display: grid; align-items: center;
    padding: 9px 16px;
    border-bottom: 1px solid var(--border);
    transition: background 0.12s;
  }
  .trow:hover { background: var(--hover-fill); }
  .trow:last-child { border-bottom: none; }

  /* ── Thin divider ── */
  .divider { border: none; border-top: 1px solid var(--border); }

  /* ── Animations ── */
  @keyframes pulse-ring {
    0%   { transform: scale(1);   opacity: 0.6; }
    100% { transform: scale(2.4); opacity: 0; }
  }
  .pulse-ring {
    position: absolute; inset: -2px; border-radius: 50%;
    border: 1px solid currentColor;
    animation: pulse-ring 2.2s cubic-bezier(0.4,0,0.6,1) infinite;
  }

  @keyframes blink {
    0%, 100% { opacity: 1; } 50% { opacity: 0; }
  }
  .blink { animation: blink 1.2s step-end infinite; }

  @keyframes breathe {
    0%, 100% { opacity: 0.8; } 50% { opacity: 1; }
  }
  .breathe { animation: breathe 3s ease-in-out infinite; }

  /* ── Focus ring ── */
  button:focus-visible {
    outline: 2px solid var(--ink-1);
    outline-offset: 2px;
  }
`;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
  const [stats, setStats] = useState({ requests: 0, alertsLast24h: 0, activeVehicles: 0 });

  const fetchStats = async () => {
    try {
      const reqsRes   = await api.get('/unlock/requests?status=PENDING');
      const alertsRes = await api.get('/logs/stats');
      setStats({
        requests:       reqsRes.data.total           || 0,
        alertsLast24h:  alertsRes.data.alertsLast24h || 0,
        activeVehicles: 3,
      });
    } catch {
      setStats({ requests: 3, alertsLast24h: 12, activeVehicles: 5 });
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const containerVariants = {
    hidden:  { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };

  return (
    <>
      <style>{GLOBAL_STYLES}</style>

      <div
        style={{
          minHeight: '100vh',
          background: 'var(--surface)',
          color: 'var(--ink-1)',
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        {/* ══════════════════════════════════════
            SIDEBAR  —  layout identical to original
        ══════════════════════════════════════ */}
        <motion.aside
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0,    opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="sidebar-panel"
          style={{
            width: 'clamp(64px, 16vw, 248px)',
            display: 'flex', flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '0',
            zIndex: 20,
          }}
        >
          <div>
            {/* ── Logo ── */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 11,
                padding: '22px 20px 20px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  width: 34, height: 34, flexShrink: 0,
                  background: 'var(--ink-1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 6,
                }}
              >
                <Shield size={17} color="#FFFFFF" />
              </div>
              <div>
                {/* Playfair gives this gravitas without screaming */}
                <span
                  style={{
                    fontFamily: 'var(--f-display)',
                    fontWeight: 700,
                    fontSize: 17,
                    letterSpacing: '0.03em',
                    color: 'var(--ink-1)',
                    display: 'block',
                    lineHeight: 1.1,
                  }}
                >
                  Iron Fist
                </span>
                <span
                  style={{
                    fontFamily: 'var(--f-mono)',
                    fontSize: 9,
                    color: 'var(--ink-3)',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    display: 'block',
                    marginTop: 2,
                  }}
                >
                  Command
                </span>
              </div>
            </div>

            {/* ── Section label ── */}
            <div style={{ padding: '18px 16px 8px' }}>
              <span className="label">Navigation</span>
            </div>

            {/* ── Nav ── */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 1, padding: '0 8px' }}>
              <NavItem
                icon={<LayoutDashboard size={15} />}
                label="Command Center"
                active={activeTab === 'overview'}
                onClick={() => setActiveTab('overview')}
              />
              <NavItem
                icon={<KeyRound size={15} />}
                label="Unlock Requests"
                active={activeTab === 'requests'}
                badge={stats.requests}
                badgeVariant="neutral"
                onClick={() => setActiveTab('requests')}
              />
              <NavItem
                icon={<AlertTriangle size={15} />}
                label="Security Alerts"
                active={activeTab === 'alerts'}
                badge={stats.alertsLast24h}
                badgeVariant="danger"
                onClick={() => setActiveTab('alerts')}
              />
              
              {user?.role === 'admin' && (
                <>
                  <div style={{ marginTop: 24, padding: '0 8px', marginBottom: 6 }}>
                    <span className="label">Administration</span>
                  </div>
                  <button
                    onClick={() => setIsAddDriverOpen(true)}
                    className="nav-item"
                    style={{ color: 'var(--ink-2)', border: '1px dashed var(--border)' }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = 'var(--ink-3)';
                      e.currentTarget.style.background = 'var(--hover-fill)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span style={{ fontSize: 16, display: 'flex' }}>+</span>
                    <span>Register Personnel</span>
                  </button>
                </>
              )}
            </nav>
          </div>

          {/* ── Bottom ── */}
          <div>
            <hr className="divider" style={{ margin: '0 0 8px' }} />

            {/* User card */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 16px',
              }}
            >
              <div
                style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: 'var(--ink-1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#FFFFFF',
                  fontFamily: 'var(--f-display)',
                  fontStyle: 'italic', fontWeight: 700, fontSize: 14,
                }}
              >
                {user?.name?.charAt(0) || 'D'}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <p
                  style={{
                    fontFamily: 'var(--f-ui)', fontSize: 12.5, fontWeight: 600,
                    color: 'var(--ink-1)',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}
                >
                  {user?.name || 'Dispatcher'}
                </p>
                <p
                  style={{
                    fontFamily: 'var(--f-mono)', fontSize: 9.5,
                    color: 'var(--ink-3)',
                    textTransform: 'uppercase', letterSpacing: '0.10em',
                  }}
                >
                  {user?.role || 'Admin'}
                </p>
              </div>
            </div>

            <div style={{ padding: '0 8px 14px' }}>
              <button
                onClick={logout}
                className="nav-item"
                style={{ color: 'var(--ink-3)' }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = 'var(--danger)';
                  e.currentTarget.style.background = 'var(--danger-bg)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = 'var(--ink-3)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <LogOut size={14} />
                <span>Terminate Session</span>
              </button>
            </div>
          </div>
        </motion.aside>

        {/* ══════════════════════════════════════
            MAIN — layout identical to original
        ══════════════════════════════════════ */}
        <main
          style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            height: '100vh', overflow: 'hidden', position: 'relative',
          }}
        >
          {/* ── Top Header ── */}
          <header
            className="header-panel"
            style={{
              height: 58, flexShrink: 0,
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 28px',
              zIndex: 20,
            }}
          >
            <motion.div
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              style={{ display: 'flex', alignItems: 'center', gap: 20 }}
            >
              {/* Status pills — typography-driven, no glow */}
              <StatusIndicator
                icon={<Activity size={12} />}
                label="System Stable"
                color="var(--success)"
              />
              <div
                style={{
                  width: 1, height: 16,
                  background: 'var(--border)',
                }}
              />
              <StatusIndicator
                icon={<Radio size={12} />}
                label="Telemetry Active"
                color="var(--blue)"
              />
            </motion.div>

            {/* Right — clock + fingerprint */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ textAlign: 'right' }}>
                <p className="label" style={{ marginBottom: 1 }}>Global Time</p>
                <p
                  style={{
                    fontFamily: 'var(--f-mono)',
                    fontSize: 13, fontWeight: 500,
                    color: 'var(--ink-1)',
                    letterSpacing: '0.04em',
                  }}
                >
                  {new Date().toISOString().split('T')[1].split('.')[0]}
                  <span style={{ color: 'var(--ink-3)', fontSize: 10, marginLeft: 4 }}>UTC</span>
                </p>
              </div>
              <div style={{ width: 1, height: 28, background: 'var(--border)' }} />
              <Fingerprint
                size={20}
                style={{
                  color: 'var(--ink-3)',
                  cursor: 'pointer',
                  transition: 'color 0.18s',
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--ink-1)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-3)'}
              />
            </div>
          </header>

          {/* ── Dashboard Grid ── */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto', overflowX: 'hidden',
              padding: 20,
              position: 'relative',
              background: 'var(--surface)',
            }}
          >
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: 16,
                position: 'relative', zIndex: 10,
                width: '100%', maxWidth: 2000,
                margin: '0 auto', height: '100%',
              }}
            >
              {/* ── Overview tab ── */}
              {activeTab === 'overview' && (
                <>
                  {/* Map + Vehicle — 8 cols */}
                  <div
                    style={{
                      gridColumn: 'span 8',
                      display: 'flex', flexDirection: 'column', gap: 16,
                    }}
                  >
                    <div style={{ flex: 1, minHeight: 500, maxHeight: 700 }}>
                      <MapPanel />
                    </div>
                    <div style={{ height: 'auto' }}>
                      <VehiclePanel />
                    </div>
                  </div>

                  {/* Alerts + Requests — 4 cols */}
                  <div
                    style={{
                      gridColumn: 'span 4',
                      display: 'flex', flexDirection: 'column',
                      gap: 16, height: '100%',
                    }}
                  >
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 400 }}>
                      <AlertsPanel />
                    </div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 400 }}>
                      <RequestsPanel />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'requests' && (
                <div style={{ gridColumn: 'span 12', height: 'calc(100vh - 140px)' }}>
                  <RequestsPanel fullHeight />
                </div>
              )}

              {activeTab === 'alerts' && (
                <div style={{ gridColumn: 'span 12', height: 'calc(100vh - 140px)' }}>
                  <AlertsPanel fullHeight />
                </div>
              )}
            </motion.div>
          </div>
        </main>
      </div>

      <AddDriverModal 
        isOpen={isAddDriverOpen} 
        onClose={() => setIsAddDriverOpen(false)} 
        onDriverAdded={() => {
          // You could optionally refresh some admin user list here if you had one
        }}
      />
    </>
  );
}

/* ══════════════════════════════════════════════════════
   NavItem — same props interface as original
══════════════════════════════════════════════════════ */
const NavItem = ({ icon, label, active, onClick, badge, badgeVariant = 'neutral' }) => {
  const badgeStyles = {
    neutral: { bg: 'var(--hover-fill)',  color: 'var(--ink-2)',  border: 'var(--border)'        },
    danger:  { bg: 'var(--danger-bg)',   color: 'var(--danger)', border: 'var(--danger-border)' },
  };
  const bs = badgeStyles[badgeVariant];

  return (
    <button
      onClick={onClick}
      className={`nav-item ${active ? 'active' : ''}`}
    >
      {/* Active indicator — refined black left bar */}
      {active && (
        <motion.div
          layoutId="activeTab"
          style={{
            position: 'absolute',
            left: -1, top: 6, bottom: 6,
            width: 2,
            background: '#FFFFFF',
            borderRadius: 1,
          }}
        />
      )}

      <span
        className="nav-icon"
        style={{
          color: active ? '#FFFFFF' : 'var(--ink-3)',
          flexShrink: 0, display: 'flex', alignItems: 'center',
          transition: 'color 0.15s',
        }}
      >
        {icon}
      </span>

      <span style={{ flex: 1 }}>{label}</span>

      {badge > 0 && (
        <span
          className="badge"
          style={{
            background: active ? 'rgba(255,255,255,0.15)' : bs.bg,
            color:      active ? '#FFFFFF'                 : bs.color,
            border:     `1px solid ${active ? 'rgba(255,255,255,0.2)' : bs.border}`,
          }}
        >
          {badge}
        </span>
      )}
    </button>
  );
};

/* ── Small status indicator ── */
const StatusIndicator = ({ icon, label, color }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <div style={{ position: 'relative', color, flexShrink: 0 }}>
      <div
        style={{
          width: 6, height: 6, borderRadius: '50%',
          background: color,
          flexShrink: 0,
        }}
        className="breathe"
      />
    </div>
    <span
      style={{
        fontFamily: 'var(--f-ui)',
        fontSize: 11.5, fontWeight: 500,
        color: 'var(--ink-2)',
        letterSpacing: '0.01em',
      }}
    >
      {label}
    </span>
  </div>
);