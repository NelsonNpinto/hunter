import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ChevronRight, User, Phone, Mail, MapPin, Shield, DollarSign, Percent, Calendar, CheckCircle, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, fmtDate } from '../utils'

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

function InfoRow({ icon: Icon, label, value, color = '#1d1d1f' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#f5f5f7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={16} color="#ef9121" />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 15, fontWeight: 600, color, ...sfProText }}>{value || '—'}</div>
      </div>
    </div>
  )
}

export default function ManagerProfile() {
  const navigate = useNavigate()
  const { user, manager } = useAuth()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.title = 'My Profile — StackLogix'
  }, [])

  if (loading) return <Spinner />

  const initials = (manager?.manager_name || user?.full_name || 'M')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#7a7a7a', marginBottom: 12, ...sfProText }}>
        <Link to="/" style={{ color: '#7a7a7a', textDecoration: 'none', transition: 'color 0.15s' }} onMouseEnter={e => e.target.style.color = '#1d1d1f'} onMouseLeave={e => e.target.style.color = '#7a7a7a'}>
          Dashboard
        </Link>
        <ChevronRight size={12} />
        <span style={{ color: '#1d1d1f', fontWeight: 600 }}>My Profile</span>
      </div>

      <button
        className="flex items-center gap-1.5 px-[16px] py-[8px] mb-[24px] text-[14px] text-[#7a7a7a] hover:text-[#1d1d1f] rounded-[8px] bg-transparent transition-all tracking-[-0.224px]"
        style={{ ...sfProText, border: '1px solid rgba(0, 0, 0, 0.08)' }}
        onClick={() => navigate(-1)}
      >
        <ArrowLeft size={14} /> Back
      </button>

      {/* Profile Card */}
      <div className="bg-white rounded-[18px] mb-[32px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {/* Header with gradient */}
        <div style={{ background: 'linear-gradient(135deg, #ef9121, #db8310)', padding: '32px 32px 80px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', background: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, fontWeight: 700, color: '#ef9121', border: '4px solid rgba(255,255,255,0.3)'
            }}>
              {initials}
            </div>
            <div>
              <h1 style={{ ...sfProDisplay, fontSize: 34, fontWeight: 600, margin: 0, color: '#fff', letterSpacing: 0 }}>
                {manager?.manager_name || user?.full_name || 'Manager'}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <Badge value={user?.user_role || 'MANAGER'} />
                {user?.status !== false && (
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle size={14} /> Active
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '0 32px 32px', marginTop: -50 }}>
          {/* Stats Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
            <div className="bg-white rounded-[18px] px-5 py-4" style={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderLeft: '4px solid #10b981' }}>
              <div style={{ fontSize: 12, color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4, ...sfProText }}>
                Approval Limit
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#10b981', ...sfProDisplay }}>
                {manager?.approval_limit ? formatINR(manager.approval_limit) : '—'}
              </div>
            </div>

            <div className="bg-white rounded-[18px] px-5 py-4" style={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderLeft: '4px solid #f59e0b' }}>
              <div style={{ fontSize: 12, color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4, ...sfProText }}>
                Discount Cap
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#f59e0b', ...sfProDisplay }}>
                {manager?.discount_cap_pct ? `${manager.discount_cap_pct}%` : '—'}
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="bg-[#f5f5f7] rounded-[18px] p-6" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
            <h2 style={{ ...sfProText, fontSize: 21, fontWeight: 600, color: '#1d1d1f', margin: '0 0 20px', letterSpacing: '-0.374px' }}>
              Contact & Account Details
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0 32px' }}>
              <div>
                <InfoRow icon={User} label="Manager ID" value={manager?.manager_id} />
                <InfoRow icon={Mail} label="Email" value={manager?.email || user?.email} />
                <InfoRow icon={Phone} label="Phone" value={manager?.phone || user?.phone} />
                <InfoRow icon={MapPin} label="Region" value={manager?.region} />
              </div>

              <div>
                <InfoRow icon={Shield} label="Username" value={user?.username} />
                <InfoRow icon={Calendar} label="Account Created" value={user?.created_at ? fmtDate(user.created_at) : '—'} />
                <InfoRow icon={Calendar} label="Last Updated" value={user?.updated_at ? fmtDate(user.updated_at) : '—'} />
                <InfoRow 
                  icon={user?.status !== false ? CheckCircle : XCircle} 
                  label="Status" 
                  value={user?.status !== false ? 'Active' : 'Inactive'}
                  color={user?.status !== false ? '#10b981' : '#ef4444'}
                />
              </div>
            </div>
          </div>

          {/* Permissions Section */}
          <div className="bg-white rounded-[18px] p-6 mt-4" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
            <h2 style={{ ...sfProText, fontSize: 21, fontWeight: 600, color: '#1d1d1f', margin: '0 0 20px', letterSpacing: '-0.374px' }}>
              Permissions
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {[
                { label: 'Create Orders', value: user?.can_create_order },
                { label: 'Approve Orders', value: user?.can_approve_order },
                { label: 'Create Leads', value: user?.can_create_lead },
                { label: 'Assign Leads', value: user?.can_assign },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 14px', borderRadius: 10,
                  background: value ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${value ? '#bbf7d0' : '#fecaca'}`
                }}>
                  {value ? <CheckCircle size={16} color="#10b981" /> : <XCircle size={16} color="#ef4444" />}
                  <span style={{ fontSize: 14, fontWeight: 500, color: value ? '#065f46' : '#991b1b', ...sfProText }}>
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
