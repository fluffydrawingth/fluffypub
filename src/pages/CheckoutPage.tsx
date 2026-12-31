import React, { useState, useEffect } from 'react';
import { useTheme } from '../lib/theme';
import { useCart } from '../lib/cart';
import { useRouter } from '../lib/router';
import { useAuth } from '../lib/auth';
import { useLang } from '../lib/lang';
import OrderSupport from '../components/OrderSupport';
import { api } from '../lib/api';
import { getActiveRef, clearRef } from '../lib/ref';

export default function CheckoutPage() {
  const { theme } = useTheme();
  const { items, subtotalTHB, shippingTHB, totalTHB, totalUSD, subtotalUSD, clear } = useCart();
  const { navigate } = useRouter();
  const { user } = useAuth();
  const { tRaw, currency } = useLang();
  const p = theme.primaryColor;
  const paypal = (theme as any).paypal;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<'info' | 'payment'>('info');
  const [order, setOrder] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrLoading, setQrLoading] = useState(false);
  const [slipUrl, setSlipUrl] = useState('');
  const [slipBusy, setSlipBusy] = useState(false);
  const [slipSubmitted, setSlipSubmitted] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [paypalClicked, setPaypalClicked] = useState(false);
  const [frozenTotalTHB, setFrozenTotalTHB] = useState(0);
  const [frozenTotalUSD, setFrozenTotalUSD] = useState<number | null>(null);
  const [frozenUsePayPal, setFrozenUsePayPal] = useState<boolean | null>(null);

  const hasPhysical = items.some(i => i.optionType === 'physical');
  const isDigitalOnly = !hasPhysical;

  // Affiliate code (physical-only, THB-only, min ฿200 of physical products)
  const physicalSubtotalTHB = items.filter(i => i.optionType === 'physical').reduce((s, i) => s + (i.unitPriceTHB || 0) * (i.qty || 1), 0);
  const [affCode, setAffCode] = useState('');
  const [affApplied, setAffApplied] = useState<{ code: string; discount_amount: number; affiliate_commission: number } | null>(null);
  const [affErr, setAffErr] = useState('');
  const [affBusy, setAffBusy] = useState(false);
  const affEligible = hasPhysical && currency !== 'USD' && physicalSubtotalTHB >= 200;
  const affiliateDiscount = affApplied ? Math.min(affApplied.discount_amount, physicalSubtotalTHB) : 0;

  const applyAffiliate = async () => {
    setAffErr('');
    const code = affCode.toUpperCase().trim();
    if (!code) return;
    if (!hasPhysical) { setAffErr(tRaw('โค้ดใช้ได้กับสินค้าจริงเท่านั้น', 'Codes apply to physical products only.')); return; }
    if (currency === 'USD') { setAffErr(tRaw('โค้ดใช้ได้กับการชำระเงินแบบ THB เท่านั้น', 'Codes can only be used with THB payment.')); return; }
    if (physicalSubtotalTHB < 200) { setAffErr(tRaw('ต้องมีสินค้าจริงอย่างน้อย ฿200', 'Requires at least ฿200 of physical products.')); return; }
    setAffBusy(true);
    const res = await api.validateAffiliateCode(code);
    setAffBusy(false);
    if (res?.error) { setAffErr(res.error); setAffApplied(null); return; }
    setAffApplied({ code: res.code, discount_amount: res.discount_amount, affiliate_commission: res.affiliate_commission });
  };
  const removeAffiliate = () => { setAffApplied(null); setAffCode(''); setAffErr(''); };

  // Payment method determined by currency at time of order placement (frozen after)
  const usePayPal = frozenUsePayPal ?? (currency === 'USD' && !!paypal?.enabled && !!paypal?.username && isDigitalOnly);
  const paymentMethod = usePayPal ? 'paypal' : 'promptpay';

  // PayPal link uses exact USD total (not a conversion)
  const effectiveTotalUSD = frozenTotalUSD ?? totalUSD;
  const amountUSD = effectiveTotalUSD != null ? effectiveTotalUSD.toFixed(2) : null;
  const paypalLink = paypal?.username && amountUSD
    ? `https://www.paypal.com/paypalme/${paypal.username}/${amountUSD}USD`
    : '';

  // Pre-fill from profile
  useEffect(() => {
    const token = localStorage.getItem('fluffy_token');
    if (!token) return;
    fetch('/api/users?action=me', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(profile => {
        if (profile.error || !profile.id) return;
        setFirstName(profile.first_name || profile.name?.split(' ')[0] || '');
        setLastName(profile.last_name || profile.name?.split(' ').slice(1).join(' ') || '');
        setEmail(profile.delivery_email || profile.email || '');
        setPhone(profile.phone || '');
        const sa = profile.shipping_address || {};
        setAddress(sa.address || '');
        setProvince(profile.province || sa.province || '');
        setPostalCode(profile.postal_code || sa.postal_code || '');
      })
      .catch(() => {});
  }, [user?.id]);

  // Load PromptPay QR (only for PromptPay orders)
  useEffect(() => {
    if (step !== 'payment' || !order || usePayPal) return;
    const amt = order.total_thb || order.total_amount || frozenTotalTHB;
    if (amt <= 0) return;
    setQrLoading(true);
    fetch(`/api/promptpay?amount=${amt}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('fluffy_token') || ''}` },
    }).then(r => r.json()).then(d => {
      if (d.qrDataUrl) setQrDataUrl(d.qrDataUrl);
    }).catch(() => {}).finally(() => setQrLoading(false));
  }, [step, order?.id]);

  if (items.length === 0 && step === 'info') return (
    <div style={{ textAlign: 'center', padding: '80px 24px', fontFamily: theme.fontFamily }}>
      <div style={{ fontSize: 64 }}>🛒</div>
      <h2 style={{ color: theme.textColor }}>{tRaw('ตะกร้าว่างเปล่า', 'Cart is empty')}</h2>
      <button onClick={() => navigate('/products')} style={{ background: p, color: 'white', border: 'none', cursor: 'pointer', padding: '12px 28px', borderRadius: 20, marginTop: 20, fontSize: 15, fontWeight: 700, fontFamily: theme.fontFamily }}>
        {tRaw('ไปช้อปปิ้ง', 'Shop')}
      </button>
    </div>
  );

  const inp = (label: string, val: string, set: (v: string) => void, placeholder = '', required = true, type = 'text') => (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: theme.textColor, marginBottom: 5 }}>
        {label}{required && <span style={{ color: '#ef4444' }}> *</span>}
      </label>
      <input type={type} value={val} onChange={e => set(e.target.value)} placeholder={placeholder}
        style={{ width: '100%', padding: '11px 14px', borderRadius: 12, border: `1.5px solid ${p}30`, fontSize: 14, outline: 'none', fontFamily: theme.fontFamily, boxSizing: 'border-box' as const }}
        onFocus={e => e.target.style.borderColor = p} onBlur={e => e.target.style.borderColor = p + '30'}
      />
    </div>
  );

  const placeOrder = async () => {
    setError('');
    if (currency === 'USD' && hasPhysical) {
      setError('Physical products cannot be purchased in USD. Please switch to ฿ THB to checkout.');
      return;
    }
    if (!firstName.trim()) { setError(tRaw('กรุณากรอกชื่อ', 'Please enter your first name.')); return; }
    if (!email.trim()) { setError(tRaw('กรุณากรอกอีเมล', 'Please enter your email.')); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(tRaw('กรุณาตรวจสอบอีเมล', 'Please check your email address.')); return; }
    if (hasPhysical && (!phone.trim() || !address.trim() || !province.trim())) {
      setError(tRaw('กรุณากรอกข้อมูลจัดส่งให้ครบ', 'Please fill in all shipping details.')); return;
    }
    setBusy(true);
    try {
      const result = await api.createOrder({
        items: items.map(i => ({
          productId: i.id,
          optionId: i.optionId,
          optionName: i.optionName,
          optionType: i.optionType,
          qty: i.qty,
          unitPriceTHB: i.unitPriceTHB,
          unitPriceUSD: i.unitPriceUSD ?? null,
        })),
        customerName: `${firstName} ${lastName}`.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim() || undefined,
        shippingAddress: hasPhysical ? { address: address.trim(), province: province.trim(), postal_code: postalCode.trim(), country: 'Thailand' } : undefined,
        total_thb: totalTHB,
        total_usd: totalUSD,
        shipping_thb: shippingTHB,
        subtotal_thb: subtotalTHB,
        subtotal_usd: subtotalUSD,
        payment_method: paymentMethod,
        currency,
        affiliateCode: affEligible && affApplied ? affApplied.code : undefined,
        // Fluffy Creator referral (last-click). Ignored server-side if an affiliate code
        // was applied, if there are no physical items, or if the buyer is the creator.
        refCreatorId: getActiveRef() || undefined,
      });
      if (result?.error) { setError(result.error); setBusy(false); return; }
      setFrozenTotalTHB(totalTHB);
      setFrozenTotalUSD(totalUSD);
      setFrozenUsePayPal(currency === 'USD' && !!paypal?.enabled && !!paypal?.username && isDigitalOnly);
      clear();
      clearRef(); // referral consumed on this order
      setOrder(result);
      setStep('payment');
      if (user) {
        const token = localStorage.getItem('fluffy_token') || '';
        fetch('/api/users?action=me', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            first_name: firstName, last_name: lastName, delivery_email: email,
            phone: phone || undefined, province: province || undefined, postal_code: postalCode || undefined,
            shipping_address: hasPhysical ? { address, province, postal_code: postalCode, country: 'Thailand' } : undefined,
          }),
        }).catch(() => {});
      }
    } catch (e: any) {
      setError(e.message || tRaw('เกิดข้อผิดพลาด กรุณาลองใหม่', 'Something went wrong. Please try again.'));
    }
    setBusy(false);
  };

  const uploadSlip = async (file: File) => {
    if (!order?.id) return;
    setSlipBusy(true);
    try {
      const up = await api.uploadFile(file, 'slips');
      if (up.error) { alert(tRaw('อัปโหลดไม่สำเร็จ: ', 'Upload failed: ') + up.error); setSlipBusy(false); return; }
      const tok = localStorage.getItem('fluffy_token') || '';
      const res = await fetch(`/api/orders?action=slip&id=${order.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ slip_url: up.publicUrl, access_token: order.access_token }),
      });
      let data: any = null;
      try { data = await res.json(); } catch {}
      if (data?.error) { alert(tRaw('บันทึกไม่สำเร็จ: ', 'Save failed: ') + data.error); }
      else { setSlipUrl(up.publicUrl); setSlipSubmitted(true); setShowReplace(false); }
    } catch (e: any) { alert('Error: ' + e.message); }
    setSlipBusy(false);
  };

  // ── Payment step ─────────────────────────────────────────────────────
  if (step === 'payment' && order) {
    const ref = (order.id || '').slice(-8).toUpperCase();
    const payAmt = order.total_thb || order.total_amount || frozenTotalTHB;

    // ── PayPal payment step ────────────────────────────────────────────
    if (usePayPal) {
      return (
        <div style={{ background: theme.bgColor, fontFamily: theme.fontFamily, padding: '24px 16px', minHeight: '70vh' }}>
          <style>{`@media(max-width:640px){.pg{grid-template-columns:1fr!important;}}`}</style>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: theme.textColor, marginBottom: 4 }}>🧾 Order Placed!</h1>
            <p style={{ color: '#64748b', marginBottom: 20 }}>Order: <strong style={{ color: p }}>#{ref}</strong></p>
            <div className="pg" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

              {/* PayPal button card */}
              <div style={{ background: 'white', borderRadius: 20, padding: 24, boxShadow: `0 4px 20px ${p}12`, textAlign: 'center' as const }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>🅿️</div>
                <h3 style={{ fontSize: 18, fontWeight: 900, color: '#003087', marginBottom: 6 }}>Pay with PayPal</h3>
                <div style={{ fontSize: 22, fontWeight: 900, color: theme.textColor, marginBottom: 4 }}>
                  {amountUSD != null ? `$${amountUSD} USD` : '$— USD'}
                </div>
                {paypal?.email && (
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>{paypal.email}</div>
                )}

                {paypalLink ? (
                  <a href={paypalLink} target="_blank" rel="noreferrer"
                    onClick={() => setPaypalClicked(true)}
                    style={{ display: 'block', background: '#0070ba', color: 'white', textDecoration: 'none', padding: '14px 20px', borderRadius: 14, fontSize: 15, fontWeight: 800, marginBottom: 12, boxShadow: '0 4px 16px #0070ba44' }}>
                    🅿️ Pay with PayPal →
                  </a>
                ) : (
                  <div style={{ background: '#fef3c7', borderRadius: 12, padding: '10px 14px', fontSize: 12, color: '#92400e', marginBottom: 12 }}>
                    PayPal not configured — contact admin
                  </div>
                )}

                {paypalClicked && (
                  <div style={{ background: '#eff6ff', borderRadius: 12, padding: '10px 14px', fontSize: 12, color: '#1e40af', fontWeight: 600, marginBottom: 12, lineHeight: 1.6, textAlign: 'left' as const }}>
                    ✅ Paid on PayPal? Come back here and upload your payment screenshot below so we can confirm your order.
                  </div>
                )}

                {paypal?.instructions && (
                  <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 13px', fontSize: 12, color: '#475569', marginBottom: 12, textAlign: 'left' as const, lineHeight: 1.6 }}>
                    {paypal.instructions}
                  </div>
                )}

                {/* Screenshot upload */}
                <div style={{ marginTop: 4, paddingTop: 14, borderTop: '1px solid #f3f4f6' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: theme.textColor, marginBottom: 8 }}>
                    📸 Upload Payment Screenshot
                  </div>
                  {slipSubmitted && !showReplace ? (
                    <div>
                      <div style={{ background: '#d1fae5', borderRadius: 10, padding: '10px 12px', fontSize: 12, color: '#065f46', fontWeight: 700, marginBottom: 8 }}>
                        ✅ Screenshot submitted — we'll confirm your payment shortly!
                      </div>
                      {slipUrl && <img src={slipUrl} alt="proof" style={{ width: '100%', borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 8 }} />}
                      <button onClick={() => setShowReplace(true)} style={{ width: '100%', padding: '8px', background: '#f9fafb', border: '1.5px solid #d1d5db', color: '#374151', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: theme.fontFamily }}>
                        🔄 Replace Screenshot
                      </button>
                    </div>
                  ) : (
                    <label style={{ display: 'block', cursor: slipBusy ? 'not-allowed' : 'pointer' }}>
                      <div style={{ background: '#003087' + '10', border: `2px dashed #003087` + '40', borderRadius: 12, padding: 12, fontSize: 12, color: '#003087', fontWeight: 600, textAlign: 'center' as const }}>
                        {slipBusy ? '⏳ Uploading...' : '📷 Upload PayPal payment screenshot'}
                      </div>
                      <input type="file" accept="image/*" style={{ display: 'none' }} disabled={slipBusy} onChange={e => { const f = e.target.files?.[0]; if (f) uploadSlip(f); }} />
                    </label>
                  )}
                </div>
              </div>

              {/* Steps card */}
              <div style={{ background: 'white', borderRadius: 20, padding: 22, boxShadow: `0 4px 20px ${p}12` }}>
                <h3 style={{ fontSize: 15, fontWeight: 800, color: theme.textColor, marginBottom: 14 }}>Payment Steps</h3>
                {[
                  'Click "Pay with PayPal" button',
                  `Complete your payment of ${amountUSD != null ? `$${amountUSD} USD` : 'the amount shown'} on PayPal`,
                  'Return to this page',
                  'Upload a screenshot of your PayPal payment',
                  "We'll confirm and send your download link within 24 hours 🌸",
                ].map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#0070ba', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: theme.textColor, paddingTop: 2, lineHeight: 1.5 }}>{s}</div>
                  </div>
                ))}
                <div style={{ marginTop: 16, padding: '11px 14px', background: '#eff6ff', borderRadius: 12, fontSize: 12, color: '#1e40af', lineHeight: 1.6 }}>
                  ⬇️ Your download link will be emailed to <strong>{order.customer_email}</strong> after payment is confirmed.
                </div>
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
                  {user
                    ? <button onClick={() => navigate('/account/orders')} style={{ width: '100%', padding: '11px', background: p, color: 'white', border: 'none', cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 700, fontFamily: theme.fontFamily }}>View My Orders</button>
                    : order?.access_token && <button onClick={() => navigate(`/guest-order/${order.access_token}`)} style={{ width: '100%', padding: '11px', background: p, color: 'white', border: 'none', cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 700, fontFamily: theme.fontFamily }}>📱 View My Order</button>
                  }
                  <button onClick={() => navigate('/products')} style={{ width: '100%', padding: '11px', background: 'transparent', border: `1.5px solid ${p}30`, color: p, cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 600, fontFamily: theme.fontFamily }}>Continue Shopping</button>
                </div>
              </div>
            </div>
            <OrderSupport orderRef={ref} />
          </div>
        </div>
      );
    }

    // ── PromptPay payment step ─────────────────────────────────────────
    return (
      <div style={{ background: theme.bgColor, fontFamily: theme.fontFamily, padding: '24px 16px', minHeight: '70vh' }}>
        <style>{`@media(max-width:640px){.pg{grid-template-columns:1fr!important;}}`}</style>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: theme.textColor, marginBottom: 4 }}>
            🧾 {tRaw('สั่งซื้อแล้ว!', 'Order Placed!')}
          </h1>
          <p style={{ color: '#64748b', marginBottom: 20 }}>
            {tRaw('เลขที่คำสั่งซื้อ', 'Order')}: <strong style={{ color: p }}>#{ref}</strong>
          </p>
          <div className="pg" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
            {/* QR */}
            <div style={{ background: 'white', borderRadius: 20, padding: 24, boxShadow: `0 4px 20px ${p}12`, textAlign: 'center' as const }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: theme.textColor, marginBottom: 4 }}>💳 PromptPay</h3>
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>{tRaw('สแกนด้วยแอปธนาคาร', 'Scan with banking app')}</p>
              {qrLoading
                ? <div style={{ width: 200, height: 200, margin: '0 auto', background: '#f3f4f6', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>⏳</div>
                : qrDataUrl
                  ? <img src={qrDataUrl} alt="QR" style={{ width: 200, height: 200, margin: '0 auto', display: 'block', borderRadius: 12 }} />
                  : <div style={{ background: '#fef3c7', borderRadius: 12, padding: 16, fontSize: 13, color: '#92400e' }}>{tRaw('ไม่พบ PROMPTPAY_ID', 'Set PROMPTPAY_ID in Vercel env')}</div>
              }
              <div style={{ marginTop: 10, fontSize: 18, fontWeight: 900, color: theme.textColor }}>฿{Number(payAmt).toLocaleString('th-TH')}</div>

              {/* Bank Transfer (optional backup) — only extra info under the QR, same flow */}
              {(theme as any).bankTransfer?.enabled && (
                <div style={{ marginTop: 14, background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 12, padding: '12px 14px', textAlign: 'left' as const }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: theme.textColor, marginBottom: 6 }}>
                    🏦 {tRaw('สแกน QR ไม่ได้? โอนผ่านธนาคาร (ทางเลือก)', "Can't scan the QR? Bank Transfer (optional)")}
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.7 }}>
                    {(theme as any).bankTransfer?.bank_name && <div><b>{tRaw('ธนาคาร','Bank')}:</b> {(theme as any).bankTransfer.bank_name}</div>}
                    {(theme as any).bankTransfer?.account_name && <div><b>{tRaw('ชื่อบัญชี','Account Name')}:</b> {(theme as any).bankTransfer.account_name}</div>}
                    {(theme as any).bankTransfer?.account_number && <div><b>{tRaw('เลขบัญชี','Account Number')}:</b> {(theme as any).bankTransfer.account_number}</div>}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>
                    {tRaw('กรุณาอัปโหลดสลิปหลังโอนเงิน', 'Please upload your payment slip after payment.')}
                  </div>
                </div>
              )}

              {/* Slip upload */}
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f3f4f6' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: theme.textColor, marginBottom: 8 }}>{tRaw('อัปโหลดสลิป', 'Upload Slip')}</div>
                {slipSubmitted && !showReplace ? (
                  <div>
                    <div style={{ background: '#ede9fe', borderRadius: 10, padding: '10px 12px', fontSize: 12, color: '#5b21b6', fontWeight: 700, marginBottom: 8 }}>
                      🕐 {tRaw('ส่งหลักฐานแล้ว — รอแอดมินยืนยัน', 'Payment proof submitted. Waiting for review.')}
                    </div>
                    {slipUrl && <img src={slipUrl} alt="slip" style={{ width: '100%', borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 8 }} />}
                    <button onClick={() => setShowReplace(true)} style={{ width: '100%', padding: '8px', background: '#f9fafb', border: '1.5px solid #d1d5db', color: '#374151', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: theme.fontFamily }}>
                      🔄 {tRaw('เปลี่ยนสลิป', 'Replace Payment Slip')}
                    </button>
                  </div>
                ) : (
                  <div>
                    {showReplace && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: 12, color: '#5b21b6', fontWeight: 600 }}>
                        <span>🔄 {tRaw('กำลังเปลี่ยนสลิป', 'Replacing slip')}</span>
                        <button onClick={() => setShowReplace(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7c3aed', fontSize: 12, fontWeight: 700, fontFamily: theme.fontFamily }}>✕</button>
                      </div>
                    )}
                    <label style={{ display: 'block', cursor: slipBusy ? 'not-allowed' : 'pointer' }}>
                      <div style={{ background: p + '12', border: `2px dashed ${p}40`, borderRadius: 12, padding: 12, fontSize: 12, color: p, fontWeight: 600, textAlign: 'center' as const }}>
                        {slipBusy ? '⏳...' : `📷 ${tRaw('อัปโหลดสลิปการโอนเงิน', 'Upload transfer slip')}`}
                      </div>
                      <input type="file" accept="image/*" style={{ display: 'none' }} disabled={slipBusy} onChange={e => { const f = e.target.files?.[0]; if (f) uploadSlip(f); }} />
                    </label>
                  </div>
                )}
              </div>
            </div>
            {/* Instructions */}
            <div style={{ background: 'white', borderRadius: 20, padding: 22, boxShadow: `0 4px 20px ${p}12` }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: theme.textColor, marginBottom: 14 }}>{tRaw('วิธีชำระเงิน', 'Payment Steps')}</h3>
              {[
                tRaw('สแกน QR Code', 'Scan QR Code'),
                tRaw(`โอนเงิน ฿${Number(payAmt).toLocaleString('th-TH')} บาท`, `Transfer ฿${Number(payAmt).toLocaleString('th-TH')} THB`),
                tRaw('ถ่ายสลิปและอัปโหลด', 'Screenshot slip and upload'),
                tRaw('รอการยืนยันจากร้านค้า', 'Wait for confirmation'),
              ].map((s, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', background: p, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                  <div style={{ fontSize: 13, color: theme.textColor, paddingTop: 2, lineHeight: 1.5 }}>{s}</div>
                </div>
              ))}
              <div style={{ marginTop: 16, padding: '11px 14px', background: p + '10', borderRadius: 12, fontSize: 12, color: theme.textColor }}>
                {hasPhysical ? tRaw('📦 จัดส่งภายใน 3 วันทำการหลังยืนยันการชำระเงิน', '📦 Ships within 3 business days after we confirm payment.')
                  : tRaw('⬇️ ลิงค์ดาวน์โหลดส่งทางอีเมลหลังยืนยัน', '⬇️ Download link emailed after payment confirmed.')}
              </div>
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
                {user
                  ? <button onClick={() => navigate('/account/orders')} style={{ width: '100%', padding: '11px', background: p, color: 'white', border: 'none', cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 700, fontFamily: theme.fontFamily }}>{tRaw('ดูคำสั่งซื้อ', 'View Orders')}</button>
                  : order?.access_token && <button onClick={() => navigate(`/guest-order/${order.access_token}`)} style={{ width: '100%', padding: '11px', background: p, color: 'white', border: 'none', cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 700, fontFamily: theme.fontFamily }}>📱 {tRaw('ดูคำสั่งซื้อ', 'View My Order')}</button>
                }
                <button onClick={() => navigate('/products')} style={{ width: '100%', padding: '11px', background: 'transparent', border: `1.5px solid ${p}30`, color: p, cursor: 'pointer', borderRadius: 14, fontSize: 13, fontWeight: 600, fontFamily: theme.fontFamily }}>{tRaw('ช้อปต่อ', 'Continue Shopping')}</button>
              </div>
            </div>
          </div>
          <OrderSupport orderRef={ref} />
        </div>
      </div>
    );
  }

  // ── Info step ─────────────────────────────────────────────────────────
  const isUSD = currency === 'USD';
  const displayTotal = isUSD && totalUSD != null ? `$${totalUSD.toFixed(2)} USD` : `฿${totalTHB.toLocaleString('th-TH')}`;
  const displaySubtotal = isUSD && subtotalUSD != null ? `$${subtotalUSD.toFixed(2)}` : `฿${subtotalTHB.toLocaleString('th-TH')}`;

  return (
    <div style={{ background: theme.bgColor, minHeight: '70vh', fontFamily: theme.fontFamily }}>
      <style>{`@media(max-width:640px){.cg2{grid-template-columns:1fr!important;}.cs2{position:static!important;}.cn{grid-template-columns:1fr!important;}}`}</style>
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '24px 16px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: theme.textColor, marginBottom: 20 }}>{tRaw('ชำระเงิน', 'Checkout')} 🛍️</h1>

        <div className="cg2" style={{ display: 'grid', gridTemplateColumns: '1fr 290px', gap: 20, alignItems: 'start' }}>
          {/* Form */}
          <div style={{ background: 'white', borderRadius: 20, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: theme.textColor, marginBottom: 16 }}>
              {user ? `👤 ${tRaw('ข้อมูลของคุณ', 'Your Info')}` : `🛒 ${tRaw('ข้อมูลผู้ซื้อ', 'Guest Checkout')}`}
            </h3>
            <div className="cn" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>{inp(tRaw('ชื่อ', 'First Name'), firstName, setFirstName, tRaw('ชื่อ', 'First name'))}</div>
              <div>{inp(tRaw('นามสกุล', 'Last Name'), lastName, setLastName, tRaw('นามสกุล', 'Last name'), false)}</div>
            </div>
            {inp(tRaw('อีเมล', 'Email'), email, setEmail, 'your@email.com', true, 'email')}

            {hasPhysical && (
              <>
                <h4 style={{ fontSize: 13, fontWeight: 800, color: theme.textColor, margin: '14px 0 12px' }}>📦 {tRaw('ที่อยู่จัดส่ง', 'Shipping Address')}</h4>
                {inp(tRaw('เบอร์โทร', 'Phone'), phone, setPhone, '08x-xxx-xxxx')}
                {inp(tRaw('ที่อยู่', 'Address'), address, setAddress, tRaw('บ้านเลขที่ ถนน', 'Street address'))}
                <div className="cn" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>{inp(tRaw('จังหวัด', 'Province'), province, setProvince, tRaw('กรุงเทพฯ', 'Bangkok'))}</div>
                  <div>{inp(tRaw('รหัสไปรษณีย์', 'Postal Code'), postalCode, setPostalCode, '10000', false)}</div>
                </div>
              </>
            )}

            {affEligible && (
              <div style={{ marginTop: 14, borderTop: `1px solid ${p}15`, paddingTop: 14 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 800, color: theme.textColor, marginBottom: 8 }}>
                  🤝 {tRaw('โค้ด Fluffy Creator', 'Fluffy Creator Code')} <span style={{ color: '#9ca3af', fontWeight: 500 }}>({tRaw('ไม่บังคับ', 'optional')})</span>
                </label>
                {affApplied ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#d1fae5', border: '1.5px solid #6ee7b7', borderRadius: 12, padding: '10px 14px' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#065f46' }}>✓ {affApplied.code} · −฿{affiliateDiscount}</span>
                    <button onClick={removeAffiliate} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 12, fontWeight: 700 }}>{tRaw('ลบ', 'Remove')}</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={affCode} onChange={e => setAffCode(e.target.value.toUpperCase())} placeholder={tRaw('กรอกโค้ด', 'Enter code')} maxLength={10}
                      style={{ flex: 1, padding: '10px 13px', borderRadius: 12, border: `1.5px solid ${p}30`, fontSize: 14, outline: 'none', fontFamily: theme.fontFamily, textTransform: 'uppercase', boxSizing: 'border-box' }} />
                    <button onClick={applyAffiliate} disabled={affBusy || !affCode.trim()}
                      style={{ padding: '10px 18px', borderRadius: 12, border: 'none', cursor: affBusy || !affCode.trim() ? 'not-allowed' : 'pointer', background: affBusy || !affCode.trim() ? '#e2e8f0' : p, color: affBusy || !affCode.trim() ? '#94a3b8' : 'white', fontSize: 13, fontWeight: 800, fontFamily: theme.fontFamily }}>
                      {affBusy ? '…' : tRaw('ใช้', 'Apply')}
                    </button>
                  </div>
                )}
                {affErr && <div style={{ fontSize: 12, color: '#dc2626', fontWeight: 600, marginTop: 6 }}>⚠️ {affErr}</div>}
              </div>
            )}

            {isUSD && !isDigitalOnly && (
              <div style={{ background: '#fef3c7', borderRadius: 10, padding: '9px 13px', marginBottom: 12, fontSize: 12, color: '#92400e', fontWeight: 600 }}>
                ⚠️ Physical book orders must be paid via PromptPay (THB). Switch to ฿ THB currency for physical items.
              </div>
            )}

            {error && <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: 11, padding: '9px 13px', marginBottom: 14, fontSize: 13, color: '#dc2626', fontWeight: 600 }}>⚠️ {error}</div>}
            <button onClick={placeOrder} disabled={busy}
              style={{ width: '100%', padding: '14px', background: busy ? p + '88' : p, color: 'white', border: 'none', cursor: busy ? 'wait' : 'pointer', borderRadius: 16, fontSize: 15, fontWeight: 800, fontFamily: theme.fontFamily, boxShadow: `0 6px 20px ${p}40`, marginTop: 4 }}>
              {busy ? '⏳...' : usePayPal ? 'Place Order & Pay with PayPal →' : tRaw('สั่งซื้อ & ดู QR →', 'Place Order & Pay →')}
            </button>
          </div>

          {/* Summary */}
          <div className="cs2" style={{ background: 'white', borderRadius: 18, padding: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', position: 'sticky' as const, top: 80 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: theme.textColor, marginBottom: 14 }}>{tRaw('สรุปคำสั่งซื้อ', 'Summary')}</h3>
            {items.map((i, idx) => {
              const linePrice = isUSD && i.unitPriceUSD != null
                ? `$${(i.unitPriceUSD * i.qty).toFixed(2)}`
                : `฿${(i.unitPriceTHB * i.qty).toLocaleString('th-TH')}`;
              return (
                <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 9 }}>
                  <span style={{ fontSize: 22, flexShrink: 0 }}>{i.image}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: theme.textColor, overflow: 'hidden', whiteSpace: 'nowrap' as const, textOverflow: 'ellipsis' }}>{i.title}</div>
                    <div style={{ fontSize: 10, color: '#6b7280' }}>{i.optionName} × {i.qty}</div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, color: theme.textColor, flexShrink: 0 }}>{linePrice}</span>
                </div>
              );
            })}
            <div style={{ height: 1, background: p + '15', margin: '10px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: theme.textColor + '88', marginBottom: 4 }}>
              <span>{tRaw('ราคาสินค้า', 'Subtotal')}</span>
              <span>{displaySubtotal}</span>
            </div>
            {!isUSD && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: theme.textColor + '88', marginBottom: 4 }}>
                <span>{tRaw('ค่าจัดส่ง', 'Shipping')}</span>
                <span style={{ color: shippingTHB === 0 ? '#10b981' : 'inherit', fontWeight: 600 }}>
                  {shippingTHB === 0 ? tRaw('ฟรี', 'Free') : `฿${shippingTHB}`}
                </span>
              </div>
            )}
            {affiliateDiscount > 0 && !isUSD && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#059669', fontWeight: 700, marginBottom: 4 }}>
                <span>{tRaw('ส่วนลด Fluffy Creator', 'Fluffy Creator discount')} ({affApplied?.code})</span>
                <span>−฿{affiliateDiscount.toLocaleString('th-TH')}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, color: theme.textColor, fontSize: 17, marginTop: 8, paddingTop: 8, borderTop: `1px solid ${p}15` }}>
              <span>{tRaw('ยอดรวม', 'Total')}</span>
              <span style={{ color: p }}>{isUSD && totalUSD != null ? displayTotal : `฿${Math.max(0, totalTHB - affiliateDiscount).toLocaleString('th-TH')}`}</span>
            </div>
            {isUSD && usePayPal && (
              <div style={{ marginTop: 8, fontSize: 11, color: '#0070ba', fontWeight: 600, textAlign: 'center' as const }}>
                🅿️ Payment via PayPal
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
