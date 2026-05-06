import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCartItems, clearCart } from '../store/slices/cartSlice';
import { useAuth } from '../context/AuthContext';
import {
  productsApi,
  salesOrderApi,
} from '../services/api';
import type {
  PlaceOrderPayload,
  SalesOrderItemPayload,
  SalesOrderLineDiamondItem,
  SalesOrderLineGoldItem,
  SalesOrderLinePricingItem,
} from '../services/api';

type PayMethod = 'cash' | 'card' | 'credit';
const PAY_METHODS: { key: PayMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' },
  { key: 'card', label: 'Card' },
  { key: 'credit', label: 'Credit' },
];
const CREDIT_DAY_PRESETS = [30, 60, 90];

function fmt(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

const Spinner: React.FC = () => (
  <div style={{
    width: 36, height: 36,
    border: '3px solid #e9e9e9',
    borderTop: '3px solid #ef9121',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  }} />
);

function SuccessView({ soId, onDone }: { soId: string; onDone: () => void }) {
  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '64px 32px', textAlign: 'center',
    }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        border: '2px solid #22c55e',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 24,
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h1 style={{ fontSize: 32, fontWeight: 800, color: '#525252', marginBottom: 8, letterSpacing: -1 }}>
        Order Placed!
      </h1>
      <p style={{ fontSize: 13, fontWeight: 700, color: '#ef9121', marginBottom: 12, letterSpacing: 0.5 }}>
        Order ID: {soId}
      </p>
      <p style={{ fontSize: 15, color: '#a3a3a3', lineHeight: 1.6, marginBottom: 40, maxWidth: 400 }}>
        Your order has been submitted successfully and is pending manager approval.
      </p>
      <button
        className="btn-secondary"
        style={{ padding: '14px 48px', fontSize: 15 }}
        onClick={onDone}
      >
        Done
      </button>
    </div>
  );
}

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p style={{
    fontSize: 13, fontWeight: 700, color: '#a3a3a3',
    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12,
  }}>
    {children}
  </p>
);

const PaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const cartItems = useAppSelector(selectCartItems);

  const customerId: string = (location.state as any)?.customerId ?? '';
  const storeName: string = (location.state as any)?.storeName ?? 'Store';
  const hunterId: string = user?.linked_entity_id ?? '';

  const [variantDetails, setVariantDetails] = useState<Record<string, any>>({});
  const [loadingVariants, setLoadingVariants] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  const [goldRate, setGoldRate] = useState('');
  const [payMethod, setPayMethod] = useState<PayMethod>('cash');
  const [creditDays, setCreditDays] = useState('30');

  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [successSoId, setSuccessSoId] = useState<string | null>(null);

  const fetchAllVariants = async () => {
    setLoadingVariants(true);
    setFetchError(false);

    const skus = new Set<string>();
    cartItems.forEach(item => item.variants.forEach(v => skus.add(v.variantSku)));

    const results: Record<string, any> = {};
    const errs: string[] = [];

    await Promise.all(
      Array.from(skus).map(async sku => {
        try {
          const res = await productsApi.getVariantBySku(sku);
          results[sku] = res.data;
        } catch {
          errs.push(sku);
          results[sku] = null;
        }
      })
    );

    setVariantDetails(results);
    setLoadingVariants(false);
    if (errs.length > 0) setFetchError(true);
  };

  useEffect(() => {
    fetchAllVariants();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const orderLines = useMemo(() => {
    return cartItems.flatMap(item =>
      item.variants.map(v => {
        const vd = variantDetails[v.variantSku];
        const unitPrice = (vd?.final_variant_price as number) ?? 0;
        const lineTotal = unitPrice * v.qty;
        const diamondLines = (vd?.diamond_line ?? []) as any[];
        const diamondAmount = diamondLines.reduce((sum, dl) => {
          const vsd = dl?.variant_sku_diamond ?? {};
          return sum + (Number(vsd.diamond_amount) || 0);
        }, 0);
        return {
          productName: item.productName,
          productId: String(item.productId),
          variantSku: v.variantSku,
          metal: v.metal,
          quality: v.quality,
          weight: v.weight,
          qty: v.qty,
          unitPrice,
          lineTotal,
          labourCharge: (vd?.labour_charge as number) ?? 0,
          diamondAmount,
          goldAmount: (vd?.selling_price as number) ?? 0,
          metalWeight: (vd?.metal_weight as number) ?? 0,
          sellingPrice: (vd?.selling_price as number) ?? 0,
          diamondLines,
          variantData: vd,
        };
      })
    );
  }, [cartItems, variantDetails]);

  const totalAmount = useMemo(
    () => orderLines.reduce((s, l) => s + l.lineTotal, 0),
    [orderLines]
  );

  const buildPayload = (): PlaceOrderPayload => {
    const now = new Date().toISOString();

    const items: SalesOrderItemPayload[] = orderLines.map(line => {
      const vd = line.variantData ?? {};

      const diamonds: SalesOrderLineDiamondItem[] = line.diamondLines.map(
        (dl: any, idx: number) => {
          const vsd: any = dl?.variant_sku_diamond ?? {};
          return {
            diamondLineNo: idx + 1,
            diamondId: vsd.diamond_id ?? undefined,
            piecesPerUnit: vsd.pieces_per_unit ?? undefined,
            caratsPerUnit: vsd.carats_per_unit ?? undefined,
            diamondAmountPerUnit: vsd.diamond_amount ?? undefined,
            pointer: vsd.pointer ?? undefined,
            ratePerCarat: vsd.rate_per_carat ?? undefined,
            shape: vsd.shape ?? undefined,
            quality: vsd.quality ?? undefined,
            sizeMm: vsd.size_mm ?? undefined,
          };
        }
      );

      let gold: SalesOrderLineGoldItem | undefined;
      const hasGold = vd.gold_kt || vd.metal || vd.gross_weight || vd.metal_weight;
      if (hasGold) {
        gold = {
          goldKt: vd.gold_kt ?? vd.metal ?? undefined,
          metalWeightPerUnit: vd.metal_weight ?? undefined,
          grossWeightPerUnit: vd.gross_weight ?? undefined,
          goldColour: vd.gold_colour ?? undefined,
          grossWeight: vd.gross_weight ?? undefined,
          goldRatePerGm: parseFloat(goldRate) || undefined,
        };
      }

      const pricing: SalesOrderLinePricingItem = {
        variantSku: line.variantSku,
        productId: line.productId,
        quantity: line.qty,
        sellingPricePerUnit: line.sellingPrice || undefined,
        makingChargesPerUnit: line.labourCharge || undefined,
        diamondAmountPerUnit: line.diamondAmount || undefined,
        goldAmountPerUnit: line.goldAmount || undefined,
        finalAmount: line.unitPrice || undefined,
        lineTotal: line.lineTotal,
      };

      return {
        line: {
          variantSku: line.variantSku,
          productId: line.productId,
          quantity: line.qty,
          itemStatus: 'pending',
        },
        diamonds,
        gold,
        pricing,
      };
    });

    return {
      salesOrder: {
        customerId,
        orderDate: now,
        orderType: 'regular',
        totalAmount,
        hunterId,
        partyId: customerId,
        status: 'pending',
        manager_status: 'pending',
        submittedAt: now,
      },
      items,
      payments: {
        paymentStatus: payMethod === 'credit' ? 'pending' : 'paid',
        paymentDueAmount: totalAmount,
        paymentMethod: payMethod,
        creditDays: payMethod === 'credit' ? (parseInt(creditDays, 10) || 30) : undefined,
      },
    };
  };

  const handlePlaceOrder = async () => {
    if (!hunterId) {
      setOrderError('Hunter profile not found. Please log out and back in.');
      return;
    }
    if (!customerId) {
      setOrderError('No customer selected. Go back and select a customer.');
      return;
    }
    if (orderLines.length === 0) {
      setOrderError('Cart is empty.');
      return;
    }

    setPlacing(true);
    setOrderError(null);
    try {
      const payload = buildPayload();
      const res = await salesOrderApi.place(payload);
      dispatch(clearCart());
      setSuccessSoId(res.data.soId);
    } catch (e: any) {
      const detail = e?.response?.data?.detail ?? e?.message ?? 'Failed to place order';
      setOrderError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setPlacing(false);
    }
  };

  if (successSoId) {
    return (
      <Layout>
        <TopBar title="Payment Terms" onBack={() => navigate('/')} />
        <SuccessView soId={successSoId} onDone={() => navigate('/')} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </Layout>
    );
  }

  if (loadingVariants) {
    return (
      <Layout>
        <TopBar title="Payment Terms" onBack={() => navigate(-1)} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 80, gap: 16 }}>
          <Spinner />
          <p style={{ fontSize: 14, color: '#a3a3a3' }}>Loading pricing...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </Layout>
    );
  }

  return (
    <Layout>
      <TopBar
        title="Payment Terms"
        subtitle={storeName}
        onBack={() => navigate(-1)}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <div style={{ padding: '24px 28px', maxWidth: 860, margin: '0 auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ── Gold Rate Input ── */}
          <div>
            <SectionLabel>Today's Gold Rate</SectionLabel>
            <div style={{
              background: 'white', borderRadius: 16, padding: '14px 18px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.07)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              border: '1.5px solid #f0d9a8',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="8" />
                  <path d="M12 8v4l3 3" />
                </svg>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#525252' }}>Rate per gram (&#8377;)</span>
              </div>
              <input
                type="text"
                value={goldRate}
                onChange={e => setGoldRate(e.target.value.replace(/[^0-9.]/g, ''))}
                placeholder="e.g. 6500"
                style={{
                  background: '#fdf4e3', border: '1.5px solid #f0d9a8',
                  borderRadius: 10, padding: '8px 14px',
                  fontSize: 14, fontWeight: 700, color: '#525252',
                  textAlign: 'right', width: 130, outline: 'none',
                }}
              />
            </div>
            {!goldRate && (
              <p style={{ fontSize: 11, color: '#f59e0b', marginTop: 6, fontStyle: 'italic' }}>
                Enter today's gold rate to calculate order totals
              </p>
            )}
          </div>

          {/* ── Order Summary ── */}
          <div>
            <SectionLabel>Order Summary</SectionLabel>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {orderLines.map((line, idx) => {
                const hasDiamonds = line.diamondLines.length > 0;
                const hasGold = line.variantData?.gold_kt || line.variantData?.metal || line.variantData?.gross_weight;
                return (
                  <div key={`${line.variantSku}-${idx}`} style={{
                    background: 'white', borderRadius: 16, padding: '14px 18px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.07)',
                  }}>
                    {/* Product + variant header */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 14, fontWeight: 700, color: '#525252', marginBottom: 3 }}>
                          {line.productName}
                        </p>
                        <p style={{ fontSize: 12, color: '#a3a3a3', marginBottom: 2 }}>
                          {line.metal} · {line.quality} · {line.weight}
                        </p>
                        <p style={{ fontSize: 11, color: '#c0c0c0' }}>SKU: {line.variantSku}</p>
                      </div>
                      <span style={{ fontSize: 20, fontWeight: 800, color: '#525252' }}>×{line.qty}</span>
                    </div>

                    {/* Price breakdown */}
                    <div style={{ borderTop: '1px solid #f5f5f5', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {line.sellingPrice > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#a3a3a3' }}>Selling Price</span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#525252' }}>{fmt(line.sellingPrice)}</span>
                        </div>
                      )}
                      {line.labourCharge > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#a3a3a3' }}>Making Charges</span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#525252' }}>{fmt(line.labourCharge)}</span>
                        </div>
                      )}
                      {hasDiamonds && line.diamondLines.map((dl: any, di: number) => {
                        const vsd = dl?.variant_sku_diamond ?? {};
                        const dAmt = (vsd.carats_per_unit ?? 0) * (vsd.rate_per_carat ?? 0);
                        if (dAmt <= 0 && !vsd.pieces_per_unit) return null;
                        return (
                          <div key={di} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="1.8">
                                <path d="M6 3h12l4 6-10 13L2 9l4-6z" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M2 9h20" strokeLinecap="round" />
                              </svg>
                              <span style={{ fontSize: 12, color: '#a3a3a3' }}>
                                Diamond {vsd.shape ? `(${vsd.shape})` : ''} ×{vsd.pieces_per_unit ?? '?'}
                              </span>
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#a855f7' }}>
                              {dAmt > 0 ? fmt(dAmt) : '—'}
                            </span>
                          </div>
                        );
                      })}
                      {hasGold && line.metalWeight > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.8">
                              <circle cx="12" cy="12" r="8" strokeLinecap="round" />
                              <path d="M12 8v4l3 3" strokeLinecap="round" />
                            </svg>
                            <span style={{ fontSize: 12, color: '#a3a3a3' }}>
                              Gold {line.variantData?.gold_kt ?? line.variantData?.metal ?? ''} {line.metalWeight}g
                              {goldRate ? ` × ₹${goldRate}/g` : ''}
                            </span>
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#f59e0b' }}>
                            {line.goldAmount > 0 ? fmt(line.goldAmount) : '—'}
                          </span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 6, marginTop: 2 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#525252' }}>Unit Total</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#525252' }}>{fmt(line.unitPrice)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#525252' }}>Line Total (×{line.qty})</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#ef9121' }}>{fmt(line.lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Grand total */}
              <div style={{
                background: '#fdf4e3', borderRadius: 16, padding: '14px 18px',
                border: '1.5px solid #f0d9a8',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#525252' }}>Order Total</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#ef9121' }}>{fmt(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* ── Payment Method ── */}
          <div>
            <SectionLabel>Payment Method</SectionLabel>
            <div style={{ display: 'flex', gap: 10 }}>
              {PAY_METHODS.map(pm => (
                <button
                  key={pm.key}
                  onClick={() => setPayMethod(pm.key)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 100,
                    border: `1.5px solid ${payMethod === pm.key ? '#ef9121' : '#f0f0f0'}`,
                    cursor: 'pointer', fontSize: 14, fontWeight: 600,
                    background: payMethod === pm.key ? '#fdf4e3' : 'white',
                    color: payMethod === pm.key ? '#ef9121' : '#a3a3a3',
                    transition: 'all 0.15s', fontFamily: 'var(--font)',
                  }}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {payMethod === 'credit' && (
              <div style={{ marginTop: 16 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 10 }}>Credit Days</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {CREDIT_DAY_PRESETS.map(d => (
                    <button
                      key={d}
                      onClick={() => setCreditDays(String(d))}
                      style={{
                        padding: '8px 18px', borderRadius: 100,
                        border: `1.5px solid ${creditDays === String(d) ? '#ef9121' : '#f0f0f0'}`,
                        cursor: 'pointer', fontSize: 13, fontWeight: 600,
                        background: creditDays === String(d) ? '#fdf4e3' : 'white',
                        color: creditDays === String(d) ? '#ef9121' : '#a3a3a3',
                        transition: 'all 0.15s', fontFamily: 'var(--font)',
                      }}
                    >
                      {d}d
                    </button>
                  ))}
                  <input
                    type="text"
                    value={creditDays}
                    onChange={e => setCreditDays(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Custom"
                    maxLength={3}
                    style={{
                      flex: 1, border: '1.5px solid #f0f0f0', borderRadius: 10,
                      padding: '8px 12px', fontSize: 13, color: '#525252',
                      textAlign: 'center', outline: 'none',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Fetch error warning ── */}
          {fetchError && (
            <div style={{
              background: '#fffbeb', borderRadius: 12, padding: 14,
              border: '1px solid #fde68a', display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              <p style={{ fontSize: 12, color: '#92400e', lineHeight: 1.5 }}>
                Some variant pricing could not be loaded. Prices may show as &#8377;0.
              </p>
              <button
                onClick={fetchAllVariants}
                style={{
                  alignSelf: 'flex-start', padding: '6px 16px', borderRadius: 100,
                  border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                  color: 'white', background: '#f59e0b', fontFamily: 'var(--font)',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {/* ── Order error ── */}
          {orderError && (
            <div style={{
              background: '#fff0f0', borderRadius: 12, padding: 14,
              border: '1px solid #fca5a5',
            }}>
              <p style={{ fontSize: 13, color: '#ef4444', fontWeight: 600 }}>{orderError}</p>
            </div>
          )}

          {/* ── Place Order ── */}
          <div style={{
            background: 'white', borderRadius: 16, padding: 20,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20,
          }}>
            <div>
              <p style={{ fontSize: 13, color: '#a3a3a3', fontWeight: 600 }}>Total</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: '#525252', letterSpacing: -0.5 }}>
                {fmt(totalAmount)}
              </p>
            </div>
            <button
              onClick={handlePlaceOrder}
              disabled={placing}
              style={{
                padding: '14px 40px', borderRadius: 100,
                border: 'none', cursor: placing ? 'not-allowed' : 'pointer',
                fontWeight: 700, fontSize: 16, color: 'white',
                background: 'linear-gradient(135deg, #db8310, #f8d57c)',
                boxShadow: '0 4px 14px rgba(219,131,16,0.35)',
                display: 'flex', alignItems: 'center', gap: 8,
                fontFamily: 'var(--font)', opacity: placing ? 0.7 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {placing ? (
                <>
                  <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTop: '2px solid white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Placing...
                </>
              ) : 'Place Order'}
            </button>
          </div>

        </div>
      </div>
    </Layout>
  );
};

export default PaymentPage;
