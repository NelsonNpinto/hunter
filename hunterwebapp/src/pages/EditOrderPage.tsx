import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCartItems, updateVariants } from '../store/slices/cartSlice';
import type { CartVariant } from '../store/slices/cartSlice';

const EditOrderPage: React.FC = () => {
  const { cartItemId } = useParams<{ cartItemId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const item = cartItems.find(i => i.id === cartItemId);
  const [variants, setVariants] = useState<CartVariant[]>(item?.variants || []);

  useEffect(() => {
    if (item) setVariants(item.variants.map(v => ({ ...v })));
  }, [item?.id]);

  if (!item) {
    return (
      <Layout>
        <TopBar title="Edit Order" onBack={() => navigate('/cart')} />
        <div style={{ padding: 24, textAlign: 'center', color: '#a3a3a3' }}>Item not found</div>
      </Layout>
    );
  }

  const updateVariant = (index: number, field: keyof CartVariant, value: string | number) => {
    setVariants(prev => prev.map((v, i) => i === index ? { ...v, [field]: value } : v));
  };

  const removeVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };

  const addVariant = () => {
    setVariants(prev => [...prev, {
      id: `new_${Date.now()}`,
      metal: '',
      quality: '',
      weight: '',
      qty: 1,
    }]);
  };

  const handleSave = () => {
    dispatch(updateVariants({ cartItemId: item.id, variants }));
    navigate('/cart');
  };

  return (
    <Layout>
      <TopBar title={`Edit: ${item.productName}`} onBack={() => navigate('/cart')} />
      <div style={{ padding: '24px 28px', maxWidth: 800, margin: '0 auto' }}>
        <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 20 }}>
            VARIANTS
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Header */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 80px 40px', gap: 8 }}>
              {['Metal', 'Quality', 'Weight', 'Qty', ''].map(h => (
                <div key={h} style={{ fontSize: 12, fontWeight: 700, color: '#a3a3a3', padding: '0 4px' }}>{h}</div>
              ))}
            </div>

            {variants.map((variant, index) => (
              <div key={variant.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 80px 40px', gap: 8, alignItems: 'center' }}>
                <input
                  value={variant.metal}
                  onChange={e => updateVariant(index, 'metal', e.target.value)}
                  placeholder="Gold"
                  style={{
                    border: '1px solid #e9e9e9',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 14,
                    outline: 'none',
                    color: '#525252',
                  }}
                />
                <input
                  value={variant.quality}
                  onChange={e => updateVariant(index, 'quality', e.target.value)}
                  placeholder="18K"
                  style={{
                    border: '1px solid #e9e9e9',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 14,
                    outline: 'none',
                    color: '#525252',
                  }}
                />
                <input
                  value={variant.weight}
                  onChange={e => updateVariant(index, 'weight', e.target.value)}
                  placeholder="5.5"
                  style={{
                    border: '1px solid #e9e9e9',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 14,
                    outline: 'none',
                    color: '#525252',
                  }}
                />
                <input
                  type="number"
                  min={1}
                  value={variant.qty}
                  onChange={e => updateVariant(index, 'qty', parseInt(e.target.value) || 1)}
                  style={{
                    border: '1px solid #e9e9e9',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 14,
                    outline: 'none',
                    color: '#525252',
                    textAlign: 'center',
                  }}
                />
                <button
                  onClick={() => removeVariant(index)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ef4444',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
            <button onClick={addVariant} style={{ flex: 1, padding: '12px 24px', borderRadius: 100, border: '2px dashed #e9e9e9', cursor: 'pointer', fontWeight: 600, fontSize: 14, color: '#a3a3a3', background: 'white', fontFamily: 'var(--font)' }}>
              + Add Variant
            </button>
            <button className="btn-primary" onClick={handleSave} style={{ flex: 2 }}>Save Changes</button>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default EditOrderPage;
