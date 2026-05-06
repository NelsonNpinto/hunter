import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCartItems, updateVariants } from '../store/slices/cartSlice';
import type { CartVariant } from '../store/slices/cartSlice';
import { productsApi } from '../services/api';

const QUALITY_OPTIONS = ['24K', '22K', '18K', '14K'];
const WEIGHT_OPTIONS = ['2g', '3g', '4g', '5g', '6g', '8g', '10g'];
const QTY_OPTIONS = ['1', '2', '3', '4', '5', '10', '15', '20'];

interface VariantRow {
  id: string;
  variantSku: string;
  metal: string;
  quality: string;
  weight: string;
  qty: string;
}

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 10px',
  borderRadius: 10,
  border: '1px solid #ebebeb',
  fontSize: 13,
  fontWeight: 600,
  color: '#525252',
  background: '#f8f8f8',
  outline: 'none',
  cursor: 'pointer',
  appearance: 'none',
  WebkitAppearance: 'none',
};

interface DropdownProps {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}

function Dropdown({ label, value, options, onChange }: DropdownProps) {
  return (
    <div style={{ flex: 1 }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: '#a3a3a3', marginBottom: 4 }}>{label}</p>
      <div style={{ position: 'relative' }}>
        <select value={value} onChange={e => onChange(e.target.value)} style={selectStyle}>
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        <svg
          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}

const EditOrderPage: React.FC = () => {
  const { cartItemId } = useParams<{ cartItemId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const item = cartItems.find(i => i.id === cartItemId);

  const initialVariants: VariantRow[] = item?.variants?.map((v: CartVariant) => ({
    id: v.id,
    variantSku: v.variantSku,
    metal: v.metal,
    quality: v.quality,
    weight: v.weight,
    qty: String(v.qty),
  })) ?? [];

  const [variants, setVariants] = useState<VariantRow[]>(initialVariants);
  const [variantData, setVariantData] = useState<Record<string, any>>({});

  useEffect(() => {
    const skus = [...new Set(initialVariants.map(v => v.variantSku).filter(Boolean))];
    if (skus.length === 0) return;
    Promise.all(
      skus.map(async sku => {
        try {
          const res = await productsApi.getVariantBySku(sku);
          return { sku, data: res.data };
        } catch {
          return { sku, data: null };
        }
      })
    ).then(results => {
      const map: Record<string, any> = {};
      results.forEach(r => { map[r.sku] = r.data; });
      setVariantData(map);
    });
  }, []);

  const orderTotal = useMemo(() => {
    return variants.reduce((sum, v) => {
      const vd = variantData[v.variantSku];
      const unitPrice = (vd?.final_variant_price as number) ?? 0;
      return sum + unitPrice * (parseInt(v.qty, 10) || 0);
    }, 0);
  }, [variants, variantData]);

  const updateVariantField = (id: string, field: keyof VariantRow, value: string) => {
    setVariants(prev => prev.map(v => v.id === id ? { ...v, [field]: value } : v));
  };

  const removeVariant = (id: string) => {
    setVariants(prev => prev.filter(v => v.id !== id));
  };

  const addVariant = () => {
    setVariants(prev => [...prev, {
      id: Date.now().toString(),
      variantSku: '',
      metal: item?.variants[0]?.metal ?? 'Gold',
      quality: '22K',
      weight: '5g',
      qty: '1',
    }]);
  };

  const handleSave = () => {
    if (item?.id) {
      dispatch(updateVariants({
        cartItemId: item.id,
        variants: variants.map(v => ({
          id: v.id,
          variantSku: v.variantSku,
          metal: v.metal,
          quality: v.quality,
          weight: v.weight,
          qty: parseInt(v.qty, 10) || 1,
        })),
      }));
    }
    navigate('/cart');
  };

  if (!item) {
    return (
      <Layout>
        <TopBar title="Edit Order" onBack={() => navigate('/cart')} />
        <div style={{ padding: 24, textAlign: 'center', color: '#a3a3a3' }}>Item not found</div>
      </Layout>
    );
  }

  const thumbImage = item.productImage;
  const thumbColor = item.productColor || '#f0ebe5';

  return (
    <Layout>
      <TopBar title="Edit Order" onBack={() => navigate('/cart')} />

      {/* Product header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 24px',
        background: 'white', borderBottom: '1px solid #f5f5f5',
      }}>
        {thumbImage ? (
          <img src={thumbImage} alt={item.productName} style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} />
        ) : (
          <div style={{ width: 48, height: 48, borderRadius: 12, background: thumbColor, flexShrink: 0 }} />
        )}
        <div>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#525252', marginBottom: 2 }}>{item.productName}</p>
          <p style={{ fontSize: 12, color: '#a3a3a3' }}>
            Editing {variants.length} variant{variants.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div style={{ padding: '16px 24px', maxWidth: 800, margin: '0 auto', paddingBottom: 100 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {variants.map((variant, index) => (
            <div key={variant.id} style={{
              background: 'white', borderRadius: 20, padding: 16,
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#525252' }}>Variant {index + 1}</p>
                <button
                  onClick={() => removeVariant(variant.id)}
                  style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: '#fef2f2', border: '1px solid #fecaca',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#ef4444',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                  </svg>
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Dropdown
                  label="Quality"
                  value={variant.quality}
                  options={QUALITY_OPTIONS}
                  onChange={v => updateVariantField(variant.id, 'quality', v)}
                />
                <Dropdown
                  label="Weight"
                  value={variant.weight}
                  options={WEIGHT_OPTIONS}
                  onChange={v => updateVariantField(variant.id, 'weight', v)}
                />
                <Dropdown
                  label="Quantity"
                  value={variant.qty}
                  options={QTY_OPTIONS}
                  onChange={v => updateVariantField(variant.id, 'qty', v)}
                />
              </div>
            </div>
          ))}

          {/* Add variant */}
          <button
            onClick={addVariant}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '14px 0', borderRadius: 16,
              border: '1.5px dashed #ef9121',
              background: '#fdf4e3', cursor: 'pointer',
              fontWeight: 700, fontSize: 14, color: '#ef9121',
              fontFamily: 'var(--font)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef9121" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add Variant
          </button>

          {/* Order total */}
          <div style={{
            background: 'white', borderRadius: 16, padding: 16,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <p style={{ fontSize: 16, fontWeight: 700, color: '#525252' }}>Order Total</p>
            <p style={{ fontSize: 20, fontWeight: 800, color: '#ef9121' }}>
              {orderTotal > 0
                ? '₹' + orderTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })
                : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom action bar */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        display: 'flex', gap: 12,
        padding: '16px 24px 28px',
        background: 'white', borderTop: '1px solid #f5f5f5',
        zIndex: 100,
      }}>
        <button
          onClick={() => navigate('/cart')}
          style={{
            flex: 1, padding: '14px 0', borderRadius: 100,
            border: 'none', cursor: 'pointer', fontWeight: 700,
            fontSize: 14, background: '#f2f2f2', color: '#525252',
            fontFamily: 'var(--font)',
          }}
        >
          Discard Order
        </button>
        <button
          className="btn-primary"
          onClick={handleSave}
          style={{ flex: 2, fontSize: 14 }}
        >
          Save Changes
        </button>
      </div>
    </Layout>
  );
};

export default EditOrderPage;
