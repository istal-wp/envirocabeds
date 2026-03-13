import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet } from '../../lib/supabase';

export default function Tracking() {
  const { user } = useAuth();
  const [activeRide, setActiveRide] = useState(null);
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  const load = async () => {
    const bks = await sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, booking_status: 'in.(Confirmed,In Progress)', select: 'booking_id,booking_reference,booking_status,booking_date', order: 'created_at.desc', limit: '1' });
    if (bks.length) {
      const bk = bks[0];
      setActiveRide(bk);
      const rides = await sbGet('core2_rides', { booking_id: `eq.${bk.booking_id}`, select: 'ride_id,driver_id,start_location,end_location,ride_status', limit: '1' });
      if (rides.length && rides[0].driver_id) {
        const drvs = await sbGet('core1_drivers', { core2_driver_id: `eq.${rides[0].driver_id}`, select: 'id,driver_name,phone,current_lat,current_lng,location_updated_at,status', limit: '1' });
        if (drvs.length) setDriver({ ...drvs[0], ...rides[0] });
        else {
          const drvs2 = await sbGet('core1_drivers', { id: `eq.${rides[0].driver_id}`, select: 'id,driver_name,phone,current_lat,current_lng,location_updated_at', limit: '1' });
          if (drvs2.length) setDriver({ ...drvs2[0], ...rides[0] });
        }
      }
    } else setActiveRide(null);
    setLoading(false);
  };

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, 10000);
    return () => clearInterval(timerRef.current);
  }, []);

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>Live Tracking</span><button style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: 'rgba(0,208,132,.1)', color: 'var(--g)', border: 'none', fontWeight: 700, cursor: 'pointer' }} onClick={load}>↺</button></div>
      <div className="mob-body">
        {loading ? <div className="loading-center"><div className="spinner" /></div> : !activeRide ? (
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🗺️</div>
            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>No Active Ride</div>
            <div style={{ color: 'var(--txt3)', fontSize: 14, marginBottom: 24 }}>You don't have any active or confirmed bookings right now.</div>
            <Link to="/passenger/book" className="btn btn-primary">Book a Ride 🚖</Link>
          </div>
        ) : (
          <>
            <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 32 }}>🚗</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: '#fff' }}>Your Ride Is {activeRide.booking_status}!</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>{activeRide.booking_reference}</div>
                </div>
                <div className="live-pill" style={{ marginLeft: 'auto' }}><div className="live-dot" /> LIVE</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[['Status', activeRide.booking_status], ['Date', activeRide.booking_date]].map(([k, v]) => (
                  <div key={k} className="mhs" style={{ textAlign: 'left', padding: '10px 14px' }}>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,.7)', marginBottom: 2 }}>{k}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#fff' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {driver ? (
              <div className="mob-card slide-up">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                  <div style={{ width: 54, height: 54, borderRadius: 16, background: 'linear-gradient(135deg,var(--g),var(--gd))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, color: '#fff' }}>👤</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{driver.driver_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Your Driver</div>
                  </div>
                  <a href={`tel:${driver.phone}`} className="btn btn-primary btn-sm">📞 Call</a>
                </div>
                {[['From', driver.start_location], ['To', driver.end_location]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: k === 'From' ? 'var(--g)' : 'var(--red)', marginTop: 5, flexShrink: 0 }} />
                    <div><div style={{ fontSize: 11, color: 'var(--txt3)', fontWeight: 600 }}>{k}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div></div>
                  </div>
                ))}
                {driver.current_lat && driver.current_lng ? (
                  <a href={`https://maps.google.com/?q=${driver.current_lat},${driver.current_lng}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-full" style={{ marginTop: 10 }}>📍 Open Driver Location in Maps</a>
                ) : (
                  <div style={{ padding: 16, background: 'var(--surf2)', borderRadius: 12, textAlign: 'center', marginTop: 10, fontSize: 13, color: 'var(--txt3)' }}>Driver GPS location updating…</div>
                )}
              </div>
            ) : (
              <div className="mob-card" style={{ textAlign: 'center', padding: 30 }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>⏳</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>Waiting for Driver</div>
                <div style={{ fontSize: 13, color: 'var(--txt3)' }}>Your booking is confirmed. A driver will be assigned shortly.</div>
              </div>
            )}

            <div style={{ fontSize: 11, color: 'var(--txt3)', textAlign: 'center', marginTop: 8 }}>Auto-refreshing every 10 seconds</div>
          </>
        )}
      </div>
      <nav className="mob-nav">
        {[{ to: '/passenger', icon: '🏠', label: 'Home' }, { to: '/passenger/book', icon: '🚖', label: 'Book' }, { to: '/passenger/trips', icon: '📋', label: 'Trips' }, { to: '/passenger/profile', icon: '👤', label: 'Profile' }].map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}><div className="mn-ico" style={{ fontSize: 22 }}>{n.icon}</div><div className="mn-lbl">{n.label}</div></Link>
        ))}
      </nav>
    </div>
  );
}
