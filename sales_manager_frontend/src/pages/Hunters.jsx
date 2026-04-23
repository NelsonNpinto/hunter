import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserCheck, MapPin, ExternalLink, TrendingUp, ShoppingCart, Award } from 'lucide-react'
import { getHunters } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINRLakhs } from '../utils'

export default function Hunters({ toast }) {
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()

  useEffect(() => {
    document.title = 'Hunters — StackLogix'
    getHunters()
      .then(setHunters)
      .catch(() => toast('Failed to load hunters', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div>
      <div className="page-header">
        <h1>Hunters</h1>
        <p>Sales representatives — capacity, performance, and territory overview</p>
      </div>

      <div className="hunter-grid">
        {hunters.map(h => {
          const util = Math.round((h.current_load / h.capacity) * 100)
          const utilColor = util >= 90 ? '#ef4444' : util >= 70 ? '#f59e0b' : '#10b981'
          const initials = h.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

          return (
            <div
              key={h.hunter_id}
              className="hunter-card"
              onClick={() => nav(`/hunters/${h.hunter_id}`)}
            >
              {/* Top row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div className="hunter-avatar" style={{ background: `linear-gradient(135deg, #D4AF37, #B8860B)` }}>
                  {initials}
                </div>
                <Badge value={h.status} />
              </div>

              <div className="hunter-name">{h.name}</div>
              <div className="hunter-territory" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} /> {h.assigned_area}
              </div>

              {/* Stat mini row */}
              <div style={{ display: 'flex', gap: 16, margin: '12px 0', flexWrap: 'wrap' }}>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#10b981', display: 'block' }}>{h.converted_leads ?? 0}</span>
                  Conversions
                </div>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#D4AF37', display: 'block' }}>
                    {h.conversion_rate ?? 0}%
                  </span>
                  Conv. Rate
                </div>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#3b82f6', display: 'block' }}>
                    {formatINRLakhs(h.total_order_value ?? 0)}
                  </span>
                  Revenue
                </div>
              </div>

              {/* Capacity bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 5, color: '#6b7280' }}>
                  <span style={{ fontWeight: 600 }}>Capacity Utilization</span>
                  <span style={{ fontWeight: 700, color: utilColor }}>{h.current_load}/{h.capacity} — {util}%</span>
                </div>
                <div style={{ height: 6, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(util, 100)}%`, height: '100%',
                    background: utilColor, borderRadius: 4, transition: 'width .5s ease',
                  }} />
                </div>
              </div>

              {/* CTA */}
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                <Link
                  to={`/hunters/${h.hunter_id}`}
                  onClick={e => e.stopPropagation()}
                  style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ExternalLink size={12} /> View Full Profile
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
