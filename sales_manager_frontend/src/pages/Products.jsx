import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, Package } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getProducts, getProductVariants } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR } from '../utils'

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

function VariantsTable({ productId }) {
  const [variants, setVariants] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    getProductVariants(productId).then(setVariants).finally(() => setLoading(false))
  }, [productId])

  if (loading) return <Spinner />
  if (!variants.length) return <div className="px-5 py-4 text-txt-muted text-sm">No variants found</div>

  return (
    <div className="px-5 pb-5">
      <p className="text-xs font-semibold text-txt mb-3 mt-3">Product Variants</p>
      <div className="border border-border rounded-lg overflow-x-auto">
        <table className="bg-surface w-full border-collapse">
          <thead className="bg-surface-alt">
            <tr>
              {['SKU','Kt / Metal','Gross/Metal Wt','Gold (₹)','Diamonds','Dia (₹)','Making (₹)','Base (₹)','Selling (₹)'].map(h => (
                <th key={h} className="text-[10px] px-2 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map(v => (
              <tr key={v.variant_sku}>
                <td className="font-mono text-[11px]">{v.variant_sku}</td>
                <td className="text-xs">{v.karat} {v.metal_type?.replace('_', ' ')}</td>
                <td className="text-xs">{Number(v.gross_weight_gm)}g / {Number(v.metal_weight_gm)}g</td>
                <td className="text-xs">{formatINR(v.gold_amount)}</td>
                <td className="text-xs">{v.total_carats ? `${Number(v.total_carats)}ct ${v.diamond_quality}` : '—'}</td>
                <td className="text-xs">{v.diamond_amount ? formatINR(v.diamond_amount) : '—'}</td>
                <td className="text-xs">{formatINR(v.making_charges)}</td>
                <td className="text-xs font-semibold">{formatINR(v.base_price)}</td>
                <td className="text-[13px] font-bold text-gold-dim">{formatINR(v.selling_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const PAGE_SIZE = 50

export default function Products() {
  const toast = useToast()
  const [products, setProducts] = useState([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [filters, setFilters]   = useState({ search: '', category: '', occasion: '', status: '' })
  const [expanded, setExpanded] = useState(null)
  const [page, setPage]         = useState(1)

  const load = useCallback(async (targetPage = page) => {
    setLoading(true)
    try {
      const data = await getProducts({ ...filters, page: targetPage, limit: PAGE_SIZE })
      const items = data?.items ?? (Array.isArray(data) ? data : [])
      setProducts(items); setTotal(data?.total ?? items.length)
    } catch { toast('Failed to load products', 'error') }
    finally { setLoading(false) }
  }, [filters, page, toast])

  useEffect(() => { setPage(1) }, [filters])
  useEffect(() => { load(page) }, [load, page])

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }))
  const reset = () => setFilters({ search: '', category: '', occasion: '', status: '' })

  const selCls = "bg-white text-[#1d1d1f] px-3 py-[11px] rounded-[11px] text-[17px] min-w-[140px] focus:outline-none tracking-[-0.374px]"
  const selBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
  const btnCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
  const btnBorder = { border: '1px solid #ef9121' }

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>Product Catalog</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>Jewellery designs and variant pricing details</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-3 flex-wrap mb-4">
        <input type="text" value={filters.search} onChange={e => setFilter('search', e.target.value)}
          placeholder="Search by product id or name"
          className="bg-white text-[#1d1d1f] px-3 py-[11px] rounded-[11px] text-[17px] min-w-[260px] focus:outline-none tracking-[-0.374px]"
          style={{ ...selBorder, ...sfProText }} />
        <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.category} onChange={e => setFilter('category', e.target.value)}>
          <option value="">All Categories</option>
          {['RING','NECKLACE','BANGLE','EARRING','PENDANT','MANGALSUTRA'].map(c => <option key={c} value={c}>{c.charAt(0)+c.slice(1).toLowerCase()}</option>)}
        </select>
        <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.occasion} onChange={e => setFilter('occasion', e.target.value)}>
          <option value="">All Occasions</option>
          {['Bridal','Contemporary','Formal','Office Wear','Party Wear','Traditional'].map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.status} onChange={e => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="DISCONTINUED">Discontinued</option>
        </select>
        <button className={btnCls} style={{ ...btnBorder, ...sfProText }} onClick={reset}>Reset</button>
        {!loading && total > PAGE_SIZE && (
          <div className="flex items-center gap-3 justify-end ml-auto">
            <span className="text-[14px] text-[#7a7a7a] tracking-[-0.224px]" style={sfProText}>{(page-1)*PAGE_SIZE+1}-{Math.min(page*PAGE_SIZE,total)} of {total}</span>
            <button className={btnCls} style={{ ...btnBorder, ...sfProText }} disabled={page===1} onClick={() => setPage(p => p-1)}>← Prev</button>
            <button className={btnCls} style={{ ...btnBorder, ...sfProText }} disabled={page*PAGE_SIZE>=total} onClick={() => setPage(p => p+1)}>Next →</button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[18px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            {products.length === 0 ? (
              <div className="text-center py-12 px-5 text-txt-muted">
                <Package size={40} className="opacity-30 mx-auto mb-3" />
                <p className="text-sm">No products found</p>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="w-8"></th>
                    <th>Product Id</th><th>Design Code</th><th>Product Name</th>
                    <th>Category</th><th>Gender</th><th>Occasion</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <>
                      <tr key={p.product_id} className="cursor-pointer"
                        onClick={() => setExpanded(prev => prev === p.product_id ? null : p.product_id)}>
                        <td className="text-txt-muted">
                          {expanded === p.product_id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                        <td>{p.product_id}</td>
                        <td className="font-mono text-xs">{p.design_code}</td>
                        <td className="font-semibold">
                          <Link to={`/products/${p.product_id}`} onClick={e => e.stopPropagation()}
                            className="text-[#1d1d1f] hover:text-[#ef9121] transition-colors no-underline">{p.product_name}</Link>
                        </td>
                        <td>{p.category}</td>
                        <td>{p.gender}</td>
                        <td>{p.occasion?.replace('_', ' ')}</td>
                        <td><Badge value={p.status} /></td>
                      </tr>
                      {expanded === p.product_id && (
                        <tr key={`${p.product_id}-detail`}>
                          <td colSpan={8} className="p-0 bg-app">
                            <VariantsTable productId={p.product_id} />
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
