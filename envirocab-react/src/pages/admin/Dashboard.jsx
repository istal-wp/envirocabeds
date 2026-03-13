import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AdminSidebar from '../../components/AdminSidebar';
import { useAuth } from '../../lib/AuthContext';
import { sbParallel, peso, greeting, formatDate } from '../../lib/supabase';

const STATUS_CLASS = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };
const COLORS = [['rgba(0,208,132,.12)','#00A86B'],['rgba(74,158,255,.12)','#4A9EFF'],['rgba(255,138,74,.12)','#FF8A4A'],['rgba(155,127,255,.12)','#9B7FFF'],['rgba(255,80,85,.12)','#FF5055']];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const load = useCallback(async () => {
    const raw = await sbParallel({
      bookings_today: { table: 'core2_bookings', params: { booking_date: `eq.${today}`, booking_status: 'neq.Cancelled', select: 'booking_id,booking_status,total_amount,payment_status,created_at' } },
      bookings_yesterday: { table: 'core2_bookings', params: { booking_date: `eq.${yesterday}`, booking_status: 'neq.Cancelled', select: 'booking_id' } },
      all_bookings: { table: 'core2_bookings', params: { select: 'booking_id,booking_status,booking_reference,total_amount,payment_status,created_at,booking_date,customer_id,core2_customers(name)', order: 'created_at.desc' } },
      recent_bookings: { table: 'core2_bookings', params: { select: 'booking_reference,booking_status,total_amount,created_at,customer_id,core2_customers(name)', order: 'created_at.desc', limit: '5' } },
      payments_month: { table: 'core2_payment_authorization', params: { created_at: `gte.${monthAgo}T00:00:00`, payment_status: 'in.(Captured,Paid)', select: 'amount' } },
      payments_today: { table: 'core2_payment_authorization', params: { created_at: `gte.${today}T00:00:00`, payment_status: 'eq.Captured', select: 'amount' } },
      customers: { table: 'core2_customers', params: { status: 'eq.Active', select: 'customer_id' } },
      rides_active: { table: 'core2_rides', params: { ride_status: 'in.(Accepted,In Progress)', select: 'ride_id' } },
      rides_today: { table: 'core2_rides', params: { start_time: `gte.${today}T00:00:00`, select: 'ride_id' } },
      ratings: { table: 'core2_ratings', params: { created_at: `gte.${monthAgo}T00:00:00`, select: 'rating_value' } },
      visitors: { table: 'administrative_walkin_visitors', params: { created_at: `gte.${monthAgo}T00:00:00`, select: 'id,status' } },
    });

    const todayEarnings = (raw.bookings_today || []).filter(b => b.payment_status === 'Paid' && b.booking_status !== 'Cancelled').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const totalBookings = (raw.bookings_today || []).length;
    const yb = (raw.bookings_yesterday || []).length;
    const bookingChange = yb > 0 ? Math.round((totalBookings - yb) / yb * 100) : 0;
    const all = raw.all_bookings || [];
    const pendingBookings = all.filter(b => b.booking_status === 'Pending').length;
    const confirmedBookings = all.filter(b => b.booking_status === 'Confirmed').length;
    const completedBookings = all.filter(b => b.booking_status === 'Completed' && b.booking_date >= weekAgo).length;
    const totalPayments = (raw.payments_month || []).reduce((s, p) => s + parseFloat(p.amount || 0), 0);
    const totalCustomers = (raw.customers || []).length;
    const activeTrips = (raw.rides_active || []).length;
    const todayTrips = (raw.rides_today || []).length;
    const ratings = raw.ratings || [];
    const avgRating = ratings.length > 0 ? ratings.reduce((s, r) => s + parseFloat(r.rating_value || 0), 0) / ratings.length : 0;
    const visitors = raw.visitors || [];
    const completedVisits = visitors.filter(v => v.status === 'Completed').length;
    const openIssues = visitors.filter(v => v.status === 'Checked In').length;
    const complianceRate = visitors.length > 0 ? Math.round(completedVisits / visitors.length * 100) : 0;
    const recentBookings = (raw.recent_bookings || []).map(b => ({ ...b, customer_name: b.core2_customers?.name || 'Guest' }));

    setData({ todayEarnings, totalBookings, bookingChange, pendingBookings, confirmedBookings, completedBookings, totalPayments, totalCustomers, activeTrips, todayTrips, avgRating, complianceRate, completedVisits, openIssues, sopTotal: visitors.length, recentBookings });
    setLoading(false);
  }, [today, yesterday, monthAgo, weekAgo]);

  useEffect(() => { load(); }, [load]);

  const greet = greeting();
  const userName = user?.full_name || 'Admin';
  const initial = userName[0].toUpperCase();
  const compRate = data?.complianceRate || 0;
  const circ = (2 * Math.PI * 46 * compRate / 100).toFixed(1);

  return (
    <div className="app-layout">
      <AdminSidebar pendingCount={data?.pendingBookings} activeTrips={data?.activeTrips} />
      <div className="main-wrap">
        <header className="topbar">
          <div className="tb-title">Dashboard</div>
          <div className="tb-date">{new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          <div className="tb-sep" />
          <div style={{ position: 'relative' }}>
            <button style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--surf2)', border: '1px solid var(--bdr)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              🔔 {data?.pendingBookings > 0 && <span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: '50%', background: 'var(--red)', border: '2px solid #fff' }} />}
            </button>
          </div>
        </header>

        <div className="page-scroll">
          {loading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : (
            <>
              {/* KPI row */}
              <div className="g4">
                <div className="hero-card">
                  <div className="hc-greet">{greet}</div>
                  <div className="hc-name">{userName}</div>
                  <div className="hc-elabel">Today's Revenue</div>
                  <div className="hc-amount"><span style={{ fontSize: '.7em', fontWeight: 700, verticalAlign: 2 }}>₱</span>{(data.todayEarnings).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
                  <div className="hc-stats">
                    <div className="hcs"><div className="hcs-v">{data.todayTrips}</div><div className="hcs-l">Rides Today</div></div>
                    <div className="hcs"><div className="hcs-v">{data.avgRating.toFixed(1)}★</div><div className="hcs-l">Rating</div></div>
                    <div className="hcs"><div className="hcs-v">{data.activeTrips}</div><div className="hcs-l">Active</div></div>
                  </div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(0,208,132,.12)' }}>📋</div><div className={`kpi-trend ${data.bookingChange >= 0 ? 'tu' : 'td'}`}>{data.bookingChange >= 0 ? '↑' : '↓'}{Math.abs(data.bookingChange)}%</div></div>
                  <div className="kpi-val">{data.totalBookings}</div>
                  <div className="kpi-lbl">Bookings Today</div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(74,158,255,.12)' }}>💳</div><div className="kpi-trend tn">30 days</div></div>
                  <div className="kpi-val"><span style={{ fontSize: '0.8em' }}>₱</span>{(data.totalPayments / 1000).toFixed(1)}K</div>
                  <div className="kpi-lbl">Payments Processed</div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(155,127,255,.12)' }}>👥</div><div className="kpi-trend tn">Active</div></div>
                  <div className="kpi-val">{data.totalCustomers}</div>
                  <div className="kpi-lbl">Customers</div>
                </div>
              </div>

              {/* Middle row */}
              <div className="g3">
                <div className="panel fade-up">
                  <div className="panel-h">Quick Actions</div>
                  <div className="qa-grid">
                    <Link to="/admin/bookings" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}>📋</div><div><div className="qa-t">New Booking</div><div className="qa-s">{data.pendingBookings} pending</div></div></Link>
                    <Link to="/admin/payments" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#60A5FA,#3B82F6)' }}>💳</div><div><div className="qa-t">Payments</div><div className="qa-s">₱{(data.totalPayments / 1000).toFixed(1)}K</div></div></Link>
                    <Link to="/admin/gps" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#C084FC,#A855F7)' }}>📍</div><div><div className="qa-t">GPS Track</div><div className="qa-s">{data.activeTrips} active</div></div></Link>
                    <Link to="/admin/analytics" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#FB923C,#F97316)' }}>📊</div><div><div className="qa-t">Analytics</div><div className="qa-s">View reports</div></div></Link>
                  </div>
                  <div className="bstat-row">
                    <div className="bstat" style={{ background: 'rgba(255,202,74,.12)' }}><div className="bstat-v" style={{ color: '#9A6A00' }}>{data.pendingBookings}</div><div className="bstat-l" style={{ color: '#9A6A00' }}>Pending</div></div>
                    <div className="bstat" style={{ background: 'rgba(74,158,255,.12)' }}><div className="bstat-v" style={{ color: '#1460AA' }}>{data.confirmedBookings}</div><div className="bstat-l" style={{ color: '#1460AA' }}>Confirmed</div></div>
                    <div className="bstat" style={{ background: 'rgba(0,208,132,.12)' }}><div className="bstat-v" style={{ color: '#00A86B' }}>{data.completedBookings}</div><div className="bstat-l" style={{ color: '#00A86B' }}>Completed</div></div>
                  </div>
                </div>

                <div className="panel fade-up">
                  <div className="panel-h">Recent Bookings <Link to="/admin/bookings">View all →</Link></div>
                  <div className="act-list">
                    {data.recentBookings.length === 0 ? <div className="empty"><p>No recent bookings</p></div> :
                      data.recentBookings.map((b, i) => {
                        const [bg, stroke] = COLORS[i % COLORS.length];
                        return (
                          <div className="act" key={b.booking_reference}>
                            <div className="act-ico" style={{ background: bg }}>👤</div>
                            <div className="act-info">
                              <div className="act-name trunc">{b.customer_name}</div>
                              <div className="act-meta">{b.booking_reference} <span className={`pill ${STATUS_CLASS[b.booking_status] || 'sp'}`}>{b.booking_status}</span></div>
                            </div>
                            <div className="act-amt">₱{parseFloat(b.total_amount || 0).toLocaleString()}</div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="panel fade-up">
                  <div className="panel-h">SOP Compliance</div>
                  <div className="ring-wrap">
                    <svg width="110" height="110" viewBox="0 0 110 110">
                      <circle cx="55" cy="55" r="46" fill="none" stroke="var(--bdr)" strokeWidth="10" />
                      <circle cx="55" cy="55" r="46" fill="none" stroke="url(#cg)" strokeWidth="10"
                        strokeDasharray={`${circ} 289`} strokeDashoffset="72" strokeLinecap="round" />
                      <defs><linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#00D084" /><stop offset="100%" stopColor="#007A4E" /></linearGradient></defs>
                      <text x="55" y="50" textAnchor="middle" fontFamily="DM Sans,sans-serif" fontSize="18" fontWeight="800" fill="var(--txt)">{compRate}%</text>
                      <text x="55" y="64" textAnchor="middle" fontFamily="DM Sans,sans-serif" fontSize="10" fill="var(--txt3)">Score</text>
                    </svg>
                    <div className="ring-label">Visitor Compliance</div>
                    <div className="ring-sub">Last 30 days</div>
                  </div>
                  <div className="c-rows">
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--yellow)' }} />Total Visitors</div><div className="c-row-v">{data.sopTotal}</div></div>
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--red)' }} />Checked In</div><div className="c-row-v" style={{ color: data.openIssues > 0 ? 'var(--red)' : 'inherit' }}>{data.openIssues}</div></div>
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--g)' }} />Completed</div><div className="c-row-v">{data.completedVisits}</div></div>
                  </div>
                </div>
              </div>

              {/* Module grid */}
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 13 }}>Core Modules</div>
                <div className="g6">
                  {[
                    { to: '/admin/bookings', ico: '📋', label: 'Booking System', sub: `${data.pendingBookings} pending`, bg: 'linear-gradient(135deg,#00D084,#007A4E)' },
                    { to: '/admin/payments', ico: '💳', label: 'Payment & Fares', sub: `₱${(data.totalPayments / 1000).toFixed(1)}K`, bg: 'linear-gradient(135deg,#60A5FA,#3B82F6)' },
                    { to: '/admin/crm', ico: '👥', label: 'CRM', sub: `${data.totalCustomers} customers`, bg: 'linear-gradient(135deg,#10B981,#059669)' },
                    { to: '/admin/gps', ico: '📍', label: 'GPS Tracking', sub: `${data.activeTrips} active`, bg: 'linear-gradient(135deg,#C084FC,#A855F7)' },
                    { to: '/admin/analytics', ico: '📊', label: 'Analytics & KPIs', sub: 'Performance', bg: 'linear-gradient(135deg,#FB923C,#F97316)' },
                    { to: '/admin/sop', ico: '📄', label: 'SOP Compliance', sub: `${compRate}% rate`, bg: 'linear-gradient(135deg,#F59E0B,#D97706)' },
                  ].map(m => (
                    <Link key={m.to} to={m.to} className="mod fade-up">
                      <div className="mod-ico" style={{ background: m.bg, fontSize: 22 }}>{m.ico}</div>
                      <div className="mod-t">{m.label}</div>
                      <div className="mod-s">{m.sub}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
