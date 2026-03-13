// Passenger Trips
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet, sbPatch, peso } from '../../lib/supabase';

const SC = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };

export default function Trips() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, select: 'booking_id,booking_reference,booking_status,booking_date,booking_time,total_amount,payment_status,created_at,service_id,core2_services(service_name)', order: 'created_at.desc', limit: '100' }).then(d => { setBookings(d); setLoading(false); });
  }, [user.customer_id]);

  const cancelBooking = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    await sbPatch('core2_bookings', { booking_id: `eq.${id}` }, { booking_status: 'Cancelled' });
    setBookings(b => b.map(x => x.booking_id === id ? { ...x, booking_status: 'Cancelled' } : x));
    setMsg('Booking cancelled.'); setTimeout(() => setMsg(''), 3000);
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.booking_status === filter);

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>My Trips</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        {msg && <div className="alert alert-success">{msg}</div>}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
          {['all', 'Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(f)} style={{ whiteSpace: 'nowrap' }}>{f === 'all' ? 'All' : f}</button>
          ))}
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : filtered.length === 0 ? (
          <div className="empty"><p>No trips found.</p><Link to="/passenger/book" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Book a Ride</Link></div>
        ) : filtered.map(b => (
          <div className="mob-card" key={b.booking_id} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div><div style={{ fontWeight: 800, fontSize: 14 }}>{b.booking_reference}</div><div style={{ fontSize: 12, color: 'var(--txt3)' }}>{b.core2_services?.service_name || '—'}</div></div>
              <span className={`pill ${SC[b.booking_status] || 'sp'}`}>{b.booking_status}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <div style={{ color: 'var(--txt3)' }}>{b.booking_date} {b.booking_time?.slice(0, 5)}</div>
              <div style={{ fontWeight: 800, color: 'var(--g)' }}>{peso(b.total_amount)}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              {(b.booking_status === 'In Progress' || b.booking_status === 'Confirmed') && (
                <Link to="/passenger/tracking" className="btn btn-primary btn-sm">📍 Track</Link>
              )}
              {b.booking_status === 'Pending' && (
                <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b.booking_id)}>Cancel</button>
              )}
              {b.booking_status === 'Completed' && (
                <Link to="/passenger/feedback" className="btn btn-secondary btn-sm">⭐ Rate</Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <nav className="mob-nav">
        {[{ to: '/passenger', icon: '🏠', label: 'Home' }, { to: '/passenger/book', icon: '🚖', label: 'Book' }, { to: '/passenger/trips', icon: '📋', label: 'Trips' }, { to: '/passenger/profile', icon: '👤', label: 'Profile' }].map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}><div className="mn-ico" style={{ fontSize: 22 }}>{n.icon}</div><div className="mn-lbl">{n.label}</div></Link>
        ))}
      </nav>
    </div>
  );
}
