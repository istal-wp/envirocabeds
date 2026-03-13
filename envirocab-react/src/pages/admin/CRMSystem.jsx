import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet, sbPatch, peso } from '../../lib/supabase';

export default function CRMSystem() {
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [tab, setTab] = useState('customers');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedType, setSelectedType] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [custs, drvs] = await Promise.all([
      sbGet('core2_customers', { select: 'customer_id,customer_code,name,email,phone,customer_type,status,created_at', order: 'created_at.desc', limit: '300' }),
      sbGet('core2_drivers', { select: 'driver_id,full_name,license_number,contact_number,email,status,created_at', order: 'created_at.desc', limit: '300' }),
    ]);
    setCustomers(custs); setDrivers(drvs); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async () => {
    if (!selected) return;
    const newStatus = selected.status === 'Active' ? 'Inactive' : 'Active';
    const table = selectedType === 'customer' ? 'core2_customers' : 'core2_drivers';
    const idField = selectedType === 'customer' ? 'customer_id' : 'driver_id';
    const ok = await sbPatch(table, { [idField]: `eq.${selected[idField]}` }, { status: newStatus });
    if (ok) { setSelected(null); load(); }
  };

  const filteredCust = customers.filter(c => !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search));
  const filteredDrv = drivers.filter(d => !search || d.full_name?.toLowerCase().includes(search.toLowerCase()) || d.email?.toLowerCase().includes(search.toLowerCase()) || d.license_number?.includes(search));

  const activeCustomers = customers.filter(c => c.status === 'Active').length;
  const passengers = customers.filter(c => c.customer_type === 'Passenger').length;
  const activeDrivers = drivers.filter(d => d.status === 'Active').length;

  return (
    <div className="app-layout">
      <AdminSidebar />
      <div className="main-wrap">
        <header className="topbar"><div className="tb-title">CRM System</div></header>
        <div className="page-scroll">
          <div className="g4">
            {[
              { label: 'Active Customers', val: activeCustomers, icon: '👥', bg: 'rgba(0,208,132,.1)' },
              { label: 'Passengers', val: passengers, icon: '🧍', bg: 'rgba(74,158,255,.1)' },
              { label: 'Total Drivers', val: drivers.length, icon: '🚗', bg: 'rgba(192,132,252,.1)' },
              { label: 'Active Drivers', val: activeDrivers, icon: '✅', bg: 'rgba(16,185,129,.1)' },
            ].map(s => (
              <div className="kpi" key={s.label}>
                <div className="kpi-ico" style={{ background: s.bg, fontSize: 20, borderRadius: 11, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.icon}</div>
                <div className="kpi-val" style={{ fontSize: 28 }}>{s.val}</div>
                <div className="kpi-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            <button className={`btn btn-sm ${tab === 'customers' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('customers')}>Customers ({customers.length})</button>
            <button className={`btn btn-sm ${tab === 'drivers' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('drivers')}>Drivers ({drivers.length})</button>
          </div>

          <div className="panel">
            <div className="search-row">
              <input className="search-input" placeholder="Search by name, email, phone…" value={search} onChange={e => setSearch(e.target.value)} />
              <button className="btn btn-secondary btn-sm" onClick={load}>↺ Refresh</button>
            </div>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <>
                {tab === 'customers' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Code</th><th>Name</th><th>Email</th><th>Phone</th><th>Type</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
                      <tbody>
                        {filteredCust.length === 0 && <tr><td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No customers found.</td></tr>}
                        {filteredCust.map(c => (
                          <tr key={c.customer_id}>
                            <td style={{ fontSize: 11 }}>{c.customer_code || '—'}</td>
                            <td><strong>{c.name}</strong></td>
                            <td style={{ fontSize: 12 }}>{c.email}</td>
                            <td>{c.phone}</td>
                            <td><span className={`pill ${c.customer_type === 'Passenger' ? 'sc' : 'si'}`}>{c.customer_type}</span></td>
                            <td><span className={`pill ${c.status === 'Active' ? 'sk' : 'sx'}`}>{c.status}</span></td>
                            <td style={{ fontSize: 11, color: 'var(--txt3)' }}>{new Date(c.created_at).toLocaleDateString('en-PH')}</td>
                            <td><button className="btn btn-secondary btn-sm" onClick={() => { setSelected(c); setSelectedType('customer'); }}>View</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {tab === 'drivers' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Name</th><th>License</th><th>Contact</th><th>Email</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
                      <tbody>
                        {filteredDrv.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No drivers found.</td></tr>}
                        {filteredDrv.map(d => (
                          <tr key={d.driver_id}>
                            <td><strong>{d.full_name}</strong></td>
                            <td style={{ fontSize: 12 }}>{d.license_number}</td>
                            <td>{d.contact_number}</td>
                            <td style={{ fontSize: 12 }}>{d.email}</td>
                            <td><span className={`pill ${d.status === 'Active' ? 'sk' : 'sx'}`}>{d.status}</span></td>
                            <td style={{ fontSize: 11, color: 'var(--txt3)' }}>{new Date(d.created_at).toLocaleDateString('en-PH')}</td>
                            <td><button className="btn btn-secondary btn-sm" onClick={() => { setSelected(d); setSelectedType('driver'); }}>View</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>

          {selected && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="modal">
                <div className="modal-title">{selectedType === 'customer' ? 'Customer' : 'Driver'} Details <button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                  {Object.entries(selected).filter(([k, v]) => v && !k.includes('_id') && k !== 'password').map(([k, v]) => (
                    <div key={k}><div style={{ fontSize: 11, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 2 }}>{k.replace(/_/g, ' ')}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{String(v)}</div></div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={`btn btn-sm ${selected.status === 'Active' ? 'btn-danger' : 'btn-primary'}`} onClick={toggleStatus}>{selected.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>Close</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
