import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet, peso, greeting } from '../../lib/supabase';

export default function PassengerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const cid = user?.customer_id;
    if (!cid) return;
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const [bks, pays] = await Promise.all([
      sbGet('core2_bookings', { customer_id: `eq.${cid}`, select: 'booking_id,booking_reference,booking_status,booking_date,total_amount,payment_status,created_at', order: 'created_at.desc', limit: '5' }),
      sbGet('core2_payment_authorization', { select: 'amount,payment_status,created_at', created_at: `gte.${monthAgo}T00:00:00` }),
    ]);
    const allBks = await sbGet('core2_bookings', { customer_id: `eq.${cid}`, select: 'booking_id,booking_status,total_amount', limit: '500' });
    const totalSpent = allBks.filter(b => b.payment_status === 'Paid' || b.booking_status === 'Completed').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const activeBooking = allBks.find(b => b.booking_status === 'In Progress' || b.booking_status === 'Confirmed');
    setData({ recentBookings: bks, totalTrips: allBks.length, completedTrips: allBks.filter(b => b.booking_status === 'Completed').length, totalSpent, activeBooking });
    setLoading(false);
  }, [user?.customer_id]);

  useEffect(() => { load(); }, [load]);

  const STATUS_CLASS = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };
  const greet = greeting();

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <img src="/envirocab_logo.png" alt="EnviroCab" onError={e => e.target.style.display = 'none'} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/passenger/profile" className="mob-hbtn">👤</Link>
          <button className="mob-hbtn" onClick={() => { logout(); navigate('/login'); }}>🚪</button>
        </div>
      </div>

      <div className="mob-body">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : (
          <>
            {/* Hero */}
            <div className="mob-hero slide-up">
              <div className="mob-hero-greet">{greet} 👋</div>
              <div className="mob-hero-title">{user?.full_name?.split(' ')[0] || 'Passenger'}!</div>
              <div className="mob-hero-amount">{peso(data?.totalSpent || 0)}</div>
              <div className="mob-hero-label">Total Amount Spent</div>
              <div className="mob-hero-stats">
                <div className="mhs"><div className="mhs-v">{data?.totalTrips || 0}</div><div className="mhs-l">Total Trips</div></div>
                <div className="mhs"><div className="mhs-v">{data?.completedTrips || 0}</div><div className="mhs-l">Completed</div></div>
              </div>
            </div>

            {/* Active ride banner */}
            {data?.activeBooking && (
              <Link to="/passenger/tracking" className="tracking-banner slide-up">
                <div style={{ fontSize: 28 }}>🚗</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>Your Ride is Active!</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.85)' }}>{data.activeBooking.booking_reference}</div>
                  <div className="live-pill"><div className="live-dot" /> LIVE</div>
                </div>
                <div style={{ color: 'rgba(255,255,255,.8)', fontSize: 22 }}>›</div>
              </Link>
            )}

            {/* Quick actions */}
            <div className="mob-card">
              <div className="mob-card-title">Quick Actions</div>
              <div className="mob-actions">
                {[
                  { to: '/passenger/book', icon: '🚖', label: 'Book a Ride', bg: 'linear-gradient(135deg,#00D084,#00A86B)' },
                  { to: '/passenger/trips', icon: '📋', label: 'My Trips', bg: 'linear-gradient(135deg,#60A5FA,#3B82F6)' },
                  { to: '/passenger/tracking', icon: '📍', label: 'Live Tracking', bg: 'linear-gradient(135deg,#A78BFA,#7C3AED)' },
                  { to: '/passenger/history', icon: '🕐', label: 'History', bg: 'linear-gradient(135deg,#34D399,#059669)' },
                  { to: '/passenger/payments', icon: '💳', label: 'Payments', bg: 'linear-gradient(135deg,#F472B6,#DB2777)' },
                  { to: '/passenger/feedback', icon: '⭐', label: 'Feedback', bg: 'linear-gradient(135deg,#FBBF24,#D97706)' },
                ].map(a => (
                  <Link key={a.to} to={a.to} className="mqa">
                    <div className="mqa-ico" style={{ background: a.bg }}><span style={{ fontSize: 20 }}>{a.icon}</span></div>
                    <div className="mqa-lbl">{a.label}</div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="mob-card">
              <div className="mob-card-title">Recent Bookings <Link to="/passenger/trips">See all →</Link></div>
              {!data?.recentBookings?.length ? (
                <div className="empty"><p>No bookings yet. Book your first ride!</p><Link to="/passenger/book" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Book Now 🚖</Link></div>
              ) : data.recentBookings.map(b => (
                <div key={b.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F0F4F2' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F0F9F5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🚗</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{b.booking_reference}</div>
                    <div style={{ fontSize: 11, color: '#7A9A8E', marginTop: 2 }}>{b.booking_date}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>₱{parseFloat(b.total_amount || 0).toLocaleString()}</div>
                    <span className={`pill ${STATUS_CLASS[b.booking_status] || 'sp'}`}>{b.booking_status}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <nav className="mob-nav">
        {[
          { to: '/passenger', icon: '🏠', label: 'Home' },
          { to: '/passenger/book', icon: '🚖', label: 'Book' },
          { to: '/passenger/trips', icon: '📋', label: 'Trips' },
          { to: '/passenger/profile', icon: '👤', label: 'Profile' },
        ].map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}>
            <div className="mn-ico" style={{ fontSize: 22 }}>{n.icon}</div>
            <div className="mn-lbl">{n.label}</div>
          </Link>
        ))}
      </nav>
    </div>
  );
}
