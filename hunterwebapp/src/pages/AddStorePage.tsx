import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch } from '../store/hooks';
import { addCustomer } from '../store/slices/customersSlice';
import { customersApi } from '../services/api';

const STEPS = ['Business Info', 'Contact Info', 'Financial Info'];

const inputStyle = (focused: boolean) => ({
  border: `1px solid ${focused ? '#ef9121' : '#e9e9e9'}`,
  borderRadius: 12,
  padding: '12px 16px',
  fontSize: 15,
  outline: 'none',
  width: '100%',
  background: 'white',
  color: '#525252',
  transition: 'border-color 0.15s',
});

const selectStyle = {
  border: '1px solid #e9e9e9',
  borderRadius: 12,
  padding: '12px 16px',
  fontSize: 15,
  outline: 'none',
  width: '100%',
  background: 'white',
  color: '#525252',
};

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 6 }}>
    {children}
  </label>
);

const AddStorePage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_name: '',
    customer_code: '',
    customer_type: 'Retailer',
    price_tier: 'A',
    city: '',
    address: '',
    contact_person: '',
    phone: '',
    email: '',
    gst_number: '',
    pan_number: '',
    credit_limit: '',
    credit_days: '',
    margin_pct: '',
  });

  const set = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 1) {
      if (!form.customer_name || !form.customer_code || !form.city) {
        setError('Please fill in all required fields');
        return;
      }
    }
    if (step === 2) {
      if (!form.contact_person || !form.phone) {
        setError('Please fill in all required fields');
        return;
      }
    }
    setError('');
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await customersApi.create({
        customer_name: form.customer_name,
        customer_code: form.customer_code,
        customer_type: form.customer_type,
        price_tier: form.price_tier,
        city: form.city,
        address: form.address,
        contact_person: form.contact_person,
        phone: form.phone,
        email: form.email,
        gst_number: form.gst_number || undefined,
        pan_number: form.pan_number || undefined,
        credit_limit: parseFloat(form.credit_limit) || 0,
        credit_days: parseInt(form.credit_days) || 0,
        margin_pct: parseFloat(form.margin_pct) || 0,
      });
      dispatch(addCustomer(res.data));
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to create store. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <TopBar title="Add Store" onBack={() => step === 1 ? navigate('/') : setStep(step - 1)} />
      <div style={{ padding: '24px 28px', maxWidth: 640, margin: '0 auto' }}>
        {/* Progress Indicator */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 32, alignItems: 'center' }}>
          {STEPS.map((label, i) => (
            <React.Fragment key={label}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: i + 1 <= step ? 'linear-gradient(135deg, #db8310, #f8d57c)' : '#e9e9e9',
                  color: i + 1 <= step ? 'white' : '#a3a3a3',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: 14,
                  transition: 'all 0.3s',
                }}>
                  {i + 1 < step ? '✓' : i + 1}
                </div>
                <span style={{
                  fontSize: 13, fontWeight: 600,
                  color: i + 1 === step ? '#525252' : '#a3a3a3',
                }}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ flex: 1, height: 2, background: i + 1 < step ? '#ef9121' : '#e9e9e9', borderRadius: 1 }} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div style={{ background: 'white', borderRadius: 24, padding: 32, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          {/* Step 1 */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#525252', marginBottom: 4 }}>Business Information</h2>
              <div>
                <Label>Customer Name *</Label>
                <input value={form.customer_name} onChange={e => set('customer_name', e.target.value)} onFocus={() => setFocused('customer_name')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'customer_name')} placeholder="Store Name" />
              </div>
              <div>
                <Label>Customer Code *</Label>
                <input value={form.customer_code} onChange={e => set('customer_code', e.target.value)} onFocus={() => setFocused('customer_code')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'customer_code')} placeholder="STORE001" />
              </div>
              <div>
                <Label>Customer Type</Label>
                <select value={form.customer_type} onChange={e => set('customer_type', e.target.value)} style={selectStyle}>
                  <option>Retailer</option>
                  <option>Wholesaler</option>
                  <option>Distributor</option>
                </select>
              </div>
              <div>
                <Label>Price Tier</Label>
                <select value={form.price_tier} onChange={e => set('price_tier', e.target.value)} style={selectStyle}>
                  <option>A</option>
                  <option>B</option>
                  <option>C</option>
                  <option>D</option>
                </select>
              </div>
              <div>
                <Label>City *</Label>
                <input value={form.city} onChange={e => set('city', e.target.value)} onFocus={() => setFocused('city')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'city')} placeholder="Mumbai" />
              </div>
              <div>
                <Label>Address</Label>
                <input value={form.address} onChange={e => set('address', e.target.value)} onFocus={() => setFocused('address')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'address')} placeholder="123 Main Street" />
              </div>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#525252', marginBottom: 4 }}>Contact Information</h2>
              <div>
                <Label>Contact Person *</Label>
                <input value={form.contact_person} onChange={e => set('contact_person', e.target.value)} onFocus={() => setFocused('contact_person')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'contact_person')} placeholder="John Doe" />
              </div>
              <div>
                <Label>Phone *</Label>
                <input value={form.phone} onChange={e => set('phone', e.target.value)} onFocus={() => setFocused('phone')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'phone')} placeholder="+91 98765 43210" />
              </div>
              <div>
                <Label>Email</Label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} onFocus={() => setFocused('email')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'email')} placeholder="store@example.com" />
              </div>
              <div>
                <Label>GST Number (optional)</Label>
                <input value={form.gst_number} onChange={e => set('gst_number', e.target.value)} onFocus={() => setFocused('gst')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'gst')} placeholder="22AAAAA0000A1Z5" />
              </div>
              <div>
                <Label>PAN Number (optional)</Label>
                <input value={form.pan_number} onChange={e => set('pan_number', e.target.value)} onFocus={() => setFocused('pan')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'pan')} placeholder="AAAAA0000A" />
              </div>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#525252', marginBottom: 4 }}>Financial Information</h2>
              <div>
                <Label>Credit Limit (₹)</Label>
                <input type="number" value={form.credit_limit} onChange={e => set('credit_limit', e.target.value)} onFocus={() => setFocused('credit_limit')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'credit_limit')} placeholder="50000" />
              </div>
              <div>
                <Label>Credit Days</Label>
                <input type="number" value={form.credit_days} onChange={e => set('credit_days', e.target.value)} onFocus={() => setFocused('credit_days')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'credit_days')} placeholder="30" />
              </div>
              <div>
                <Label>Margin %</Label>
                <input type="number" value={form.margin_pct} onChange={e => set('margin_pct', e.target.value)} onFocus={() => setFocused('margin_pct')} onBlur={() => setFocused(null)} style={inputStyle(focused === 'margin_pct')} placeholder="15" />
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: 16, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', color: '#ef4444', fontSize: 14 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            {step > 1 && (
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setStep(step - 1)}>Previous</button>
            )}
            {step < 3 ? (
              <button className="btn-primary" style={{ flex: 2 }} onClick={handleNext}>Next</button>
            ) : (
              <button className="btn-primary" style={{ flex: 2 }} onClick={handleSubmit} disabled={loading}>
                {loading ? 'Creating...' : 'Create Store'}
              </button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AddStorePage;
