import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { getCustomers } from '../api'
import Badge from '../components/Badge'
import Spinner from '../components/Spinner'
import { formatINR } from '../utils'

export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [page, setPage]           = useState(1)
  const PAGE_SIZE = 20

  useEffect(() => {
    getCustomers()
      .then(data => setCustomers(data))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [])

  const filtered = customers.filter(c => {
    const q = search.toLowerCase()
    return !q ||
      c.party_name?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.territory?.toLowerCase().includes(q) ||
      c.hunter_name?.toLowerCase().includes(q) ||
      c.contact_person?.toLowerCase().includes(q)
  })
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Spinner />

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Customer stores overview and directory</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              className="form-control"
              placeholder="Search store, city, territory…"
              style={{ paddingLeft: 32, width: 240 }}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <span style={{ fontSize: 13, color: '#6b7280' }}>{filtered.length} customers</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card"><Users size={32} /><p>No customers found</p></div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap" style={{ marginBottom: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Store Name</th>
                  <th>City</th>
                  <th>Territory</th>
                  <th>Assigned Hunter</th>
                  <th>Contact Person</th>
                  <th>Credit Limit</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {slice.map(c => (
                  <tr key={c.party_id}>
                    <td>
                      <Link to={`/customers/${c.party_id}`} style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none' }} className="hover-gold">
                        {c.party_name}
                      </Link>
                    </td>
                    <td style={{ color: '#6b7280', fontSize: 13 }}>{c.city || '—'}</td>
                    <td style={{ fontSize: 13 }}>{c.territory || <span style={{ color: '#d1d5db' }}>—</span>}</td>
                    <td style={{ fontSize: 13 }}>{c.hunter_name || <span style={{ color: '#d1d5db' }}>—</span>}</td>
                    <td style={{ fontSize: 13 }}>{c.contact_person || '—'}</td>
                    <td style={{ fontWeight: 600, color: '#D4AF37' }}>
                      {c.credit_limit ? formatINR(c.credit_limit) : '—'}
                    </td>
                    <td><Badge value={c.status || 'ACTIVE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
              <span style={{ color: '#6b7280' }}>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                <span style={{ padding: '4px 10px', fontWeight: 600, color: '#374151' }}>{page} / {totalPages}</span>
                <button className="btn btn-ghost btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
