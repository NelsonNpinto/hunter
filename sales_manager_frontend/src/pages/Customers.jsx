import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { getCustomers } from '../api'
import Badge from '../components/Badge'
import Spinner from '../components/Spinner'
import { formatINR } from '../utils'

const sfProText = { fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }
const sfProDisplay = { fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }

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
    return !q || c.party_name?.toLowerCase().includes(q) || c.city?.toLowerCase().includes(q) ||
      c.territory?.toLowerCase().includes(q) || c.hunter_name?.toLowerCase().includes(q) ||
      c.contact_person?.toLowerCase().includes(q)
  })
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Spinner />

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>Customers</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>Customer stores overview and directory</p>
        </div>
        <div className="flex gap-2.5 items-center">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7a7a7a]" />
            <input
              className="bg-white text-[#1d1d1f] pl-8 pr-3 py-[11px] rounded-[11px] text-[17px] w-60 focus:outline-none tracking-[-0.374px]"
              style={{ border: '1px solid rgba(0, 0, 0, 0.08)', ...sfProText }}
              placeholder="Search store, city, territory…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <span className="text-[14px] text-[#7a7a7a] tracking-[-0.224px]" style={sfProText}>{filtered.length} customers</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 px-5 text-[#7a7a7a] bg-white rounded-[18px]" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <Users size={32} className="opacity-30 mx-auto mb-3" />
          <p className="text-[14px]" style={sfProText}>No customers found</p>
        </div>
      ) : (
        <div className="bg-white rounded-[18px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th>Store Name</th><th>City</th><th>Territory</th>
                  <th>Assigned Hunter</th><th>Contact Person</th>
                  <th>Credit Limit</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {slice.map(c => (
                  <tr key={c.party_id}>
                    <td>
                      <Link to={`/customers/${c.party_id}`} className="font-semibold text-[#1d1d1f] hover:text-[#0066cc] transition-colors no-underline">
                        {c.party_name}
                      </Link>
                    </td>
                    <td className="text-[#7a7a7a]">{c.city || '—'}</td>
                    <td>{c.territory || <span className="text-[#d1d5db]">—</span>}</td>
                    <td>{c.hunter_name || <span className="text-[#d1d5db]">—</span>}</td>
                    <td>{c.contact_person || '—'}</td>
                    <td className="font-semibold text-[#0066cc]">{c.credit_limit ? formatINR(c.credit_limit) : '—'}</td>
                    <td><Badge value={c.status || 'ACTIVE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border text-[13px]">
              <span className="text-txt-muted">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,filtered.length)} of {filtered.length}</span>
              <div className="flex gap-1.5">
                <button className="px-2.5 py-1.5 rounded-sm text-xs border border-border bg-transparent text-txt-muted disabled:opacity-50"
                  disabled={page===1} onClick={() => setPage(p => p-1)}><ChevronLeft size={14}/></button>
                <span className="px-2.5 py-1 font-semibold text-[#374151]">{page} / {totalPages}</span>
                <button className="px-2.5 py-1.5 rounded-sm text-xs border border-border bg-transparent text-txt-muted disabled:opacity-50"
                  disabled={page===totalPages} onClick={() => setPage(p => p+1)}><ChevronRight size={14}/></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
