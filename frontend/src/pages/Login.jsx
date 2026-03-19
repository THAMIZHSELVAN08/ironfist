import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import { Shield, LockKeyhole, Mail } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   DESIGN SYSTEM  —  Editorial Light / Apple–Google Clarity
   ─────────────────────────────────────────────────────────────
   Same token set as Dashboard.jsx for full visual cohesion.

   Display  : Playfair Display  — engraved serif for the wordmark
   Data     : Geist Mono        — precise monospace for sub-labels
   Body/UI  : Geist — geometric grotesque, warm & crisp

   Palette  :
     #F8F7F4  warm off-white surface
     #FFFFFF  card / form surface
     #0D0D0D  near-black ink — primary
     #3A3A3A  dark grey  — secondary
     #888888  mid grey   — muted / placeholders
     #E2E1DE  warm grey  — borders
     #D63B3B  danger
     #1A7A52  success
─────────────────────────────────────────────────────────────── */
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,700;0,800;1,400;1,600&family=Geist:wght@300;400;500;600;700;800;900&display=swap');
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --surface:       #F8F7F4;
    --paper:         #FFFFFF;
    --hover-fill:    #F0EFEC;
    --border:        #E2E1DE;
    --border-strong: #C8C7C4;
    --border-focus:  #0D0D0D;

    --ink-1:   #0D0D0D;
    --ink-2:   #3A3A3A;
    --ink-3:   #888888;
    --ink-4:   #C0BFBC;

    --danger:      #C93535;
    --danger-bg:   #FDF2F2;
    --success:     #1A7A52;
    --success-bg:  #F2FAF6;

    --f-display: 'Playfair Display', Georgia, serif;
    --f-mono:    'Geist Mono', 'Courier New', monospace;
    --f-ui:      'Geist', system-ui, sans-serif;
  }

  html, body { height: 100%; }

  body {
    background: var(--surface);
    font-family: var(--f-ui);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* ── Fine dot-grid — same as Dashboard ── */
  .login-bg {
    min-height: 100vh;
    background-color: var(--surface);
    background-image: radial-gradient(circle, rgba(0,0,0,0.07) 1px, transparent 1px);
    background-size: 24px 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
  }

  /* ── Card ── */
  .login-card {
    background: var(--paper);
    border: 1px solid var(--border);
    width: 100%;
    max-width: 420px;
    margin: 0 16px;
    padding: 48px 44px 44px;
    position: relative;
    overflow: hidden;
  }
  /* Hairline top rule — same motif as panels */
  .login-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: var(--ink-1);
  }

  /* ── Icon wrapper ── */
  .shield-wrap {
    width: 56px; height: 56px;
    background: var(--ink-1);
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 28px;
  }

  /* ── Field ── */
  .field-wrap {
    position: relative;
    margin-bottom: 14px;
  }
  .field-icon {
    position: absolute;
    top: 50%; left: 14px;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--ink-4);
    display: flex; align-items: center;
    transition: color 0.18s;
  }
  .field-input {
    width: 100%;
    padding: 11px 14px 11px 42px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--ink-1);
    font-family: var(--f-ui);
    font-size: 13.5px;
    font-weight: 400;
    outline: none;
    transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
    border-radius: 0;
    -webkit-appearance: none;
  }
  .field-input::placeholder {
    color: var(--ink-4);
    font-weight: 400;
  }
  .field-input:hover {
    background: var(--paper);
    border-color: var(--border-strong);
  }
  .field-input:focus {
    background: var(--paper);
    border-color: var(--border-focus);
    box-shadow: 0 0 0 3px rgba(13,13,13,0.06);
  }
  .field-wrap:focus-within .field-icon { color: var(--ink-2); }

  /* ── Submit button ── */
  .btn-submit {
    width: 100%;
    height: 46px;
    margin-top: 8px;
    background: var(--ink-1);
    color: #FFFFFF;
    border: 1px solid var(--ink-1);
    font-family: var(--f-ui);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: background 0.18s, color 0.18s, transform 0.12s;
    border-radius: 0;
    position: relative;
    overflow: hidden;
  }
  .btn-submit:hover:not(:disabled) {
    background: var(--ink-2);
  }
  .btn-submit:active:not(:disabled) {
    transform: scale(0.99);
  }
  .btn-submit:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  /* ── Spinner ── */
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner {
    width: 15px; height: 15px;
    border: 1.5px solid rgba(255,255,255,0.30);
    border-top-color: #FFFFFF;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }

  /* ── Divider ── */
  .meta-row {
    display: flex; align-items: center;
    gap: 10px;
    margin-top: 28px;
  }
  .meta-rule { flex: 1; height: 1px; background: var(--border); }
  .meta-label {
    font-family: var(--f-mono);
    font-size: 9.5px;
    color: var(--ink-4);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    white-space: nowrap;
  }
`;

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const { login }               = useAuth();
  const navigate                = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.warn('Please fill in all fields'); return; }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate('/');
      toast.success('Access Granted to Iron Fist Command Center');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <>
      <style>{STYLES}</style>

      <div className="login-bg">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="login-card"
        >
          {/* ── Header ── */}
          <div style={{ textAlign: 'center', marginBottom: 36 }}>

            {/* Shield icon — solid black square, same as sidebar logo */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1,   opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.15 }}
              className="shield-wrap"
            >
              <Shield size={26} color="#FFFFFF" />
            </motion.div>

            {/* Wordmark — Playfair Display italic, same as sidebar */}
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              style={{
                fontFamily: 'var(--f-display)',
                fontStyle: 'italic',
                fontWeight: 700,
                fontSize: 32,
                letterSpacing: '0.04em',
                color: 'var(--ink-1)',
                lineHeight: 1,
                marginBottom: 8,
              }}
            >
              Iron Fist
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              style={{
                fontFamily: 'var(--f-mono)',
                fontSize: 10,
                color: 'var(--ink-3)',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
              }}
            >
              Smart Cargo Security &amp; Telemetry
            </motion.p>
          </div>

          {/* ── Form — identical structure to original ── */}
          <form onSubmit={handleLogin}>

            {/* Email */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45 }}
              className="field-wrap"
            >
              <div className="field-icon">
                <Mail size={15} />
              </div>
              <input
                type="email"
                placeholder="Dispatch Email"
                className="field-input"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </motion.div>

            {/* Password */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.52 }}
              className="field-wrap"
              style={{ marginBottom: 0 }}
            >
              <div className="field-icon">
                <LockKeyhole size={15} />
              </div>
              <input
                type="password"
                placeholder="Authorization Key"
                className="field-input"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </motion.div>

            {/* Submit */}
            <motion.button
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.60 }}
              type="submit"
              disabled={loading}
              className="btn-submit"
            >
              {loading ? (
                <>
                  <div className="spinner" />
                  <span>Authenticating</span>
                </>
              ) : (
                <>
                  <span>Initiate Uplink</span>
                  <Shield size={13} />
                </>
              )}
            </motion.button>
          </form>

          {/* ── Decorative meta row ── */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75 }}
            className="meta-row"
          >
            <div className="meta-rule" />
            <span className="meta-label">Secure Channel</span>
            <div className="meta-rule" />
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}