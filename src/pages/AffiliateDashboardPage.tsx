import React, { useState, useEffect } from 'react';
import { useTheme } from '../lib/theme';
import { useRouter } from '../lib/router';
import { useAuth } from '../lib/auth';
import { useLang } from '../lib/lang';
import { api } from '../lib/api';

const thb = (n: number) => `฿${Number(n || 0).toLocaleString('th-TH')}`;
const MONTHS = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const STATUS_LABEL: Record<string, { t: string; c: string; bg: string }> = {
  pending_payment:   { t: 'Pending Payment',   c: '#d97706', bg: '#fef3c7' },
  payment_submitted: { t: 'Payment Submitted', c: '#2563eb', bg: '#dbeafe' },
  paid:              { t: 'Paid',              c: '#0d9488', bg: '#ccfbf1' },
  packing:           { t: 'Packing',           c: '#7c3aed', bg: '#ede9fe' },
  shipped:           { t: 'Shipped',           c: '#0891b2', bg: '#cffafe' },
  delivered:         { t: 'Delivered',         c: '#059669', bg: '#d1fae5' },
  cancelled:         { t: 'Cancelled',         c: '#dc2626', bg: '#fee2e2' },
};

export default function AffiliateDashboardPage() {
  const { theme } = useTheme();
  const { navigate } = useRouter();
  const { user } = useAuth();
  const { tRaw } = useLang();
  const p = theme.primaryColor;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  // Time filter + collapsible/section state
  const [range, setRange] = useState<'7'|'30'|'90'|'all'|'month'>('month');
  const now = new Date();
  const [fMonth, setFMonth] = useState(now.getMonth() + 1);
  const [fYear, setFYear] = useState(now.getFullYear());
  const [openSec, setOpenSec] = useState<Record<string, boolean>>({ physical: false, digital: false, payout: false });
  const [shown, setShown] = useState<Record<string, number>>({ physical: 5, digital: 5, payout: 5 });
  const toggleSec = (k: string) => setOpenSec(s => ({ ...s, [k]: !s[k] }));
  const inRange = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr); const t = d.getTime();
    if (range === 'all') return true;
    if (range === 'month') return d.getMonth() + 1 === fMonth && d.getFullYear() === fYear;
    const days = Number(range);
    return t >= Date.now() - days * 86400000;
  };

  // Payout account form
  const [acct, setAcct] = useState({ payout_account_name:'', payout_bank_name:'', payout_account_number:'', payout_payment_method:'Bank Transfer', payout_note:'' });
  const [acctMsg, setAcctMsg] = useState('');
  const [acctSaving, setAcctSaving] = useState(false);

  // Fluffy Creator profile (shown on the Community creator page)
  const [cp, setCp] = useState({ creator_bio:'', creator_tiktok:'', creator_instagram:'', creator_youtube:'', creator_website:'' });
  const [avatar, setAvatar] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [cpMsg, setCpMsg] = useState('');
  const [cpSaving, setCpSaving] = useState(false);

  useEffect(() => {
    api.me().then((d: any) => {
      if (d && !d.error) {
        const cr = d.social_links?.creator || {};
        setCp({
          creator_bio: cr.bio || '', creator_tiktok: cr.tiktok || '',
          creator_instagram: cr.instagram || '', creator_youtube: cr.youtube || '',
          creator_website: cr.website || '',
        });
        setAvatar(d.avatar_url || '');
      }
    }).catch(() => {});
  }, []);

  const uploadAvatar = async (file: File) => {
    setAvatarUploading(true);
    const r: any = await api.uploadFile(file, 'avatars').catch(() => null);
    setAvatarUploading(false);
    const url = r?.publicUrl || r?.url;
    if (url) setAvatar(url);
    else setCpMsg('⚠️ Upload failed');
  };

  const saveCp = async () => {
    setCpSaving(true); setCpMsg('');
    const res = await api.updateMe({ ...cp, avatar_url: avatar || null });
    setCpSaving(false);
    setCpMsg(res?.error ? ('⚠️ ' + res.error) : '✓ Saved');
    setTimeout(() => setCpMsg(''), 3000);
  };

  useEffect(() => {
    if (!user) return;
    // Server-authoritative access: getMyAffiliate returns data only if the profile's
    // affiliate_enabled is true (checked server-side via the DB). If it errors (403),
    // the user genuinely isn't an affiliate → send them to their account page.
    api.getMyAffiliate().then(d => {
      if (!d || d.error) { navigate('/account'); return; }
      setData(d);
      if (d?.payoutAccount) setAcct(a => ({ ...a, ...Object.fromEntries(Object.entries(d.payoutAccount).map(([k,v]) => [k, v || (k==='payout_payment_method'?'Bank Transfer':'')])) }) as any);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user]);

  const saveAcct = async () => {
    setAcctSaving(true); setAcctMsg('');
    const res = await api.updatePayoutAccount(acct);
    setAcctSaving(false);
    setAcctMsg(res?.error ? ('⚠️ ' + res.error) : '✓ Saved');
    setTimeout(() => setAcctMsg(''), 3000);
  };

  if (!user) return null;
  if (loading) return <div style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center', fontSize:32 }}>⏳</div>;

  const codes = data?.codes || [];
  const allOrders = data?.orders || [];
  const allDigital = data?.digitalCommissions || [];
  const allPayouts = data?.payouts || [];
  // Digital status: 🟡 Pending → 🟠 Eligible (confirmed) → 🟢 Paid
  const dcStatus: Record<string,{c:string,bg:string,t:string,tip:string}> = {
    pending:  {c:'#92400e',bg:'#fef3c7',t:`🟡 ${tRaw('รอตรวจสอบ','Pending')}`,   tip: tRaw('มีคำสั่งซื้อแต่ยังไม่เข้าเงื่อนไข','Order exists but not eligible yet.')},
    confirmed:{c:'#9a3412',bg:'#ffedd5',t:`🟠 ${tRaw('เข้าเงื่อนไข','Eligible')}`, tip: tRaw('ยืนยันแล้ว รอจ่ายเงิน','Confirmed and waiting for payout.')},
    paid:     {c:'#065f46',bg:'#d1fae5',t:`🟢 ${tRaw('จ่ายแล้ว','Paid')}`,        tip: tRaw('โอนค่าคอมมิชชันแล้ว','Commission has been transferred.')},
    cancelled:{c:'#991b1b',bg:'#fee2e2',t:`${tRaw('ยกเลิก','Cancelled')}`,        tip: tRaw('คำสั่งซื้อถูกยกเลิก','Order was cancelled.')},
  };

  // Filter all data by the selected time range
  const orders = allOrders.filter((o:any) => inRange(o.created_at));
  const digitalCommissions = allDigital.filter((c:any) => inRange(c.created_at));
  const payouts = allPayouts.filter((py:any) => range === 'all' ? true : range === 'month' ? (py.month === fMonth && py.year === fYear) : inRange(new Date(py.year, (py.month||1)-1, 15).toISOString()));

  // Reactive summary computed from the filtered period
  const physEarned = orders.filter((o:any)=>o.status==='delivered');
  const eligibleComm = physEarned.reduce((s:number,o:any)=>s+Number(o.affiliate_commission_thb||0),0)
    + digitalCommissions.filter((c:any)=>['confirmed','paid'].includes(c.status)).reduce((s:number,c:any)=>s+Number(c.commission_amount||0),0);
  const paidComm = physEarned.filter((o:any)=>o.affiliate_paid_at).reduce((s:number,o:any)=>s+Number(o.affiliate_commission_thb||0),0)
    + digitalCommissions.filter((c:any)=>c.status==='paid').reduce((s:number,c:any)=>s+Number(c.commission_amount||0),0);
  const pendingPayout = eligibleComm - paidComm;
  const waiting = orders.filter((o:any)=>o.status!=='delivered'&&o.status!=='cancelled').reduce((s:number,o:any)=>s+Number(o.affiliate_commission_thb||0),0)
    + digitalCommissions.filter((c:any)=>c.status==='pending').reduce((s:number,c:any)=>s+Number(c.commission_amount||0),0);

  const cards = [
    { label: tRaw('คำสั่งซื้อที่แนะนำ','Recommended orders'), value: orders.length + digitalCommissions.length, icon:'📦', color:'#10b981' },
    { label: tRaw('คอมมิชชันที่เข้าเงื่อนไข','Eligible commission'), value: thb(eligibleComm), icon:'💰', color:'#f59e0b' },
    { label: tRaw('รอจ่าย','Pending payout'), value: thb(pendingPayout), icon:'🏦', color:'#8b5cf6' },
    { label: tRaw('กำลังรอเข้าเงื่อนไข','Waiting for payout'), value: thb(waiting), icon:'⏳', color:'#ef4444' },
    { label: tRaw('จ่ายแล้ว','Paid commission'), value: thb(paidComm), icon:'✅', color:'#06b6d4' },
  ];

  // Compact "this period" summary
  const physCount = orders.length, digCount = digitalCommissions.length;

  return (
    <div style={{ minHeight:'100vh', background:'#f8fafc', fontFamily:theme.fontFamily }}>
      <div style={{ maxWidth:980, margin:'0 auto', padding:'32px 24px 60px' }}>
        <button onClick={() => navigate('/account')} style={{ background:'none', border:'none', cursor:'pointer', color:'#64748b', fontSize:14, fontWeight:600, padding:'0 0 20px', display:'flex', alignItems:'center', gap:6 }}>
          ← {tRaw('กลับ', 'Back')}
        </button>

        <h1 style={{ fontSize:24, fontWeight:900, color:'#1e293b', marginBottom:6 }}>🤝 {tRaw('แดชบอร์ด Fluffy Creator','Fluffy Creator Dashboard')}</h1>
        <p style={{ fontSize:13, color:'#94a3b8', marginBottom:16 }}>{tRaw('ค่าคอมมิชชันได้รับจากการขายสินค้าที่เข้าเงื่อนไข และนับหลังได้รับอนุมัติเท่านั้น','Commission applies only to eligible Fluffy Pub products, and counts only after your approval date.')}</p>

        {/* How commission works — physical (code) + digital (community ?ref= links) */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:24 }}>
          <div style={{ background:'white', borderRadius:14, padding:'14px 16px', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', borderLeft:'4px solid #f59e0b' }}>
            <div style={{ fontSize:13, fontWeight:800, color:'#1e293b', marginBottom:4 }}>📦 {tRaw('สินค้าจัดส่ง (ใช้โค้ด)','Physical products (your code)')}</div>
            <div style={{ fontSize:12, color:'#64748b', lineHeight:1.6 }}>{tRaw('ลูกค้าใส่โค้ดของคุณตอนชำระเงิน → ลูกค้าลด ฿10 ต่อคำสั่งซื้อ คุณได้ 6% ของราคาสมุดระบายสีทุกเล่ม','Customer enters your code at checkout → ฿10 off their order, and you earn 6% of the price of every coloring book.')}</div>
          </div>
          <div style={{ background:'white', borderRadius:14, padding:'14px 16px', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', borderLeft:'4px solid #8b5cf6' }}>
            <div style={{ fontSize:13, fontWeight:800, color:'#1e293b', marginBottom:4 }}>💾 {tRaw('สินค้าดิจิทัล (ลิงก์จากโพสต์)','Digital products (community links)')}</div>
            <div style={{ fontSize:12, color:'#64748b', lineHeight:1.6 }}>{tRaw('ลิงก์สินค้าจากโพสต์ชุมชนของคุณจะมี ?ref= อัตโนมัติ → รับคอมมิชชันเป็น % ของสินค้าที่เข้าเงื่อนไข','Product links in your Community posts auto-include ?ref= → earn a % commission on eligible digital sales.')}</div>
          </div>
        </div>

        {/* Creator Profile — appears on your Community creator page */}
        <h2 style={{ fontSize:18, fontWeight:800, color:'#1e293b', marginBottom:12 }}>🌷 {tRaw('โปรไฟล์ครีเอเตอร์','Creator Profile')}</h2>
        <div style={{ background:'white', borderRadius:16, padding:24, boxShadow:'0 2px 10px rgba(0,0,0,0.05)', marginBottom:28 }}>
          <p style={{ fontSize:12, color:'#94a3b8', marginTop:0, marginBottom:16 }}>{tRaw('ข้อมูลนี้จะแสดงบนหน้าโปรไฟล์ครีเอเตอร์ของคุณในชุมชน','This appears on your Community creator profile page.')}</p>
          {/* Profile picture */}
          <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:16 }}>
            <div style={{ width:64, height:64, borderRadius:'50%', overflow:'hidden', background:p+'20', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, flexShrink:0 }}>
              {avatar ? <img src={avatar} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : '🌷'}
            </div>
            <div>
              <label style={{ display:'inline-block', padding:'8px 16px', borderRadius:10, border:`1.5px dashed ${p}50`, cursor:'pointer', fontSize:13, fontWeight:700, color:p, fontFamily:theme.fontFamily }}>
                {avatarUploading ? tRaw('กำลังอัปโหลด...','Uploading...') : `📤 ${tRaw('อัปโหลดรูปโปรไฟล์','Upload profile picture')}`}
                <input type="file" accept="image/*" style={{ display:'none' }} disabled={avatarUploading} onChange={e=>{ const f=e.target.files?.[0]; if(f)uploadAvatar(f); e.target.value=''; }} />
              </label>
              {avatar && <button onClick={()=>setAvatar('')} style={{ marginLeft:8, padding:'8px 12px', borderRadius:10, border:'1.5px solid #fca5a5', background:'white', color:'#dc2626', cursor:'pointer', fontSize:12, fontWeight:700 }}>{tRaw('ลบ','Remove')}</button>}
              <div style={{ fontSize:11, color:'#94a3b8', marginTop:4 }}>{tRaw('ไม่บังคับ — ใช้รูปเริ่มต้นหากไม่อัปโหลด','Optional — default avatar is used if empty')}</div>
            </div>
          </div>
          <div style={{ marginBottom:14 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:700, color:'#374151', marginBottom:6 }}>{tRaw('แนะนำตัวครีเอเตอร์','Creator bio')}</label>
            <textarea value={cp.creator_bio} onChange={e=>setCp(c=>({...c,creator_bio:e.target.value}))} rows={3} maxLength={300} placeholder={tRaw('เล่าเกี่ยวกับสไตล์การระบายสีของคุณ...','Tell the community about your coloring style...')} style={{ width:'100%', padding:'11px 14px', borderRadius:12, border:`1.5px solid ${p}30`, fontSize:14, outline:'none', fontFamily:theme.fontFamily, resize:'vertical', boxSizing:'border-box' }} />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            {([
              ['creator_tiktok', tRaw('TikTok (ชื่อผู้ใช้)','TikTok username'), '@username'],
              ['creator_instagram', tRaw('Instagram (ชื่อผู้ใช้)','Instagram username'), '@username'],
              ['creator_youtube', tRaw('YouTube (ช่อง)','YouTube channel'), tRaw('ชื่อช่อง หรือลิงก์','Channel name or link')],
              ['creator_website', tRaw('เว็บไซต์ (ไม่บังคับ)','Website (optional)'), 'https://...'],
            ] as [keyof typeof cp,string,string][]).map(([k,label,ph]) => (
              <div key={k}>
                <label style={{ display:'block', fontSize:13, fontWeight:700, color:'#374151', marginBottom:6 }}>{label}</label>
                <input value={cp[k]} onChange={e=>setCp(c=>({...c,[k]:e.target.value}))} placeholder={ph} style={{ width:'100%', padding:'11px 14px', borderRadius:12, border:`1.5px solid ${p}30`, fontSize:14, outline:'none', fontFamily:theme.fontFamily, boxSizing:'border-box' }} />
              </div>
            ))}
          </div>
          <div style={{ marginTop:16, display:'flex', alignItems:'center', gap:12 }}>
            <button onClick={saveCp} disabled={cpSaving} style={{ background:cpSaving?p+'88':p, color:'white', border:'none', cursor:cpSaving?'wait':'pointer', padding:'11px 24px', borderRadius:14, fontSize:14, fontWeight:800, fontFamily:theme.fontFamily }}>
              {cpSaving ? tRaw('กำลังบันทึก...','Saving...') : tRaw('บันทึกโปรไฟล์','Save Profile')}
            </button>
            {cpMsg && <span style={{ fontSize:13, fontWeight:700, color:cpMsg.startsWith('✓')?'#059669':'#dc2626' }}>{cpMsg}</span>}
          </div>
        </div>

        {/* My code(s) */}
        <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:24 }}>
          {codes.length === 0 && (
            <div style={{ background:'white', borderRadius:16, padding:20, boxShadow:'0 2px 10px rgba(0,0,0,0.05)', color:'#94a3b8', fontSize:14 }}>
              {tRaw('ยังไม่มีโค้ด ทีมงานจะสร้างให้เมื่ออนุมัติ','No code yet — the team assigns one on approval.')}
            </div>
          )}
          {codes.map((c: any) => (
            <div key={c.id} style={{ background:'white', borderRadius:16, padding:'18px 22px', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', borderLeft:`4px solid ${c.active ? p : '#cbd5e1'}` }}>
              <div style={{ fontSize:11, color:'#888', fontWeight:600, marginBottom:4 }}>{tRaw('โค้ดของฉัน','My Code')}</div>
              <div style={{ fontSize:26, fontWeight:900, color:'#1e293b', letterSpacing:1 }}>{c.code}</div>
              <div style={{ fontSize:12, color:'#64748b', marginTop:6 }}>
                {tRaw('ส่วนลด','Discount')} {thb(c.discount_amount)} · {tRaw('คอมมิชชัน 6% ต่อเล่ม','6% commission per book')}
                {!c.active && <span style={{ color:'#dc2626', fontWeight:700, marginLeft:8 }}>({tRaw('ปิดใช้งาน','inactive')})</span>}
              </div>
            </div>
          ))}
        </div>

        {/* Time filters */}
        <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', marginBottom:16 }}>
          {([['7','7d'],['30','30d'],['90','90d'],['month','Month'],['all','All time']] as [any,string][]).map(([k,lbl])=>(
            <button key={k} onClick={()=>setRange(k)} style={{ padding:'7px 14px', borderRadius:18, border:'none', cursor:'pointer', fontSize:13, fontWeight:700, background:range===k?p:p+'15', color:range===k?'white':p, fontFamily:theme.fontFamily }}>{lbl==='7d'?tRaw('7 วัน','Last 7d'):lbl==='30d'?tRaw('30 วัน','Last 30d'):lbl==='90d'?tRaw('90 วัน','Last 90d'):lbl==='Month'?tRaw('รายเดือน','Month'):tRaw('ทั้งหมด','All time')}</button>
          ))}
          {range==='month' && (
            <>
              <select value={fMonth} onChange={e=>setFMonth(Number(e.target.value))} style={{ padding:'7px 10px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, fontFamily:theme.fontFamily }}>
                {MONTHS.slice(1).map((m,i)=><option key={m} value={i+1}>{m}</option>)}
              </select>
              <select value={fYear} onChange={e=>setFYear(Number(e.target.value))} style={{ padding:'7px 10px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, fontFamily:theme.fontFamily }}>
                {[0,1,2].map(d=>now.getFullYear()-d).map(y=><option key={y} value={y}>{y}</option>)}
              </select>
            </>
          )}
        </div>

        {/* Compact period summary */}
        <div style={{ background:'white', borderRadius:14, padding:'12px 16px', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', marginBottom:18, display:'flex', gap:20, flexWrap:'wrap', alignItems:'center' }}>
          <span style={{ fontSize:13, fontWeight:800, color:'#1e293b' }}>📈 {range==='month'?`${MONTHS[fMonth]} ${fYear}`:range==='all'?tRaw('ทั้งหมด','All time'):tRaw(`${range} วันล่าสุด`,`Last ${range} days`)}</span>
          <span style={{ fontSize:13, color:'#64748b' }}>📦 {tRaw('สินค้าจัดส่ง','Physical')}: <b>{physCount}</b></span>
          <span style={{ fontSize:13, color:'#64748b' }}>🖥️ {tRaw('ดิจิทัล','Digital')}: <b>{digCount}</b></span>
          <span style={{ fontSize:13, color:'#64748b' }}>💰 {tRaw('คอมมิชชันรวม','Total commission')}: <b style={{ color:'#059669' }}>{thb(eligibleComm)}</b></span>
        </div>

        {/* Summary cards */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))', gap:14, marginBottom:28 }}>
          {cards.map(c => (
            <div key={c.label} style={{ background:'white', borderRadius:16, padding:18, boxShadow:'0 2px 10px rgba(0,0,0,0.05)', borderLeft:`4px solid ${c.color}` }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div>
                  <div style={{ fontSize:11, color:'#888', fontWeight:600, marginBottom:4 }}>{c.label}</div>
                  <div style={{ fontSize:20, fontWeight:900, color:'#1e293b' }}>{c.value}</div>
                </div>
                <span style={{ fontSize:22 }}>{c.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* 📦 Physical Product Commission — collapsible */}
        <button onClick={()=>toggleSec('physical')} style={{ width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', background:'white', border:'none', borderRadius:14, padding:'14px 18px', cursor:'pointer', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', marginBottom: openSec.physical?12:12, fontFamily:theme.fontFamily }}>
          <span style={{ fontSize:15, fontWeight:800, color:'#1e293b' }}>📦 {tRaw('คอมมิชชันสินค้าจัดส่ง','Physical Product Commission')} ({orders.length})</span>
          <span style={{ fontSize:13, fontWeight:700, color:p }}>{openSec.physical ? `▲ ${tRaw('ซ่อน','Hide')}` : `▼ ${tRaw('ดูรายละเอียด','View details')}`}</span>
        </button>
        {!openSec.physical ? null : orders.length === 0 ? (
          <div style={{ background:'white', borderRadius:16, padding:'32px', textAlign:'center', color:'#94a3b8', fontSize:13.5, boxShadow:'0 2px 10px rgba(0,0,0,0.05)', marginBottom:8 }}>📦 {tRaw('ยังไม่มีคำสั่งซื้อที่แนะนำ','No referred orders yet.')}<br/><span style={{ fontSize:12 }}>{tRaw('แชร์ลิงก์ครีเอเตอร์ของคุณเพื่อเริ่มรับค่าคอมมิชชัน','Share your creator link to start earning.')}</span></div>
        ) : (<>
        <div style={{ background:'white', borderRadius:16, overflow:'auto', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:720 }}>
            <thead><tr style={{ background:'#f8fafc', borderBottom:'2px solid #f1f5f9' }}>
              {['Order ID','Date','Code','Order Amount','Discount','Commission','Status'].map(h => (
                <th key={h} style={{ textAlign:'left', padding:'11px 14px', fontSize:11, color:'#888', fontWeight:700, textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>{orders.slice(0, shown.physical).map((o: any) => {
              const si = STATUS_LABEL[o.status] || { t:o.status, c:'#64748b', bg:'#f1f5f9' };
              const earned = o.status === 'delivered';
              return (
                <tr key={o.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'10px 14px', fontWeight:700, color:p, fontSize:12 }}>#{(o.id||'').slice(-8).toUpperCase()}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#64748b', whiteSpace:'nowrap' }}>{o.created_at ? new Date(o.created_at).toLocaleDateString() : '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, fontWeight:700, color:'#1e293b' }}>{o.affiliate_code || '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:13, fontWeight:700, color:'#1e293b' }}>{thb(o.total_thb)}</td>
                  <td style={{ padding:'10px 14px', fontSize:13, color:'#dc2626' }}>−{thb(o.affiliate_discount_thb)}</td>
                  <td style={{ padding:'10px 14px', fontSize:13, fontWeight:800, color: earned ? '#059669' : '#94a3b8' }}>
                    {thb(o.affiliate_commission_thb)}{!earned && <span style={{ fontSize:10, fontWeight:600, marginLeft:4 }}>({tRaw('รอจัดส่ง','pending')})</span>}
                    {earned && o.affiliate_paid_at && <span style={{ fontSize:10, fontWeight:600, marginLeft:4, color:'#06b6d4' }}>({tRaw('จ่ายแล้ว','paid')})</span>}
                  </td>
                  <td style={{ padding:'10px 14px' }}><span style={{ background:si.bg, color:si.c, borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700, whiteSpace:'nowrap' }}>{si.t}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        {orders.length > shown.physical && <div style={{ textAlign:'center', margin:'10px 0' }}><span style={{ fontSize:12, color:'#94a3b8', marginRight:10 }}>{tRaw('แสดง','Showing')} {Math.min(shown.physical,orders.length)} / {orders.length}</span><button onClick={()=>setShown(s=>({...s,physical:s.physical+5}))} style={{ padding:'6px 16px', borderRadius:16, border:`1.5px solid ${p}`, background:'white', color:p, cursor:'pointer', fontSize:12.5, fontWeight:700 }}>{tRaw('ดูเพิ่มเติม','Load more')}</button></div>}
        </>)}

        {/* 🖥️ Digital Product Commission — collapsible */}
        <button onClick={()=>toggleSec('digital')} style={{ width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', background:'white', border:'none', borderRadius:14, padding:'14px 18px', cursor:'pointer', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', margin:'18px 0 12px', fontFamily:theme.fontFamily }}>
          <span style={{ fontSize:15, fontWeight:800, color:'#1e293b' }}>🖥️ {tRaw('คอมมิชชันสินค้าดิจิทัล','Digital Product Commission')} ({digitalCommissions.length})</span>
          <span style={{ fontSize:13, fontWeight:700, color:p }}>{openSec.digital ? `▲ ${tRaw('ซ่อน','Hide')}` : `▼ ${tRaw('ดูรายละเอียด','View details')}`}</span>
        </button>
        {!openSec.digital ? null : digitalCommissions.length === 0 ? (
          <div style={{ background:'white', borderRadius:16, padding:'32px', textAlign:'center', color:'#94a3b8', fontSize:13.5, boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>🖥️ {tRaw('ยังไม่มีคอมมิชชันดิจิทัล','No digital commissions yet.')}<br/><span style={{ fontSize:12 }}>{tRaw('การแนะนำจากชุมชนจะแสดงที่นี่','Community referrals will appear here.')}</span></div>
        ) : (<>
        <div style={{ background:'white', borderRadius:16, overflow:'auto', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:720 }}>
            <thead><tr style={{ background:'#f8fafc', borderBottom:'2px solid #f1f5f9' }}>
              {['Product','Date','Purchases','Sale','%','Commission','Status'].map(hh => (
                <th key={hh} style={{ textAlign:'left', padding:'11px 14px', fontSize:11, color:'#888', fontWeight:700, textTransform:'uppercase', whiteSpace:'nowrap' }}>{hh}</th>
              ))}
            </tr></thead>
            <tbody>{digitalCommissions.slice(0, shown.digital).map((c: any) => {
              const si = dcStatus[c.status] || { t:c.status, c:'#64748b', bg:'#f1f5f9', tip:'' };
              const cur = (n:number)=> c.currency==='USD' ? `$${Number(n||0).toFixed(2)}` : thb(n);
              return (
                <tr key={c.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'10px 14px', fontSize:12.5, fontWeight:700, color:'#1e293b', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.product_title || '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#64748b', whiteSpace:'nowrap' }}>{c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:13, color:'#1e293b' }}>1</td>
                  <td style={{ padding:'10px 14px', fontSize:13, color:'#1e293b' }}>{cur(c.sale_amount)}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#64748b' }}>{c.commission_percent}%</td>
                  <td style={{ padding:'10px 14px', fontSize:13, fontWeight:800, color: c.status==='cancelled' ? '#94a3b8' : '#059669' }}>{cur(c.commission_amount)}</td>
                  <td style={{ padding:'10px 14px' }}><span title={si.tip} style={{ background:si.bg, color:si.c, borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700, cursor:'help' }}>{si.t}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        {digitalCommissions.length > shown.digital && <div style={{ textAlign:'center', margin:'10px 0' }}><span style={{ fontSize:12, color:'#94a3b8', marginRight:10 }}>{tRaw('แสดง','Showing')} {Math.min(shown.digital,digitalCommissions.length)} / {digitalCommissions.length}</span><button onClick={()=>setShown(s=>({...s,digital:s.digital+5}))} style={{ padding:'6px 16px', borderRadius:16, border:`1.5px solid ${p}`, background:'white', color:p, cursor:'pointer', fontSize:12.5, fontWeight:700 }}>{tRaw('ดูเพิ่มเติม','Load more')}</button></div>}
        </>)}

        {/* 💸 Payout History — collapsible */}
        <button onClick={()=>toggleSec('payout')} style={{ width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', background:'white', border:'none', borderRadius:14, padding:'14px 18px', cursor:'pointer', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', margin:'18px 0 12px', fontFamily:theme.fontFamily }}>
          <span style={{ fontSize:15, fontWeight:800, color:'#1e293b' }}>💸 {tRaw('ประวัติการจ่ายเงิน','Payout History')} ({payouts.length})</span>
          <span style={{ fontSize:13, fontWeight:700, color:p }}>{openSec.payout ? `▲ ${tRaw('ซ่อน','Hide')}` : `▼ ${tRaw('ดูรายละเอียด','View details')}`}</span>
        </button>
        {!openSec.payout ? null : payouts.length === 0 ? (
          <div style={{ background:'white', borderRadius:16, padding:'32px', textAlign:'center', color:'#94a3b8', fontSize:13.5, boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>💸 {tRaw('ยังไม่มีประวัติการจ่ายเงิน','No payout history yet.')}<br/><span style={{ fontSize:12 }}>{tRaw('บันทึกการจ่ายเงินจะแสดงที่นี่หลังการโอน','Your payout records will appear here after transfers.')}</span></div>
        ) : (<>
        <div style={{ background:'white', borderRadius:16, overflow:'auto', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:640 }}>
            <thead><tr style={{ background:'#f8fafc', borderBottom:'2px solid #f1f5f9' }}>
              {['Month','Calculated','Paid','Status','Paid Date','Proof','Note'].map(hh => (
                <th key={hh} style={{ textAlign:'left', padding:'11px 14px', fontSize:11, color:'#888', fontWeight:700, textTransform:'uppercase', whiteSpace:'nowrap' }}>{hh}</th>
              ))}
            </tr></thead>
            <tbody>{payouts.slice(0, shown.payout).map((py:any) => {
              const paid = py.status === 'paid';
              return (
                <tr key={py.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'10px 14px', fontSize:13, fontWeight:700, color:'#1e293b', whiteSpace:'nowrap' }}>{MONTHS[py.month]} {py.year}</td>
                  <td style={{ padding:'10px 14px', fontSize:13 }}>{thb(py.calculated_commission)}</td>
                  <td style={{ padding:'10px 14px', fontSize:13, fontWeight:800, color:'#059669' }}>{thb(py.paid_amount)}</td>
                  <td style={{ padding:'10px 14px' }}><span style={{ background:paid?'#d1fae5':'#fef3c7', color:paid?'#059669':'#d97706', borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700 }}>{paid?tRaw('จ่ายแล้ว','Paid'):tRaw('รอดำเนินการ','Pending')}</span></td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#64748b', whiteSpace:'nowrap' }}>{py.paid_at ? new Date(py.paid_at).toLocaleDateString() : '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:12 }}>{py.payout_proof_url ? <a href={py.payout_proof_url} target="_blank" rel="noreferrer" style={{ color:p }}>{tRaw('ดู','View')}</a> : '—'}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#64748b', maxWidth:200 }}>{py.payout_note || '—'}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        {payouts.length > shown.payout && <div style={{ textAlign:'center', margin:'10px 0' }}><span style={{ fontSize:12, color:'#94a3b8', marginRight:10 }}>{tRaw('แสดง','Showing')} {Math.min(shown.payout,payouts.length)} / {payouts.length}</span><button onClick={()=>setShown(s=>({...s,payout:s.payout+5}))} style={{ padding:'6px 16px', borderRadius:16, border:`1.5px solid ${p}`, background:'white', color:p, cursor:'pointer', fontSize:12.5, fontWeight:700 }}>{tRaw('ดูเพิ่มเติม','Load more')}</button></div>}
        </>)}

        {/* Payout account details */}
        <h2 style={{ fontSize:18, fontWeight:800, color:'#1e293b', margin:'28px 0 12px' }}>{tRaw('ข้อมูลบัญชีรับเงิน','Payout Account Details')}</h2>
        <div style={{ background:'white', borderRadius:16, padding:24, boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
          <p style={{ fontSize:12, color:'#94a3b8', marginTop:0, marginBottom:16 }}>{tRaw('ทีมงานจะใช้ข้อมูลนี้ในการโอนค่าคอมมิชชันให้คุณ','The team uses these details to transfer your commission.')}</p>
          {([
            ['payout_account_name', tRaw('ชื่อบัญชี','Account Name')],
            ['payout_account_number', tRaw('เลขบัญชี / PayPal','Account Number / PayPal')],
            ['payout_bank_name', tRaw('ธนาคาร','Bank Name')],
          ] as [string,string][]).map(([k,label]) => (
            <div key={k} style={{ marginBottom:14 }}>
              <label style={{ display:'block', fontSize:13, fontWeight:700, color:'#374151', marginBottom:6 }}>{label}</label>
              <input value={(acct as any)[k]} onChange={e=>setAcct(a=>({...a,[k]:e.target.value}))} style={{ width:'100%', padding:'11px 14px', borderRadius:12, border:`1.5px solid ${p}30`, fontSize:14, outline:'none', fontFamily:theme.fontFamily, boxSizing:'border-box' }} />
            </div>
          ))}
          <div style={{ marginBottom:14 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:700, color:'#374151', marginBottom:6 }}>{tRaw('วิธีรับเงิน','Payment Method')}</label>
            <select value={acct.payout_payment_method} onChange={e=>setAcct(a=>({...a,payout_payment_method:e.target.value}))} style={{ width:'100%', padding:'11px 14px', borderRadius:12, border:`1.5px solid ${p}30`, fontSize:14, outline:'none', fontFamily:theme.fontFamily, background:'white', boxSizing:'border-box' }}>
              {['Bank Transfer','PromptPay','PayPal','Other'].map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:700, color:'#374151', marginBottom:6 }}>{tRaw('หมายเหตุ','Note')}</label>
            <textarea value={acct.payout_note} onChange={e=>setAcct(a=>({...a,payout_note:e.target.value}))} rows={2} style={{ width:'100%', padding:'11px 14px', borderRadius:12, border:`1.5px solid ${p}30`, fontSize:14, outline:'none', fontFamily:theme.fontFamily, resize:'vertical', boxSizing:'border-box' }} />
          </div>
          {acctMsg && <span style={{ fontSize:13, fontWeight:700, color:acctMsg.startsWith('✓')?'#059669':'#dc2626', marginRight:12 }}>{acctMsg}</span>}
          <button onClick={saveAcct} disabled={acctSaving} style={{ background:acctSaving?p+'88':p, color:'white', border:'none', cursor:acctSaving?'wait':'pointer', padding:'11px 24px', borderRadius:14, fontSize:14, fontWeight:800, fontFamily:theme.fontFamily }}>
            {acctSaving ? tRaw('กำลังบันทึก...','Saving...') : tRaw('บันทึกข้อมูลบัญชี','Save Account Details')}
          </button>
        </div>

        {/* Policies — full guidelines & agreement (commission terms etc.) */}
        <div style={{ display:'flex', gap:18, flexWrap:'wrap' as const, marginTop:24 }}>
          <a onClick={()=>navigate('/affiliate-guidelines')} style={{ fontSize:13, color:p, cursor:'pointer', fontWeight:700 }}>📋 {tRaw('แนวทาง Fluffy Creator','Fluffy Creator Guidelines')}</a>
          <a onClick={()=>navigate('/affiliate-agreement')} style={{ fontSize:13, color:p, cursor:'pointer', fontWeight:700 }}>📜 {tRaw('ข้อตกลง Fluffy Creator','Fluffy Creator Agreement')}</a>
        </div>
      </div>
    </div>
  );
}
