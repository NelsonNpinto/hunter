import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, Package } from 'lucide-react'
import { getProducts, getProductVariants } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR } from '../utils'

function VariantsTable({ productId }) {
  const [variants, setVariants] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getProductVariants(productId).then(setVariants).finally(() => setLoading(false))
  }, [productId])

  if (loading) return <div style={{ padding: 20 }}><Spinner /></div>
  if (!variants.length) return <div style={{ padding: 20, color: 'var(--color-text-muted)' }}>No variants found</div>

  return (
    <div style={{ padding: '0 20px 20px' }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text)', marginBottom: 12, marginTop: 12 }}>Product Variants</p>
      <div style={{ border: '1px solid var(--color-border)', borderRadius: 8, overflow: 'x-auto' }}>
        <table style={{ background: '#fff' }}>
          <thead style={{ background: 'var(--color-surface-2)' }}>
            <tr>
              <th style={{ fontSize: 10, padding: 8 }}>SKU</th>
              <th style={{ fontSize: 10, padding: 8 }}>Kt / Metal</th>
              <th style={{ fontSize: 10, padding: 8 }}>Gross/Metal Wt</th>
              <th style={{ fontSize: 10, padding: 8 }}>Gold (₹)</th>
              <th style={{ fontSize: 10, padding: 8 }}>Diamonds</th>
              <th style={{ fontSize: 10, padding: 8 }}>Dia (₹)</th>
              <th style={{ fontSize: 10, padding: 8 }}>Making (₹)</th>
              <th style={{ fontSize: 10, padding: 8 }}>Base (₹)</th>
              <th style={{ fontSize: 10, padding: 8 }}>Selling (₹)</th>
            </tr>
          </thead>
          <tbody>
            {variants.map(v => (
              <tr key={v.variant_sku}>
                <td style={{ fontSize: 11, fontFamily: 'monospace' }}>{v.variant_sku}</td>
                <td style={{ fontSize: 12 }}>{v.karat} {v.metal_type?.replace('_', ' ')}</td>
                <td style={{ fontSize: 12 }}>{Number(v.gross_weight_gm)}g / {Number(v.metal_weight_gm)}g</td>
                <td style={{ fontSize: 12 }}>{formatINR(v.gold_amount)}</td>
                <td style={{ fontSize: 12 }}>{v.total_carats ? `${Number(v.total_carats)}ct ${v.diamond_quality}` : '—'}</td>
                <td style={{ fontSize: 12 }}>{v.diamond_amount ? formatINR(v.diamond_amount) : '—'}</td>
                <td style={{ fontSize: 12 }}>{formatINR(v.making_charges)}</td>
                <td style={{ fontSize: 12, fontWeight: 600 }}>{formatINR(v.base_price)}</td>
                <td style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary-dim)' }}>{formatINR(v.selling_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const PAGE_SIZE = 50

export default function Products({ toast }) {
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ search: '', category: '', occasion: '', status: '' })
  const [expanded, setExpanded] = useState(null)
  const [page, setPage] = useState(1)

  const load = useCallback(async (targetPage = page) => {
    setLoading(true)
    try {
      const data = await getProducts({ ...filters, page: targetPage, limit: PAGE_SIZE })
      const items = data?.items ?? (Array.isArray(data) ? data : [])
      setProducts(items)
      setTotal(data?.total ?? items.length)
    } catch { toast('Failed to load products', 'error') }
    finally { setLoading(false) }
  }, [filters, page, toast])

  useEffect(() => { setPage(1) }, [filters])
  useEffect(() => { load(page) }, [load, page])

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }))
  const reset = () => setFilters({ search: '', category: '', occasion: '', status: '' })

  const goToPage = (p) => setPage(p)


  return (
    <div>
      <div className="page-header">
        <h1>Product Catalog</h1>
        <p>Jewellery designs and variant pricing details</p>
      </div>

      <div className="filter-bar" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <input
          type="text"
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
          placeholder="Search by product id or name"
          style={{ minWidth: 260 }}
        />
        <select value={filters.category} onChange={e => setFilter('category', e.target.value)}>
          <option value="">All Categories</option>
          <option value="RING">Rings</option>
          <option value="NECKLACE">Necklaces</option>
          <option value="BANGLE">Bangles</option>
          <option value="EARRING">Earrings</option>
          <option value="PENDANT">Pendants</option>
          <option value="MANGALSUTRA">Mangalsutra</option>
        </select>
        <select value={filters.occasion} onChange={e => setFilter('occasion', e.target.value)}>
          <option value="">All Occasions</option>
          <option value="Bridal">Bridal</option>
          <option value="Contemporary">Contemporary</option>
          <option value="Formal">Formal</option>
          <option value="Office Wear">Office Wear</option>
          <option value="Party Wear">Party Wear</option>
          <option value="Traditional">Traditional</option>
        </select>
        <select value={filters.status} onChange={e => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="DISCONTINUED">Discontinued</option>
        </select>
        <button className="btn btn-ghost btn-sm" onClick={reset}>Reset</button>
        {!loading && total > PAGE_SIZE && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', marginLeft: 'auto' }}>
            <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
              {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)} of {total}
            </span>
            <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => goToPage(page - 1)}>← Prev</button>
            <button className="btn btn-ghost btn-sm" disabled={page * PAGE_SIZE >= total} onClick={() => goToPage(page + 1)}>Next →</button>
          </div>
        )}

      </div>

      {/* Pagination */}
      {false && !loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => goToPage(page - 1)}>← Prev</button>
          <button className="btn btn-ghost btn-sm" disabled={page * PAGE_SIZE >= total} onClick={() => goToPage(page + 1)}>Next →</button>
        </div>
      )}

      <div className="card">
        {loading ? <Spinner /> : (
          <div className="table-wrap">
            {products.length === 0 ? (
              <div className="empty-state">
                <Package size={40} />
                <p>No products found</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>Product Id</th>
                    <th>Product Design Code</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Gender</th>
                    <th>Occasion</th>
                    {/* <th>Type</th> */}
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <>
                      <tr key={p.product_id} className="clickable" onClick={() => setExpanded(prev => prev === p.product_id ? null : p.product_id)}>
                        <td style={{ width: 32, color: 'var(--color-text-muted)' }}>
                          {/* {p.product_id} */}
                          {expanded === p.product_id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                        <td>{p.product_id}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.design_code}</td>
                        <td style={{ fontWeight: 600 }}>
                          <Link
                            to={`/products/${p.product_id}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{ color: '#1f2937', textDecoration: 'none' }}
                            className="hover-gold"
                          >
                            {p.product_name}
                          </Link>
                        </td>
                        <td>{p.category}</td>
                        <td>{p.gender}</td>
                        <td>{p.occasion?.replace('_', ' ')}</td>
                        {/* <td>{p.product_type}</td> */}
                        <td><Badge value={p.status} /></td>
                      </tr>
                      {expanded === p.product_id && (
                        <tr key={`${p.product_id}-detail`}>
                          <td colSpan={8} style={{ padding: 0, background: 'var(--color-bg)' }}>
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
