import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { useState, useEffect } from 'react';
import { sbGet, peso } from '../../lib/supabase';

const MobNav = () => (
  <nav className="mob-nav">
    {[{ to: '/passenger', icon: '🏠', label: 'Home' }, { to: '/passenger/book', icon: '🚖', label: 'Book' }, { to: '/passenger/trips', icon: '📋', label: 'Trips' }, { to: '/passenger/profile', icon: '👤', label: 'Profile' }].map(n => (
      <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}><div className="mn-ico" style={{ fontSize: 22 }}>{n.icon}</div><div className="mn-lbl">{n.label}</div></Link>
    ))}
  </nav>
);

export function History() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, booking_status: 'eq.Completed', select: 'booking_id,booking_reference,booking_date,total_amount,payment_status,created_at,core2_services(service_name)', order: 'booking_date.desc', limit: '200' }).then(d => { setHistory(d); setLoading(false); });
  }, [user.customer_id]);

  const totalSpent = history.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>Trip History</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>All Time</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#fff' }}>{peso(totalSpent)}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>Total Spent</div>
          <div className="mob-hero-stats">
            <div className="mhs"><div className="mhs-v">{history.length}</div><div className="mhs-l">Total Trips</div></div>
            <div className="mhs"><div className="mhs-v">{history.length > 0 ? peso(totalSpent / history.length) : '₱0'}</div><div className="mhs-l">Avg per Trip</div></div>
          </div>
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : history.length === 0 ? (
          <div className="empty"><p>No completed trips yet.</p></div>
        ) : history.map(b => (
          <div key={b.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--bdr)' }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(0,208,132,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>✅</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{b.booking_reference}</div>
              <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{b.core2_services?.service_name || 'Service'} • {b.booking_date}</div>
            </div>
            <div style={{ fontWeight: 800, color: 'var(--g)', fontSize: 14 }}>{peso(b.total_amount)}</div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}

export function Payments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, select: 'booking_id,booking_reference,total_amount,payment_status,booking_status,booking_date,core2_services(service_name)', order: 'created_at.desc', limit: '100' }).then(d => { setPayments(d); setLoading(false); });
  }, [user.customer_id]);

  const totalPaid = payments.filter(p => p.payment_status === 'Paid' || p.booking_status === 'Completed').reduce((s, p) => s + parseFloat(p.total_amount || 0), 0);
  const unpaid = payments.filter(p => p.payment_status === 'Unpaid' && p.booking_status !== 'Cancelled').length;

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>Payments</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <div className="mst"><div className="mst-ico" style={{ background: 'rgba(0,208,132,.12)' }}>💰</div><div className="mst-v" style={{ color: 'var(--g)' }}>{peso(totalPaid)}</div><div className="mst-l">Total Paid</div></div>
          <div className="mst"><div className="mst-ico" style={{ background: 'rgba(245,158,11,.12)' }}>⏳</div><div className="mst-v" style={{ color: '#F59E0B' }}>{unpaid}</div><div className="mst-l">Unpaid</div></div>
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : payments.map(p => (
          <div key={p.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--bdr)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: p.payment_status === 'Paid' ? 'rgba(0,208,132,.1)' : 'rgba(245,158,11,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{p.payment_status === 'Paid' ? '✅' : '💳'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{p.booking_reference}</div>
              <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{p.core2_services?.service_name} • {p.booking_date}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{peso(p.total_amount)}</div>
              <span style={{ fontSize: 10, fontWeight: 700, color: p.payment_status === 'Paid' ? 'var(--g)' : '#F59E0B' }}>{p.payment_status}</span>
            </div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}

export function Profile() {
  const { user, logout } = useAuth();
  const nav = window.location ? window.location : {};

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>My Profile</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        <div style={{ textAlign: 'center', marginBottom: 24 }} className="slide-up">
          <div style={{ width: 80, height: 80, borderRadius: 24, background: 'linear-gradient(135deg,var(--g),var(--gd))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: '#fff', margin: '0 auto 12px', fontWeight: 800 }}>{(user?.full_name || 'P')[0]}</div>
          <div style={{ fontWeight: 800, fontSize: 20 }}>{user?.full_name}</div>
          <div style={{ fontSize: 13, color: 'var(--txt3)', marginTop: 4 }}>Passenger</div>
        </div>

        <div className="mob-card">
          {[['Full Name', user?.full_name, '👤'], ['Email', user?.email, '📧'], ['Phone', user?.phone, '📱']].filter(([, v]) => v).map(([label, val, icon]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--bdr)' }}>
              <div style={{ fontSize: 20 }}>{icon}</div>
              <div><div style={{ fontSize: 11, color: 'var(--txt3)' }}>{label}</div><div style={{ fontWeight: 600, fontSize: 14 }}>{val}</div></div>
            </div>
          ))}
        </div>

        <div className="mob-card" style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Quick Links</div>
          {[
            { to: '/passenger/history', icon: '🕐', label: 'Trip History' },
            { to: '/passenger/payments', icon: '💳', label: 'Payment History' },
            { to: '/passenger/feedback', icon: '⭐', label: 'Give Feedback' },
            { to: '/passenger/ratings', icon: '🏆', label: 'Rated Drivers' },
          ].map(l => (
            <Link key={l.to} to={l.to} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid var(--bdr)', textDecoration: 'none', color: 'var(--txt)' }}>
              <span style={{ fontSize: 20 }}>{l.icon}</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{l.label}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--txt3)' }}>›</span>
            </Link>
          ))}
        </div>

        <button onClick={logout} className="btn btn-danger btn-full" style={{ marginTop: 16 }}>🚪 Sign Out</button>
      </div>
      <MobNav />
    </div>
  );
}

export function Feedback() {
  const { user } = useAuth();
  const [completedTrips, setCompletedTrips] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState('');
  const [driverId, setDriverId] = useState(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, booking_status: 'eq.Completed', select: 'booking_id,booking_reference,booking_date', order: 'booking_date.desc', limit: '20' }).then(setCompletedTrips);
  }, [user.customer_id]);

  const handleBookingSelect = async (bookingId) => {
    setSelectedBooking(bookingId);
    if (!bookingId) return;
    const rides = await sbGet('core2_rides', { booking_id: `eq.${bookingId}`, select: 'driver_id', limit: '1' });
    if (rides.length) setDriverId(rides[0].driver_id);
  };

  const submit = async () => {
    if (!selectedBooking || !rating) { setError('Please select a trip and give a star rating.'); return; }
    setLoading(true); setError('');
    try {
      const { sbPost } = await import('../../lib/supabase');
      await sbPost('core2_ratings', { customer_id: user.customer_id, driver_id: driverId, booking_id: parseInt(selectedBooking), rating_value: rating, review_text: comment || null, created_at: new Date().toISOString() });
      setSuccess(true);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>Give Feedback</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        {success ? (
          <div style={{ textAlign: 'center', paddingTop: 40 }} className="slide-up">
            <div style={{ fontSize: 64 }}>🎉</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 12, color: 'var(--g)' }}>Thank You!</div>
            <div style={{ fontSize: 14, color: 'var(--txt3)', marginTop: 8 }}>Your feedback has been submitted.</div>
            <Link to="/passenger" className="btn btn-primary" style={{ marginTop: 24, display: 'inline-flex' }}>Back to Home</Link>
          </div>
        ) : (
          <div className="mob-card slide-up">
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-group">
              <label className="form-label">Select Trip</label>
              <select className="form-select" value={selectedBooking} onChange={e => handleBookingSelect(e.target.value)}>
                <option value="">Choose a completed trip…</option>
                {completedTrips.map(b => <option key={b.booking_id} value={b.booking_id}>{b.booking_reference} — {b.booking_date}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Rating</label>
              <div style={{ display: 'flex', gap: 8, fontSize: 40 }}>
                {[1, 2, 3, 4, 5].map(s => (
                  <span key={s} style={{ cursor: 'pointer', color: (hover || rating) >= s ? '#F59E0B' : '#E2E8F0', transition: 'color .15s' }}
                    onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)} onClick={() => setRating(s)}>★</span>
                ))}
              </div>
              {rating > 0 && <div style={{ fontSize: 13, color: '#F59E0B', fontWeight: 700, marginTop: 4 }}>{['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'][rating]}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Comment (Optional)</label>
              <textarea className="form-input" placeholder="Tell us about your experience…" value={comment} onChange={e => setComment(e.target.value)} rows={4} />
            </div>
            <button className="btn btn-primary btn-full" onClick={submit} disabled={loading || !rating || !selectedBooking}>
              {loading ? <><span className="spinner spinner-sm" /> Submitting…</> : 'Submit Feedback ⭐'}
            </button>
          </div>
        )}
      </div>
      <MobNav />
    </div>
  );
}

export function Ratings() {
  const { user } = useAuth();
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_ratings', { customer_id: `eq.${user.customer_id}`, select: 'rating_id,driver_id,rating_value,review_text,created_at', order: 'created_at.desc', limit: '100' }).then(async (rts) => {
      const dids = [...new Set(rts.map(r => r.driver_id).filter(Boolean))];
      let dmap = {};
      if (dids.length) {
        const drvs = await sbGet('core1_drivers', { core2_driver_id: `in.(${dids.join(',')})`, select: 'id,driver_name,core2_driver_id' });
        drvs.forEach(d => { dmap[d.core2_driver_id] = d.driver_name; });
        if (!Object.keys(dmap).length) {
          const drvs2 = await sbGet('core1_drivers', { id: `in.(${dids.join(',')})`, select: 'id,driver_name' });
          drvs2.forEach(d => { dmap[d.id] = d.driver_name; });
        }
      }
      setRatings(rts.map(r => ({ ...r, driver_name: dmap[r.driver_id] || `Driver #${r.driver_id}` })));
      setLoading(false);
    });
  }, [user.customer_id]);

  const avg = ratings.length ? (ratings.reduce((s, r) => s + parseFloat(r.rating_value), 0) / ratings.length).toFixed(1) : 0;

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger" style={{ fontSize: 22 }}>‹</Link><span style={{ fontWeight: 800, fontSize: 16 }}>Rated Drivers</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        {ratings.length > 0 && (
          <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>Average Rating</div>
            <div style={{ fontSize: 42, fontWeight: 900, color: '#fff' }}>{avg} ⭐</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>{ratings.length} reviews given</div>
          </div>
        )}
        {loading ? <div className="loading-center"><div className="spinner" /></div> : ratings.length === 0 ? (
          <div className="empty"><p>No ratings given yet.</p><Link to="/passenger/feedback" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Give Feedback</Link></div>
        ) : ratings.map(r => (
          <div className="mob-card" key={r.rating_id} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{r.driver_name}</div>
              <div style={{ fontSize: 18, color: '#F59E0B' }}>{'★'.repeat(r.rating_value)}{'☆'.repeat(5 - r.rating_value)}</div>
            </div>
            {r.review_text && <div style={{ fontSize: 13, color: 'var(--txt2)', fontStyle: 'italic' }}>"{r.review_text}"</div>}
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 6 }}>{new Date(r.created_at).toLocaleDateString('en-PH')}</div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}
