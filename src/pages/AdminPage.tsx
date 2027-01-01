// v2-stock
import React, { useState, useEffect, useCallback, useRef } from 'react';
import ImageUpload from '../components/ImageUpload';
import RichDescEditor, { Block } from '../components/RichDescEditor';
import { FooterConfig, FooterColumn, FooterLink } from '../lib/theme';
import { DEFAULT_TRANSLATIONS } from '../lib/lang';
import { useTheme, ThemeConfig } from '../lib/theme';
import { useRouter } from '../lib/router';
import { useAuth } from '../lib/auth';
import { api, adminChanged } from '../lib/api';
import ImageCropEditor from '../components/ImageCropEditor';
import HtmlEditor from '../components/HtmlEditor';
import ColorLabAdminTab from '../components/ColorLabAdminTab';
import { NotificationsCard, NotificationPopup, useAdminNotifications } from '../components/AdminNotifications';
import { defaultDigitalRoyaltyPct, physicalRoyaltyTHB as royaltyPerItem } from '../lib/shop';

const ADMIN_EMAIL = 'fluffydrawing.th@gmail.com';
type Tab = 'dashboard'|'products'|'orders'|'artists'|'artist-requests'|'payouts'|'affiliate-requests'|'affiliates'|'community'|'categories'|'journal'|'free-downloads'|'legal'|'policies'|'theme'|'lang'|'color-lab';

function NavItem({icon,label,active,onClick,badge}:any) {
  return (
    <button onClick={onClick} style={{ width:'100%', padding:'11px 16px', borderRadius:12, border:'none', cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:10, marginBottom:2, background:active?'#fce7f3':'transparent', color:active?'#f472b6':'#6b7280', fontWeight:active?700:500, fontSize:14, fontFamily:'inherit' }}>
      <span style={{fontSize:16}}>{icon}</span><span style={{flex:1}}>{label}</span>
      {badge>0&&<span aria-label={`${badge} waiting`} style={{background:'#ef4444',color:'white',borderRadius:12,minWidth:20,height:20,padding:'0 6px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:800}}>{badge>99?'99+':badge}</span>}
    </button>
  );
}

export default function AdminPage() {
  const { theme } = useTheme();
  const { navigate } = useRouter();
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Order staff see only the dashboard and orders; the server enforces the same.
  const isOwner = !!user && user.role === 'admin' && user.email === ADMIN_EMAIL;
  const isStaff = !isOwner && !!user?.order_staff;
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  useEffect(()=>{
    if (!user) { navigate('/login'); return; }
    if (!isOwner && !isStaff) navigate('/');
  }, [user]);

  const notes = useAdminNotifications(isOwner || isStaff, tab);
  // Bumped to reload the Orders list when it is opened again from a notification.
  const [ordersKey, setOrdersKey] = useState(0);

  if (!isOwner && !isStaff) return null;

  const TAB_LABELS: Record<Tab, string> = {
    dashboard:'Dashboard', products:'Products', orders:'Orders', artists:'Artists', 'artist-requests':'Artist Requests', payouts:'Artist Payouts',
    'affiliate-requests':'Fluffy Creator Requests', affiliates:'Fluffy Creators', community:'Community Dashboard',
    categories:'Categories', journal:'Fluffy Journal', 'free-downloads':'Free Downloads', legal:'Legal Pages', policies:'Creator & Artist Policies', theme:'Theme & CMS', lang:'Language CMS',
    'color-lab': 'Color Lab',
  };

  const selectTab = (t: Tab) => {
    if (t === 'orders') { notes.markOrdersSeen(); setOrdersKey(k => k + 1); }
    setTab(t); setSidebarOpen(false);
  };

  const sidebar = (
    <div style={{ width:220, background:'white', borderRight:'1px solid #f3f4f6', display:'flex', flexDirection:'column', height:'100%', boxShadow:'2px 0 8px rgba(0,0,0,0.04)' }}>
      <div style={{ padding:'24px 20px 20px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
          {theme.logoImageCrop?.croppedDataUrl
            ? <img src={theme.logoImageCrop.croppedDataUrl} style={{ width:28, height:28, borderRadius:'50%', objectFit:'cover' }} alt="logo" />
            : <span style={{ fontSize:22 }}>⚙️</span>}
          <span style={{ fontSize:20, fontWeight:900, color:'#f472b6' }}>Admin</span>
        </div>
        <div style={{ fontSize:12, color:'#9ca3af', fontWeight:500 }}>Fluffy Pub Studio</div>
      </div>
      <nav style={{ flex:1, padding:'0 12px', overflowY:'auto' }}>
        <NavItem icon="📊" label="Dashboard"    active={tab==='dashboard'}  onClick={()=>selectTab('dashboard')} />
        {isOwner && <NavItem icon="📚" label="Products"     active={tab==='products'}   onClick={()=>selectTab('products')} />}
        <NavItem icon="📦" label="Orders"       active={tab==='orders'}     onClick={()=>selectTab('orders')} badge={notes.count('orders')} />
        {isOwner && <>
        <NavItem icon="🎨" label="Artists"      active={tab==='artists'}    onClick={()=>selectTab('artists')} />
        <NavItem icon="🙋" label="Artist Requests" active={tab==='artist-requests'} onClick={()=>selectTab('artist-requests')} badge={notes.count('artist-requests')} />
        <NavItem icon="💸" label="Artist Payouts"  active={tab==='payouts'}          onClick={()=>selectTab('payouts')} />
        <NavItem icon="🤝" label="Fluffy Creator Requests" active={tab==='affiliate-requests'} onClick={()=>selectTab('affiliate-requests')} badge={notes.count('affiliate-requests')} />
        <NavItem icon="💵" label="Fluffy Creators"      active={tab==='affiliates'}       onClick={()=>selectTab('affiliates')} />
        <NavItem icon="🌈" label="Community Dashboard"  active={tab==='community'}        onClick={()=>selectTab('community')} />
        <NavItem icon="🏷️" label="Categories"   active={tab==='categories'} onClick={()=>selectTab('categories')} />
        <NavItem icon="📝" label="Fluffy Journal" active={tab==='journal'}   onClick={()=>selectTab('journal')} />
        <NavItem icon="⬇️" label="Free Downloads" active={tab==='free-downloads'}  onClick={()=>selectTab('free-downloads')} />
        <NavItem icon="⚖️" label="Legal Pages"    active={tab==='legal'}           onClick={()=>selectTab('legal')} />
        <NavItem icon="📜" label="Creator & Artist Policies" active={tab==='policies'} onClick={()=>selectTab('policies')} />
        <NavItem icon="✨" label="Theme & CMS"    active={tab==='theme'}           onClick={()=>selectTab('theme')} />
        <NavItem icon="🌐" label="Language CMS" active={tab==='lang'}       onClick={()=>selectTab('lang')} />
        <NavItem icon="🎨" label="Color Lab" active={tab==='color-lab'}     onClick={()=>selectTab('color-lab')} />
        </>}
      </nav>
      <div style={{ padding:'16px 12px', borderTop:'1px solid #f3f4f6' }}>
        <button onClick={()=>navigate('/')} style={{ width:'100%', padding:'9px', borderRadius:10, border:'1px solid #e5e7eb', color:'#6b7280', cursor:'pointer', background:'transparent', fontSize:13, fontWeight:600, marginBottom:8, fontFamily:'inherit' }}>← View Store</button>
        <button onClick={async()=>{await logout();navigate('/');}} style={{ width:'100%', padding:'9px', borderRadius:10, border:'1px solid #fca5a5', color:'#ef4444', cursor:'pointer', background:'#fef2f2', fontSize:13, fontWeight:600, fontFamily:'inherit' }}>Sign Out</button>
      </div>
    </div>
  );

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#f9fafb', fontFamily:'inherit' }}>
      <style>{`@media(min-width:768px){.admin-sidebar{display:flex!important;position:sticky!important;top:0;height:100vh;}}
      /* Phones: every admin table scrolls sideways instead of being cut off. */
      @media(max-width:767px){.admin-main div:has(> table){overflow-x:auto!important;-webkit-overflow-scrolling:touch;}.admin-main th{white-space:nowrap;}.admin-product-title{min-width:150px;}
        .admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;}.admin-statuses{grid-template-columns:repeat(3,minmax(0,1fr))!important;}
        /* Orders: one column, with the opened order above the list. */
        .admin-orders{grid-template-columns:minmax(0,1fr)!important;}.admin-order-detail{order:-1;position:static!important;max-height:none!important;scroll-margin-top:60px;}
        .admin-theme{grid-template-columns:minmax(0,1fr)!important;padding:16px!important;}}`}</style>

      {/* Desktop sidebar */}
      <div className="admin-sidebar" style={{ display:'none', flexDirection:'column', width:220, flexShrink:0 }}>
        {sidebar}
      </div>

      {/* Mobile drawer backdrop */}
      {sidebarOpen && (
        <div onClick={()=>setSidebarOpen(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', zIndex:40 }} />
      )}

      {/* Mobile drawer */}
      <div style={{ position:'fixed', top:0, left:0, height:'100%', zIndex:50, display:'flex', flexDirection:'column', width:240, transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)', transition:'transform 0.25s ease' }}>
        {sidebar}
      </div>

      {/* Main content */}
      <div className="admin-main" style={{ flex:1, overflow:'auto', minWidth:0 }}>
        {/* Mobile top bar */}
        <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px', background:'white', borderBottom:'1px solid #f3f4f6', position:'sticky', top:0, zIndex:30 }} className="admin-topbar">
          <style>{`@media(min-width:768px){.admin-topbar{display:none!important;}}`}</style>
          <button onClick={()=>setSidebarOpen(v=>!v)} style={{ background:'none', border:'none', cursor:'pointer', padding:6, borderRadius:8, fontSize:20, lineHeight:1 }}>☰</button>
          <span style={{ fontWeight:800, fontSize:16, color:'#111827' }}>{TAB_LABELS[tab]}</span>
          {notes.notices.length>0&&<button onClick={()=>selectTab('dashboard')} style={{marginLeft:'auto',background:'#fee2e2',border:'none',cursor:'pointer',borderRadius:14,padding:'4px 10px',fontSize:13,fontWeight:800,color:'#b91c1c',fontFamily:'inherit'}}>🔔 {notes.notices.length}</button>}
        </div>

        {tab==='dashboard'  && <><NotificationsCard notices={notes.notices} failed={notes.failed} onOpen={selectTab} /><DashboardTab staff={isStaff} /></>}
        {tab==='products'   && <ProductsTab />}
        {tab==='orders'     && <OrdersTab key={ordersKey} staff={isStaff} />}
        {tab==='artists'    && <ArtistsTab />}
        {tab==='artist-requests' && <ArtistRequestsTab />}
        {tab==='payouts'         && <ArtistPayoutsTab />}
        {tab==='affiliate-requests' && <AffiliateRequestsTab />}
        {tab==='affiliates'      && <AffiliatesTab />}
        {tab==='community'       && <CommunityDashboardTab />}
        {tab==='categories' && <CategoriesTab />}
        {tab==='journal'         && <JournalTab />}
        {tab==='free-downloads'  && <FreeDownloadsTab />}
        {tab==='legal'           && <LegalPagesTab />}
        {tab==='policies'        && <PoliciesTab />}
        {tab==='theme'           && <ThemeTab />}
        {tab==='lang'       && <LanguageCMSTab />}
        {tab==='color-lab'  && <ColorLabAdminTab />}
      </div>
      <NotificationPopup popup={notes.popup} onOpen={selectTab} onClose={notes.closePopup} />
    </div>
  );
}

const P = '#f472b6';
const card = { background:'white', borderRadius:16, boxShadow:'0 1px 8px rgba(0,0,0,0.06)', border:'1px solid #f3f4f6' };

function Badge({color,bg,text}:{color:string,bg:string,text:string}) {
  return <span style={{ background:bg, color, borderRadius:20, padding:'3px 12px', fontSize:12, fontWeight:700, whiteSpace:'nowrap' as const }}>{text}</span>;
}

const STATUS_COLOR:any = { pending_payment:['#d97706','#fef3c7'], payment_submitted:['#7c3aed','#ede9fe'], paid:['#059669','#d1fae5'], packing:['#2563eb','#dbeafe'], shipped:['#7c3aed','#ede9fe'], delivered:['#059669','#d1fae5'], cancelled:['#dc2626','#fee2e2'] };
const STATUS_TEXT:any  = { pending_payment:'Pending Payment', payment_submitted:'Payment Submitted', paid:'Paid', packing:'Packing', shipped:'Shipped', delivered:'Delivered', cancelled:'Cancelled' };

function fmtOrderTotal(o: any): string {
  if (o.currency === 'USD' || o.payment_method === 'paypal') {
    const usd = o.total_usd ?? o.total_usd;
    if (usd != null) return `$${Number(usd).toFixed(2)} USD`;
  }
  const thb = o.total_thb || o.total_amount || 0;
  return `฿${Number(thb).toLocaleString('th-TH')}`;
}

// ── Dashboard ──────────────────────────────────────────────────────────────
function DashboardTab({ staff }: { staff?: boolean }) {
  const now = new Date();
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selYear,  setSelYear]  = useState(now.getFullYear());
  const [stats, setStats] = useState<any>(null);
  const [exporting, setExporting] = useState(false);
  const [ordersExpanded, setOrdersExpanded] = useState(false);

  const loadStats = (month: number, year: number) => {
    setStats(null);
    fetch(`/api/analytics?month=${month}&year=${year}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('fluffy_token')||''}` }
    }).then(r => r.json()).then(setStats);
  };

  useEffect(() => { loadStats(selMonth, selYear); }, [selMonth, selYear]);

  const exportCsv = async () => {
    setExporting(true);
    const token = localStorage.getItem('fluffy_token') || '';
    const res = await fetch(`/api/analytics?export=1&month=${selMonth}&year=${selYear}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${selYear}-${String(selMonth).padStart(2,'0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  const exportSalesCsv = async () => {
    const token = localStorage.getItem('fluffy_token') || '';
    const res = await fetch(`/api/analytics?export_sales=1&month=${selMonth}&year=${selYear}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `product-sales-${selYear}-${String(selMonth).padStart(2,'0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const years = Array.from({ length: 3 }, (_, i) => now.getFullYear() - i);

  const statusCards = stats ? [
    {label:'Pending',value:stats.byStatus?.pending_payment||0,icon:'⏳',color:'#d97706',bg:'#fef3c7'},
    {label:'Submitted',value:stats.byStatus?.payment_submitted||0,icon:'🕐',color:'#7c3aed',bg:'#ede9fe'},
    {label:'Paid',value:stats.byStatus?.paid||0,icon:'✅',color:'#059669',bg:'#d1fae5'},
    {label:'Preparing',value:stats.byStatus?.packing||0,icon:'📦',color:'#2563eb',bg:'#dbeafe'},
    {label:'Shipped',value:stats.byStatus?.shipped||0,icon:'🚚',color:'#7c3aed',bg:'#ede9fe'},
    {label:'Delivered',value:stats.byStatus?.delivered||0,icon:'🎉',color:'#059669',bg:'#d1fae5'},
    {label:'Cancelled',value:stats.byStatus?.cancelled||0,icon:'❌',color:'#dc2626',bg:'#fee2e2'},
  ] : [];

  const topCards = stats ? [
    {label:'Revenue (฿ THB)',value:`฿${(stats.revenue_thb||0).toLocaleString('th-TH')}`,icon:'💰',color:'#10b981',bg:'#d1fae5'},
    {label:'Revenue ($ USD)',value:`$${(stats.revenue_usd||0).toFixed(2)}`,icon:'💵',color:'#0070ba',bg:'#eff6ff'},
    {label:'Orders This Period',value:stats.ordersThisMonth||0,icon:'📦',color:P,bg:'#fce7f3'},
    {label:'Total Products',value:stats.totalProducts||0,icon:'📚',color:'#f59e0b',bg:'#fef3c7'},
    {label:'Customers',value:stats.totalCustomers||0,icon:'👥',color:'#8b5cf6',bg:'#ede9fe'},
  ] : [];

  return (
    <div style={{padding:28}}>
      {/* Header with month selector + export */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20,flexWrap:'wrap' as const,gap:12}}>
        <h1 style={{fontSize:26,fontWeight:900,color:'#111827',margin:0}}>Dashboard 📊</h1>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap' as const}}>
          <select value={selMonth} onChange={e=>setSelMonth(Number(e.target.value))}
            style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white',cursor:'pointer'}}>
            {monthNames.map((m,i)=><option key={i} value={i+1}>{m}</option>)}
          </select>
          <select value={selYear} onChange={e=>setSelYear(Number(e.target.value))}
            style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white',cursor:'pointer'}}>
            {years.map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          {!staff && <button onClick={exportCsv} disabled={exporting||!stats}
            style={{padding:'8px 16px',borderRadius:10,background:exporting?'#e5e7eb':P,color:exporting?'#9ca3af':'white',border:'none',cursor:exporting?'not-allowed':'pointer',fontSize:13,fontWeight:700,fontFamily:'inherit',display:'flex',alignItems:'center',gap:6}}>
            {exporting?'⏳':'📥'} {exporting?'Exporting...':'Export CSV'}
          </button>}
        </div>
      </div>

      {/* Top stats */}
      <div className="admin-stats" style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:14,marginBottom:20}}>
        {topCards.map(s=>(
          <div key={s.label} style={{...card,padding:18}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
              <div>
                <div style={{fontSize:11,color:'#6b7280',fontWeight:600,marginBottom:4,textTransform:'uppercase' as const,letterSpacing:0.5}}>{s.label}</div>
                <div style={{fontSize:24,fontWeight:900,color:'#111827'}}>{s.value??'—'}</div>
              </div>
              <div style={{width:40,height:40,borderRadius:10,background:s.bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Status breakdown */}
      <div className="admin-statuses" style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:10,marginBottom:24}}>
        {statusCards.map(s=>(
          <div key={s.label} style={{...card,padding:14,textAlign:'center' as const,cursor:'pointer',borderLeft:`3px solid ${s.color}`}}>
            <div style={{fontSize:22,marginBottom:4}}>{s.icon}</div>
            <div style={{fontSize:20,fontWeight:900,color:s.color}}>{s.value}</div>
            <div style={{fontSize:10,color:'#6b7280',fontWeight:600,marginTop:2}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent orders — collapsible */}
      <div style={{...card,padding:20,marginBottom:20}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom: ordersExpanded ? 14 : 0}}>
          <h3 style={{fontSize:15,fontWeight:800,color:'#111827',margin:0}}>
            Orders — {['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][selMonth]} {selYear}
            {stats && <span style={{fontSize:12,fontWeight:600,color:'#9ca3af',marginLeft:8}}>({(stats.recentOrders||[]).length})</span>}
          </h3>
          <button onClick={()=>setOrdersExpanded(x=>!x)}
            style={{padding:'5px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151',fontFamily:'inherit'}}>
            {ordersExpanded ? '▲ Hide Orders' : '▼ Show Orders'}
          </button>
        </div>
        {ordersExpanded && (!stats ? <div style={{textAlign:'center',padding:'20px',color:'#9ca3af'}}>Loading...</div> : (stats.recentOrders||[]).length===0 ? <div style={{textAlign:'center',padding:'20px',color:'#9ca3af'}}>No orders this month</div> : (
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'2px solid #f3f4f6'}}>{['Order','Customer','Amount','Status','Date'].map(h=><th key={h} style={{textAlign:'left' as const,padding:'8px 10px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>
            <tbody>{(stats.recentOrders||[]).map((o:any)=>{const[cl,bg]=STATUS_COLOR[o.status]||['#6b7280','#f1f5f9'];return(
              <tr key={o.id} style={{borderBottom:'1px solid #f9fafb'}}>
                <td style={{padding:'10px',fontSize:12,fontWeight:700,color:P}}>#{(o.id||'').slice(-8).toUpperCase()}</td>
                <td style={{padding:'10px',fontSize:12,color:'#374151'}}>{o.customer_name||''}</td>
                <td style={{padding:'10px',fontWeight:800,color:'#111827',fontSize:12}}>{fmtOrderTotal(o)}</td>
                <td style={{padding:'10px'}}><Badge color={cl} bg={bg} text={STATUS_TEXT[o.status]||o.status}/></td>
                <td style={{padding:'10px',fontSize:11,color:'#9ca3af'}}>{new Date(o.created_at).toLocaleDateString('th-TH')}</td>
              </tr>
            );})}</tbody>
          </table>
        ))}
      </div>

      {/* Product Sales Summary */}
      <div style={{...card,padding:20}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14,flexWrap:'wrap' as const,gap:8}}>
          <h3 style={{fontSize:15,fontWeight:800,color:'#111827',margin:0}}>
            📦 Product Sales Summary — {['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][selMonth]} {selYear}
          </h3>
          {!staff && <button onClick={exportSalesCsv} disabled={!stats}
            style={{padding:'7px 14px',borderRadius:10,background:P,color:'white',border:'none',cursor:'pointer',fontSize:12,fontWeight:700,fontFamily:'inherit',display:'flex',alignItems:'center',gap:5}}>
            📥 Export Sales CSV
          </button>}
        </div>
        <p style={{fontSize:11,color:'#9ca3af',margin:'0 0 14px'}}>Counts orders with status: paid, preparing, shipped, delivered only.</p>
        {!stats ? (
          <div style={{textAlign:'center',padding:'20px',color:'#9ca3af'}}>Loading...</div>
        ) : (stats.productSales||[]).length === 0 ? (
          <div style={{textAlign:'center',padding:'20px',color:'#9ca3af'}}>No sales data for this period</div>
        ) : (
          <div style={{overflowX:'auto' as const}}>
            <table style={{width:'100%',borderCollapse:'collapse',minWidth:580}}>
              <thead>
                <tr style={{borderBottom:'2px solid #f3f4f6'}}>
                  {['Product','Artist','Variant','Qty','Gross Sales','Orders'].map(h=>(
                    <th key={h} style={{textAlign:'left' as const,padding:'8px 10px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5,whiteSpace:'nowrap' as const}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(stats.productSales||[]).map((s:any, i:number)=>(
                  <tr key={i} style={{borderBottom:'1px solid #f9fafb'}}>
                    <td style={{padding:'10px',fontSize:13,fontWeight:600,color:'#111827'}}>{s.productName||'—'}</td>
                    <td style={{padding:'10px',fontSize:12,color:'#6b7280'}}>{s.artistName||'—'}</td>
                    <td style={{padding:'10px',fontSize:12,color:'#6b7280'}}>{s.variantName||'—'}</td>
                    <td style={{padding:'10px',fontSize:13,fontWeight:700,color:'#111827',textAlign:'center' as const}}>{s.qty}</td>
                    <td style={{padding:'10px',fontSize:13,fontWeight:700}}>
                      {s.grossSalesTHB > 0 && <div style={{color:'#059669'}}>฿{Number(s.grossSalesTHB).toLocaleString('th-TH')}</div>}
                      {s.grossSalesUSD > 0 && <div style={{color:'#0070ba'}}>${Number(s.grossSalesUSD).toFixed(2)}</div>}
                      {!s.grossSalesTHB && !s.grossSalesUSD && <span style={{color:'#9ca3af'}}>—</span>}
                    </td>
                    <td style={{padding:'10px',fontSize:12,color:'#6b7280',textAlign:'center' as const}}>{s.orderCount}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{borderTop:'2px solid #f3f4f6',background:'#f9fafb'}}>
                  <td colSpan={3} style={{padding:'10px',fontSize:12,fontWeight:700,color:'#374151'}}>Total</td>
                  <td style={{padding:'10px',fontSize:13,fontWeight:900,color:'#111827',textAlign:'center' as const}}>
                    {(stats.productSales||[]).reduce((s:number,r:any)=>s+r.qty,0)}
                  </td>
                  <td style={{padding:'10px',fontSize:13,fontWeight:900}}>
                    {(()=>{
                      const totalTHB = (stats.productSales||[]).reduce((s:number,r:any)=>s+(r.grossSalesTHB||0),0);
                      const totalUSD = (stats.productSales||[]).reduce((s:number,r:any)=>s+(r.grossSalesUSD||0),0);
                      return (<>
                        {totalTHB > 0 && <div style={{color:'#059669'}}>฿{totalTHB.toLocaleString('th-TH')}</div>}
                        {totalUSD > 0 && <div style={{color:'#0070ba'}}>${totalUSD.toFixed(2)}</div>}
                      </>);
                    })()}
                  </td>
                  <td style={{padding:'10px',fontSize:12,fontWeight:700,color:'#374151',textAlign:'center' as const}}>
                    {(stats.productSales||[]).reduce((s:number,r:any)=>s+r.orderCount,0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Products (FIXED: no focus loss) ────────────────────────────────────────
function ProductsTab() {
  const { theme } = useTheme();
  const [products, setProducts] = useState<any[]>([]);
  const [artists, setArtists] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Form state — all in one object, never recreated
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [categories_sel, setCategories_sel] = useState<string[]>([]);
  const [shopSection, setShopSection] = useState<'books'|'others'>('books');
  const [productTypes, setProductTypes] = useState<any[]>([]);
  const [productTypeIds, setProductTypeIds] = useState<string[]>([]);
  const [creatorThb, setCreatorThb] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('🎨');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [type, setType] = useState('digital');
  const [pages, setPages] = useState('');
  const [tags, setTags] = useState('');
  const [searchKeywords, setSearchKeywords] = useState('');
  const [status, setStatus] = useState('published');
  const [digitalDownloadUrl, setDigitalDownloadUrl] = useState('');
  const [downloadInstruction, setDownloadInstruction] = useState('');
  const [r2Key, setR2Key] = useState('');
  const [r2FileName, setR2FileName] = useState('');
  const [r2FileSize, setR2FileSize] = useState(0);
  const [r2FileType, setR2FileType] = useState('');
  const [r2Uploading, setR2Uploading] = useState(false);
  const [r2UploadMsg, setR2UploadMsg] = useState('');
  const [physicalStock, setPhysicalStock] = useState('0');
  const [shippingRequired, setShippingRequired] = useState(false);
  const [shippingNote, setShippingNote] = useState('');
  const [artistId, setArtistId] = useState('');
  const [isDigital, setIsDigital] = useState(true);
  const [isPhysical, setIsPhysical] = useState(false);
  const [richBlocks, setRichBlocks] = useState<Block[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [titleTh, setTitleTh] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [priceTHB, setPriceTHB] = useState('');
  const [priceUSD, setPriceUSD] = useState('');
  const [physicalRoyaltyTHB, setPhysicalRoyaltyTHB] = useState('');
  const [digitalRoyaltyPct, setDigitalRoyaltyPct] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [isHot, setIsHot] = useState(false);

  const [descTh, setDescTh] = useState('');
  // Creator commission settings (digital affiliate)
  const [commissionEnabled, setCommissionEnabled] = useState(false);
  const [commissionPct, setCommissionPct] = useState('5');
  const [minThb, setMinThb] = useState('99');
  const [minUsd, setMinUsd] = useState('2.99');

  const [categories, setCategories] = useState<string[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [filterArtist, setFilterArtist] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterVisibility, setFilterVisibility] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    // Load categories from DB (admin sees all, including inactive)
    fetch('/api/categories', { headers: { Authorization: `Bearer ${localStorage.getItem('fluffy_token')||''}` } })
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setCategories(d.map((c:any) => c.name)); });
    api.getProductTypes().then((d:any) => { if (Array.isArray(d)) setProductTypes(d); });
  }, []);

  const load = useCallback(() => {
    fetch('/api/products?admin=1',{headers:{Authorization:`Bearer ${localStorage.getItem('fluffy_token')}`}})
      .then(r=>r.json()).then(d=>setProducts(Array.isArray(d)?d:[]));
    api.getArtistsFresh().then((a:any)=>setArtists(Array.isArray(a)?a:[]));
  }, []);

  useEffect(()=>{load();},[load]);

  const filteredProducts = products.filter(pr => {
    const prCats = pr.categories?.length ? pr.categories : (pr.category ? [pr.category] : []);
    const prArtist = pr.artist_name || pr.artistName || '';
    if (filterArtist && prArtist !== filterArtist) return false;
    if (filterCategory && !prCats.includes(filterCategory)) return false;
    if (filterVisibility && (filterVisibility === 'visible') !== (pr.status === 'published')) return false;
    if (searchQ.trim()) {
      const q = searchQ.trim().toLowerCase();
      const haystack = [pr.title, prArtist, ...prCats].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const resetForm = () => {
    setTitle(''); setPrice(''); setOriginalPrice(''); setCategories_sel([]);
    setDescription(''); setImage('🎨'); setCoverImageUrl(''); setType('digital');
    setPages(''); setTags(''); setSearchKeywords(''); setStatus('published'); setDigitalDownloadUrl('');
    setDownloadInstruction(''); setPhysicalStock('0'); setShippingRequired(false); setShippingNote('');
    setArtistId(''); setIsDigital(true); setIsPhysical(false); setRichBlocks([]);
    setR2Key(''); setR2FileName(''); setR2FileSize(0); setR2FileType(''); setR2UploadMsg('');
    setPhysicalRoyaltyTHB(''); setDigitalRoyaltyPct('');
    setCommissionEnabled(false); setCommissionPct('5'); setMinThb('99'); setMinUsd('2.99');
    setIsNew(false); setIsHot(false);
    setShopSection('books'); setProductTypeIds([]); setCreatorThb('');
    setEditingId(null);
  };

  const startEdit = (pr:any) => {
    setTitle(pr.title||''); setPrice(String(pr.price||'')); setOriginalPrice(String(pr.original_price||''));
    // Load from categories array if available, else fall back to single category field
    setCategories_sel((pr.categories && pr.categories.length ? pr.categories : (pr.category ? [pr.category] : [])).filter((c:string) => c !== 'Others')); setShopSection(pr.shop_section === 'others' ? 'others' : 'books'); setProductTypeIds(pr.shop_section === 'others' ? (pr.product_type_ids?.length ? pr.product_type_ids : [pr.product_category_id]) : []); setCreatorThb(pr.affiliate_commission_thb != null ? String(pr.affiliate_commission_thb) : ''); setDescription(pr.description||''); setImage(pr.image||'🎨');
    setCoverImageUrl(pr.cover_image_url||''); setType(pr.type||'digital'); setPages(String(pr.pages||''));
    setTags((pr.tags||[]).join(', ')); setSearchKeywords(pr.search_keywords||''); setStatus(pr.status||'published');
    setDigitalDownloadUrl(pr.digital_download_url||''); setDownloadInstruction(pr.download_instruction||'');
    setPhysicalStock(String(pr.physical_stock||0)); setShippingRequired(!!pr.shipping_required);
    setShippingNote(pr.shipping_note||''); setArtistId(pr.artist_id||'');
    setIsDigital(pr.is_digital !== false);
    setIsPhysical(!!pr.is_physical);
    setRichBlocks(Array.isArray(pr.rich_description) ? pr.rich_description : []);
    setVariants(Array.isArray(pr.variants) ? pr.variants : []);
    setTitleTh(pr.title_th||''); setTitleEn(pr.title_en||'');
    setPriceTHB(String(pr.price_thb||''));
    setPriceUSD(String(pr.price_usd||''));
    setDescTh(pr.description_th||'');
    setR2Key(pr.r2_key||''); setR2FileName(pr.r2_file_name||'');
    setR2FileSize(pr.file_size||0); setR2FileType(pr.file_type||''); setR2UploadMsg('');
    setPhysicalRoyaltyTHB(pr.artist_physical_royalty_thb != null ? String(pr.artist_physical_royalty_thb) : '');
    setDigitalRoyaltyPct(pr.digital_artist_royalty_percent != null ? String(pr.digital_artist_royalty_percent) : '');
    setCommissionEnabled(!!pr.commission_enabled);
    setCommissionPct(pr.creator_commission_percent != null ? String(pr.creator_commission_percent) : '5');
    setMinThb(pr.minimum_price_thb != null ? String(pr.minimum_price_thb) : '99');
    setMinUsd(pr.minimum_price_usd != null ? String(pr.minimum_price_usd) : '2.99');
    setIsNew(!!pr.is_new); setIsHot(!!pr.is_hot);
    setEditingId(pr.id);
    setShowForm(true);
  };

  const save = async () => {
    const others = shopSection === 'others';
    if (others && (!productTypeIds.length || physicalRoyaltyTHB === '' || creatorThb === '')){setMsg('⚠️ กรุณาเลือกประเภท และใส่ค่าลิขสิทธิ์ศิลปินกับค่าครีเอเตอร์ / Choose a product type and enter both amounts (0 if none).');return;}
    // Coloring themes only apply to coloring books.
    const themes = others ? [] : categories_sel;
    if (!title||!priceTHB||(!others && !themes.length)){setMsg('⚠️ กรุณาใส่ชื่อ ราคา และหมวดหมู่ / Title, price and category required.');return;}
    setSaving(true); setMsg('');
    const body:any = { title, price:parseFloat(priceTHB)||0, category:themes[0]||'', categories:themes, shop_section:shopSection,
      product_type_ids: others ? productTypeIds : undefined,
      affiliate_commission_thb: creatorThb === '' ? null : Number(creatorThb),
      description,
      rich_description:richBlocks.length?richBlocks:null, image,
      cover_image_url:coverImageUrl||null,
      is_digital:!others && isDigital, is_physical:others || isPhysical,
      type:(others || isPhysical)?'physical':'digital', // DB only allows 'digital' or 'physical'
      pages:parseInt(pages)||0,
      tags:tags.split(',').map((t:string)=>t.trim()).filter(Boolean),
      search_keywords: searchKeywords.trim() || null,
      status,
      digital_download_url:isDigital?(digitalDownloadUrl||null):null,
      download_instruction:isDigital?(downloadInstruction||null):null,
      r2_key:isDigital?(r2Key||null):null,
      r2_file_name:isDigital?(r2FileName||null):null,
      file_size:isDigital&&r2FileSize?r2FileSize:null,
      file_type:isDigital?(r2FileType||null):null,
      physical_stock:isPhysical?(parseInt(physicalStock)||0):0,
      shipping_required:isPhysical?shippingRequired:false,
      shipping_note:isPhysical?shippingNote:'',
      artist_id:artistId||undefined,
      variants:variants,
      title_th:titleTh||null, title_en:titleEn||null,
      price_thb:priceTHB?parseFloat(priceTHB):null,
      price_usd:priceUSD?parseFloat(priceUSD):null,
      description_th:descTh||null,
      artist_physical_royalty_thb: physicalRoyaltyTHB ? parseFloat(physicalRoyaltyTHB) : null,
      digital_artist_royalty_percent: digitalRoyaltyPct ? parseFloat(digitalRoyaltyPct) : null,
      commission_enabled: commissionEnabled,
      creator_commission_percent: commissionPct ? parseFloat(commissionPct) : 5,
      minimum_price_thb: minThb ? parseFloat(minThb) : 99,
      minimum_price_usd: minUsd ? parseFloat(minUsd) : 2.99,
      is_new: isNew,
      is_hot: isHot,
    };
    if (originalPrice) body.original_price = parseFloat(originalPrice);
    const result = editingId ? await api.updateProduct(editingId, body) : await api.createProduct(body);
    if (result.error){setMsg('⚠️ '+result.error);}
    else{setShowForm(false);resetForm();load();setMsg('✓ Saved!');}
    setSaving(false); setTimeout(()=>setMsg(''),4000);
  };

  const del = async (id:string) => { if(!confirm('Delete this product?'))return; await api.deleteProduct(id); load(); };

  // Names come from the products themselves, so removed artists stay filterable.
  const artistNames = Array.from(new Set<string>(products.map((pr:any) => pr.artist_name || pr.artistName || '').filter(Boolean))).sort();
  const shownVisible = filteredProducts.filter(pr => pr.status === 'published');
  const shownHidden = filteredProducts.filter(pr => pr.status !== 'published');

  // Hidden = 'draft': off the shop, but kept here with its orders and downloads.
  const setVisibility = async (list:any[], visible:boolean) => {
    if (list.length > 1 && !confirm(`${visible?'Show':'Hide'} ${list.length} products ${visible?'in':'from'} the shop?`)) return;
    setBulkBusy(true); setMsg('');
    let failed = 0;
    for (const pr of list) {
      const res = await api.updateProduct(pr.id, { status: visible ? 'published' : 'draft' }).catch(() => ({ error: 'network' }));
      if (res?.error) failed++;
    }
    setBulkBusy(false); load();
    setMsg(failed ? `⚠️ ${failed} of ${list.length} could not be updated.` : `✓ ${list.length} product${list.length!==1?'s':''} ${visible?'now visible':'hidden'}.`);
    setTimeout(()=>setMsg(''),4000);
  };

  const uploadR2File = async (file: File) => {
    setR2Uploading(true); setR2UploadMsg('');
    try {
      // Step 1: get presigned URL from our API
      const token = localStorage.getItem('fluffy_token');
      let presign: any;
      try {
        const presignRes = await fetch('/api/upload?action=r2', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ fileName: file.name, fileType: file.type, fileSize: file.size }),
        });
        presign = await presignRes.json();
      } catch (e: any) {
        setR2UploadMsg('⚠️ Could not reach server: ' + e.message); setR2Uploading(false); return;
      }
      if (presign.error) { setR2UploadMsg('⚠️ ' + presign.error); setR2Uploading(false); return; }

      // Step 2: PUT file directly to R2 using the presigned URL
      try {
        const putRes = await fetch(presign.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        if (!putRes.ok) {
          setR2UploadMsg('⚠️ R2 upload failed (' + putRes.status + '). Check bucket CORS settings.');
          setR2Uploading(false); return;
        }
      } catch (e: any) {
        setR2UploadMsg('⚠️ R2 upload blocked — configure CORS on your R2 bucket (see console).');
        console.error('[R2 upload] PUT failed. You need to add CORS rules to your R2 bucket.\n' +
          'Cloudflare Dashboard → R2 → your bucket → Settings → CORS Policy:\n' +
          JSON.stringify([{AllowedOrigins:['*'],AllowedMethods:['PUT'],AllowedHeaders:['Content-Type'],MaxAgeSeconds:3600}],null,2));
        setR2Uploading(false); return;
      }

      setR2Key(presign.r2Key);
      setR2FileName(file.name); // original filename — saved as r2_file_name in DB
      setR2FileSize(file.size);
      setR2FileType(file.type);
      setR2UploadMsg('✓ Uploaded');
    } catch (e: any) {
      setR2UploadMsg('⚠️ ' + e.message);
    }
    setR2Uploading(false);
  };

  // Stable input component — NOT defined inside render, uses direct state setters
  const inp = (label:string, value:string, onChange:(v:string)=>void, placeholder='', type='text') => (
    <div>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>{label}</label>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
        onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'}
      />
    </div>
  );

  return (
    <div style={{padding:32}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:24}}>
        <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:0}}>Products</h1>
        <button onClick={()=>{if(showForm&&!editingId){setShowForm(false);resetForm();}else{setShowForm(true);setEditingId(null);resetForm();}}}
          style={{background:P,color:'white',border:'none',cursor:'pointer',padding:'11px 22px',borderRadius:24,fontSize:14,fontWeight:700,fontFamily:'inherit',boxShadow:`0 4px 14px ${P}44`}}>
          {showForm&&!editingId?'✕ Cancel':'+ Add Product'}
        </button>
      </div>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      {showForm&&(
        <div style={{...card,padding:28,marginBottom:24}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
            <h3 style={{fontSize:17,fontWeight:800,color:'#111827',margin:0}}>{editingId?'Edit Product':'New Product'}</h3>
            {editingId&&<button onClick={()=>{setShowForm(false);resetForm();}} style={{background:'none',border:'none',cursor:'pointer',color:'#9ca3af',fontSize:18}}>✕</button>}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            <div style={{gridColumn:'1/-1'}}>{inp('Title (EN) *', title, setTitle, 'Product title in English')}</div>
            {inp('Title (TH)', titleTh, setTitleTh, 'ชื่อสินค้าภาษาไทย')}
            {inp('Title (EN fallback)', titleEn, setTitleEn, 'English title fallback')}
            {inp('ราคาขาย (THB ฿) *', priceTHB, setPriceTHB, '350', 'number')}
            {inp('Price (USD $)', priceUSD, setPriceUSD, '9.99', 'number')}
            {inp('ราคาเปรียบเทียบ (THB ฿)', originalPrice, setOriginalPrice, '490', 'number')}
            <div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:10}}>หมวดร้านค้า / Shop Section</label>
              <div style={{display:'flex',gap:12,flexWrap:'wrap' as const}}>
                {([['books','📚 สมุดระบายสี / Coloring Book'],['others','🎁 สินค้าอื่นๆ / Others']] as const).map(([value,label])=>(
                  <label key={value} style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer',background:shopSection===value?P+'15':'#f9fafb',border:`2px solid ${shopSection===value?P:'#e5e7eb'}`,borderRadius:12,padding:'10px 18px',fontSize:13,fontWeight:700,color:shopSection===value?P:'#374151'}}>
                    <input type="radio" name="shop-section" checked={shopSection===value} style={{accentColor:P}}
                      onChange={()=>{setShopSection(value); if(value==='others'){setIsPhysical(true);setIsDigital(false);}}} />
                    {label}
                  </label>
                ))}
              </div>
              {shopSection==='others'&&<div style={{marginTop:12,padding:'14px 16px',borderRadius:12,background:'#fffbeb',border:'1px solid #fcd34d'}}>
                <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>ประเภทสินค้า / Product Type * (เลือกได้หลายอย่าง)</label>
                <div style={{display:'flex',flexWrap:'wrap' as const,gap:7,marginBottom:6}}>
                  {productTypes.map((t:any)=>{
                    const on = productTypeIds.includes(t.id);
                    return (
                      <label key={t.id} style={{display:'flex',alignItems:'center',gap:5,cursor:'pointer',background:on?P+'15':'white',border:`1.5px solid ${on?P:'#e5e7eb'}`,borderRadius:20,padding:'5px 12px',fontSize:12,fontWeight:600,color:on?P:'#374151'}}>
                        <input type="checkbox" checked={on} onChange={e=>setProductTypeIds(prev=>e.target.checked?[...prev,t.id]:prev.filter(x=>x!==t.id))} style={{accentColor:P,width:13,height:13}} />
                        {t.name_en} / {t.name_th}
                      </label>
                    );
                  })}
                </div>
                <div style={{fontSize:11,color:'#92400e',marginBottom:12,lineHeight:1.6}}>Add more types in Admin → Categories. To sell one design as sticker, pin badge and set, tick both types and add each choice with its price under Product Variants.</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  {inp('Artist royalty per item (฿) *', physicalRoyaltyTHB, setPhysicalRoyaltyTHB, 'e.g. 15', 'number')}
                  {inp('Fluffy Creator earns per item (฿) *', creatorThb, setCreatorThb, 'e.g. 5', 'number')}
                </div>
                <div style={{fontSize:11,color:'#92400e',marginTop:8,lineHeight:1.6}}>
                  {Number(priceTHB)>0 && `Of the ฿${priceTHB} price: artist ${Math.round(Number(physicalRoyaltyTHB||0)/Number(priceTHB)*100)}%, creator ${Math.round(Number(creatorThb||0)/Number(priceTHB)*100)}%. `}
                  These are used for variants without their own amount (see Product Variants below). Shipping is ฿25 per order, free from ฿500 or with 2+ coloring books.
                </div>
              </div>}
            </div>
            {shopSection==='books'&&<div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Category *</label>
              <div style={{display:'flex',flexWrap:'wrap' as const,gap:7,padding:'4px 0',marginBottom:6}}>
                  {categories.length === 0
                    ? <div style={{fontSize:12,color:'#f59e0b',fontWeight:600}}>⚠️ No categories yet — go to Admin → 🏷️ Categories to add some.</div>
                    : categories.map(cat=>(
                      <label key={cat} style={{display:'flex',alignItems:'center',gap:5,cursor:'pointer',background:categories_sel.includes(cat)?P+'15':'#f9fafb',border:`1.5px solid ${categories_sel.includes(cat)?P:'#e5e7eb'}`,borderRadius:20,padding:'5px 12px',fontSize:12,fontWeight:600,color:categories_sel.includes(cat)?P:'#374151',transition:'all 0.1s'}}>
                        <input type="checkbox" checked={categories_sel.includes(cat)} onChange={e=>{setCategories_sel(prev=>e.target.checked?[...prev,cat]:prev.filter(c=>c!==cat));}} style={{accentColor:P,width:13,height:13}} />
                        {cat}
                      </label>
                    ))
                  }
                </div>

            </div>}
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Artist</label>
              <select value={artistId} onChange={e=>setArtistId(e.target.value)} style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}>
                <option value="">Select artist...</option>
                {artists.map((a:any)=><option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            {shopSection==='books'&&<div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:10}}>ประเภทสินค้า / Product Type</label>
              <div style={{display:'flex',gap:12,flexWrap:'wrap' as const}}>
                <label style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer',background:isDigital?'#dbeafe':'#f9fafb',border:`2px solid ${isDigital?'#3b82f6':'#e5e7eb'}`,borderRadius:12,padding:'10px 18px',fontSize:13,fontWeight:700,color:isDigital?'#1d4ed8':'#374151',transition:'all 0.1s'}}>
                  <input type="checkbox" checked={isDigital} onChange={e=>setIsDigital(e.target.checked)} style={{width:16,height:16,accentColor:'#3b82f6'}} />
                  ⬇️ ไฟล์ดิจิทัล / Digital File
                </label>
                <label style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer',background:isPhysical?'#d1fae5':'#f9fafb',border:`2px solid ${isPhysical?'#10b981':'#e5e7eb'}`,borderRadius:12,padding:'10px 18px',fontSize:13,fontWeight:700,color:isPhysical?'#065f46':'#374151',transition:'all 0.1s'}}>
                  <input type="checkbox" checked={isPhysical} onChange={e=>setIsPhysical(e.target.checked)} style={{width:16,height:16,accentColor:'#10b981'}} />
                  📦 สินค้าจัดส่ง / Physical Product
                </label>
              </div>
            </div>}
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Status</label>
              <select value={status} onChange={e=>setStatus(e.target.value)} style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}>
                <option value="published">✅ Published</option>
                <option value="draft">📝 Draft</option>
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Badges</label>
              <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
                <label style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer',background:isNew?'#f3e8ff':'#f9fafb',border:`2px solid ${isNew?'#c084fc':'#e5e7eb'}`,borderRadius:12,padding:'9px 16px',fontSize:13,fontWeight:700,color:isNew?'#7c3aed':'#374151'}}>
                  <input type="checkbox" checked={isNew} onChange={e=>setIsNew(e.target.checked)} style={{width:15,height:15,accentColor:'#c084fc'}} />
                  ✨ New
                </label>
                <label style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer',background:isHot?'#fee2e2':'#f9fafb',border:`2px solid ${isHot?'#ef4444':'#e5e7eb'}`,borderRadius:12,padding:'9px 16px',fontSize:13,fontWeight:700,color:isHot?'#dc2626':'#374151'}}>
                  <input type="checkbox" checked={isHot} onChange={e=>setIsHot(e.target.checked)} style={{width:15,height:15,accentColor:'#ef4444'}} />
                  🔥 Hot
                </label>
              </div>
              <div style={{fontSize:11,color:'#9ca3af',marginTop:6}}>New auto-shows for 30 days after creation. Tick to force it on; tick Hot to feature.</div>
            </div>
            {inp('Emoji Icon', image, setImage, '🎨')}
            {inp('Pages', pages, setPages, '30', 'number')}
            <div style={{gridColumn:'1/-1'}}><ImageUpload label="Cover Image" value={coverImageUrl} onChange={setCoverImageUrl} folder="products" hint="Recommended: 800×600px" /></div>
            {isDigital&&(
              <div style={{gridColumn:'1/-1',background:'#eff6ff',border:'1.5px solid #bfdbfe',borderRadius:14,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:800,color:'#1d4ed8',marginBottom:12}}>⬇️ Digital File Settings</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
                  {inp('ราคาไฟล์ดิจิทัล (THB ฿)', priceTHB, setPriceTHB, '149', 'number')}
                  {inp('Digital Price (USD $)', priceUSD, setPriceUSD, '3.99', 'number')}
                </div>

                {/* R2 file upload */}
                <div style={{marginBottom:10}}>
                  <div style={{fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>📁 Digital File (R2) <span style={{fontWeight:400,color:'#9ca3af'}}>PDF · ZIP · PNG · max 200 MB</span></div>
                  {r2Key ? (
                    <div style={{background:'white',border:'1.5px solid #86efac',borderRadius:10,padding:'10px 14px',display:'flex',alignItems:'center',gap:10}}>
                      <span style={{fontSize:20}}>{r2FileType==='application/pdf'?'📄':r2FileType==='image/png'?'🖼️':'🗜️'}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:13,fontWeight:700,color:'#065f46',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' as const}}>{r2FileName}</div>
                        <div style={{fontSize:11,color:'#9ca3af'}}>{r2FileType} · {r2FileSize?(r2FileSize/1024/1024).toFixed(2)+' MB':''}</div>
                      </div>
                      <label style={{cursor:'pointer',flexShrink:0}}>
                        <span style={{fontSize:12,fontWeight:700,color:'#2563eb',background:'#dbeafe',borderRadius:8,padding:'4px 10px'}}>🔄 Replace</span>
                        <input type="file" accept=".pdf,.zip,.png" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)uploadR2File(f);e.target.value='';}} />
                      </label>
                    </div>
                  ) : (
                    <label style={{cursor:r2Uploading?'not-allowed':'pointer',display:'block'}}>
                      <div style={{background:r2Uploading?'#f3f4f6':'white',border:`2px dashed ${r2Uploading?'#d1d5db':'#93c5fd'}`,borderRadius:10,padding:'14px',textAlign:'center' as const,fontSize:13,color:r2Uploading?'#9ca3af':'#2563eb',fontWeight:700,transition:'all 0.15s'}}>
                        {r2Uploading ? '⏳ Uploading...' : '📤 Upload Digital File'}
                      </div>
                      <input type="file" accept=".pdf,.zip,.png" style={{display:'none'}} disabled={r2Uploading} onChange={e=>{const f=e.target.files?.[0];if(f)uploadR2File(f);e.target.value='';}} />
                    </label>
                  )}
                  {r2UploadMsg&&<div style={{marginTop:6,fontSize:12,fontWeight:600,color:r2UploadMsg.startsWith('✓')?'#059669':'#dc2626'}}>{r2UploadMsg}</div>}
                </div>

                <div style={{marginBottom:8}}>{inp('Download Instructions', downloadInstruction, setDownloadInstruction, 'วิธีดาวน์โหลดไฟล์ / How to access download...', false)}</div>
                <div style={{margin:'12px 0 8px'}}>
                  {inp('Artist Royalty % (default 70)', digitalRoyaltyPct, setDigitalRoyaltyPct, '70', 'number')}
                </div>
                <div style={{fontSize:11,color:'#1d4ed8',marginBottom:8}}>Artist earns: sale price × royalty % — e.g. 70% means artist gets 70%, platform keeps 30%</div>
                <div style={{fontSize:12,color:'#1d4ed8',background:'#dbeafe',borderRadius:8,padding:'8px 12px'}}>
                  💡 ไฟล์จะถูกเก็บใน Cloudflare R2 — ลิงค์ดาวน์โหลดจะถูกสร้างเมื่อลูกค้าชำระเงินแล้ว
                </div>

                {/* Fluffy Creator commission (digital affiliate from community ?ref= links) */}
                <div style={{marginTop:12,padding:'12px 14px',borderRadius:10,border:'1.5px solid #ede9fe',background:'#faf5ff'}}>
                  <label style={{display:'flex',alignItems:'center',gap:8,fontSize:13,fontWeight:800,color:'#6d28d9',cursor:'pointer'}}>
                    <input type="checkbox" checked={commissionEnabled} onChange={e=>setCommissionEnabled(e.target.checked)} /> 🌷 Enable Fluffy Creator commission
                  </label>
                  <div style={{fontSize:11,color:'#7c3aed',margin:'4px 0 10px'}}>Pays a % to the approved creator whose community link (?ref=) led to the sale. No commission below the minimum price.</div>
                  {commissionEnabled && (
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                      {inp('Commission % (default 5)', commissionPct, setCommissionPct, '5', 'number')}
                      {inp('Min price THB (default 99)', minThb, setMinThb, '99', 'number')}
                      {inp('Min price USD (default 2.99)', minUsd, setMinUsd, '2.99', 'number')}
                    </div>
                  )}
                </div>
              </div>
            )}
            {isPhysical&&(
              <div style={{gridColumn:'1/-1',background:'#f0fdf4',border:'1.5px solid #bbf7d0',borderRadius:14,padding:'16px 18px'}}>
                <div style={{fontSize:13,fontWeight:800,color:'#065f46',marginBottom:12}}>📦 {shopSection==='others' ? 'Stock and Shipping' : 'Physical Book Settings'}</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:8}}>
                  {inp('Stock Quantity', physicalStock, setPhysicalStock, '0', 'number')}
                  {inp('Shipping Note', shippingNote, setShippingNote, 'น้ำหนัก/ขนาด/ระยะเวลาจัดส่ง', false)}
                </div>
                <div style={{fontSize:12,color:'#065f46',background:'#dcfce7',borderRadius:8,padding:'8px 12px',marginBottom:8}}>
                  💡 เพิ่ม Variant ด้านล่างสำหรับรูปแบบต่างๆ เช่น สันห่วงปกติ / สันห่วงเปิดบน พร้อมราคาแต่ละแบบ
                </div>
                <label style={{display:'flex',gap:8,alignItems:'center',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>
                  <input type="checkbox" checked={shippingRequired} onChange={e=>setShippingRequired(e.target.checked)} style={{width:14,height:14,accentColor:'#10b981'}} />
                  ต้องจัดส่ง / Shipping Required
                </label>
                {shopSection==='books'&&<>
                <div style={{marginTop:10}}>{inp('Artist Royalty per item THB (default 100)', physicalRoyaltyTHB, setPhysicalRoyaltyTHB, '100', 'number')}</div>
                <div style={{fontSize:11,color:'#065f46'}}>Artist earns this fixed amount per physical item sold.</div>
                <div style={{marginTop:10}}>{inp('Fluffy Creator earns per copy ฿ (empty = 6% of price)', creatorThb, setCreatorThb, '6%', 'number')}</div>
                </>}
              </div>
            )}
            <div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Description (EN)</label>
              <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3}
                style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Description (TH) คำอธิบาย</label>
              <textarea value={descTh} onChange={e=>setDescTh(e.target.value)} rows={3}
                style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:8}}>Rich Description</label>
              <RichDescEditor blocks={richBlocks} onChange={setRichBlocks} />
            </div>
            <div style={{gridColumn:'1/-1'}}>{inp('Tags (comma-separated)', tags, setTags, 'bunnies, garden, spring')}</div>
            <div style={{gridColumn:'1/-1'}}>{inp('Search Keywords (comma-separated, Thai/English)', searchKeywords, setSearchKeywords, 'เงือก, นางเงือก, ทะเล, ocean, sea, mermaid')}</div>
            <div style={{gridColumn:'1/-1'}}>
              <VariantsEditor variants={variants} onChange={setVariants}
                artistDefault={physicalRoyaltyTHB || (shopSection==='books' ? '100' : '')}
                creatorDefault={creatorThb || (shopSection==='books' ? '6%' : '')} />
            </div>
          </div>
          <div style={{display:'flex',gap:10,marginTop:20}}>
            <button onClick={save} disabled={saving} style={{background:saving?P+'88':P,color:'white',border:'none',cursor:'pointer',padding:'11px 28px',borderRadius:20,fontSize:14,fontWeight:700,fontFamily:'inherit'}}>{saving?'Saving...':'Save Product'}</button>
            <button onClick={()=>{setShowForm(false);resetForm();}} style={{background:'white',border:'1.5px solid #e5e7eb',color:'#6b7280',cursor:'pointer',padding:'11px 22px',borderRadius:20,fontSize:14,fontWeight:600,fontFamily:'inherit'}}>Cancel</button>
          </div>
        </div>
      )}

      {/* Search + filters */}
      <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap' as const,alignItems:'center'}}>
        <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} placeholder="Search title, artist, category…"
          style={{flex:'1 1 200px',padding:'9px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}
          onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
        <select value={filterArtist} onChange={e=>setFilterArtist(e.target.value)}
          style={{padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white',cursor:'pointer'}}>
          <option value="">All Artists</option>
          {artistNames.map(n=><option key={n} value={n}>{n}</option>)}
        </select>
        <select value={filterCategory} onChange={e=>setFilterCategory(e.target.value)}
          style={{padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white',cursor:'pointer'}}>
          <option value="">All Categories</option>
          {productTypes.map((t:any)=><option key={t.id} value={t.name_en}>{t.name_en}</option>)}
          {categories.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterVisibility} onChange={e=>setFilterVisibility(e.target.value)}
          style={{padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white',cursor:'pointer'}}>
          <option value="">Visible + Hidden</option>
          <option value="visible">Visible only</option>
          <option value="hidden">Hidden only</option>
        </select>
        <span style={{fontSize:12,color:'#9ca3af',fontWeight:600,whiteSpace:'nowrap' as const}}>
          Showing {filteredProducts.length} product{filteredProducts.length!==1?'s':''}
        </span>
        {shownVisible.length>0&&<button onClick={()=>setVisibility(shownVisible,false)} disabled={bulkBusy}
          style={{padding:'8px 14px',borderRadius:10,border:'1px solid #fcd34d',background:'#fffbeb',cursor:bulkBusy?'default':'pointer',fontSize:12,fontWeight:700,color:'#b45309',fontFamily:'inherit'}}>
          {bulkBusy?'Saving...':`🙈 Hide all shown (${shownVisible.length})`}
        </button>}
        {shownHidden.length>0&&<button onClick={()=>setVisibility(shownHidden,true)} disabled={bulkBusy}
          style={{padding:'8px 14px',borderRadius:10,border:'1px solid #6ee7b7',background:'#d1fae5',cursor:bulkBusy?'default':'pointer',fontSize:12,fontWeight:700,color:'#065f46',fontFamily:'inherit'}}>
          {bulkBusy?'Saving...':`👁 Show all shown (${shownHidden.length})`}
        </button>}
      </div>

      <div style={{...card,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{['','TITLE','ARTIST','CATEGORY','PRICE','STATUS',''].map((h,i)=><th key={i} style={{textAlign:'left',padding:'12px 16px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>
          <tbody>{filteredProducts.map(pr=>(
            <tr key={pr.id} style={{borderBottom:'1px solid #f9fafb'}}
              onMouseEnter={e=>(e.currentTarget.style.background='#fafafa')}
              onMouseLeave={e=>(e.currentTarget.style.background='white')}>
              <td style={{padding:'14px 16px',width:52,fontSize:28}}>{pr.cover_image_url?<img src={pr.cover_image_url} style={{width:36,height:36,borderRadius:8,objectFit:'cover'}}/>:pr.image}</td>
              <td style={{padding:'14px 16px',fontWeight:700,color:'#111827',fontSize:14}}><div className="admin-product-title">{pr.title}</div></td>
              <td style={{padding:'14px 16px',fontSize:13,color:'#6b7280'}}>{pr.artist_name||pr.artistName}</td>
              <td style={{padding:'14px 16px'}}>
                <div style={{display:'flex',gap:4,flexWrap:'wrap' as const}}>
                  {(pr.categories && pr.categories.length ? pr.categories : (pr.category ? [pr.category] : [])).map((cat:string) => (
                    <Badge key={cat} color={P} bg="#fce7f3" text={cat} />
                  ))}
                </div>
              </td>
              <td style={{padding:'14px 16px',fontWeight:800,color:'#111827',fontSize:14}}>฿{pr.price_thb > 0 ? Number(pr.price_thb).toLocaleString('th-TH') : pr.price_thb || '—'}</td>
              <td style={{padding:'14px 16px'}}><Badge color={pr.status==='published'?'#059669':'#6b7280'} bg={pr.status==='published'?'#d1fae5':'#f3f4f6'} text={pr.status==='published'?'Visible':'Hidden'}/></td>
              <td style={{padding:'14px 16px'}}>
                <div style={{display:'flex',gap:6}}>
                  <button onClick={()=>startEdit(pr)} style={{padding:'5px 14px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>Edit</button>
                  <button onClick={()=>setVisibility([pr],pr.status!=='published')} disabled={bulkBusy} style={{padding:'5px 14px',borderRadius:8,border:'1px solid #fcd34d',background:'#fffbeb',cursor:'pointer',fontSize:12,fontWeight:600,color:'#b45309'}}>{pr.status==='published'?'Hide':'Show'}</button>
                  <button onClick={()=>del(pr.id)} style={{padding:'5px 14px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:600,color:'#ef4444'}}>Delete</button>
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {filteredProducts.length===0&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>{products.length===0?'No products yet. Click "+ Add Product" to get started!':'No products match your search.'}</div>}
      </div>
    </div>
  );
}

// ── Orders ─────────────────────────────────────────────────────────────────
function OrdersTab({ staff }: { staff?: boolean }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [tracking, setTracking] = useState('');
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showInactive, setShowInactive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [marking, setMarking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState('');
  const [reminderIds, setReminderIds] = useState<string[]>([]);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [sendingReminderSingle, setSendingReminderSingle] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [resettingDownload, setResettingDownload] = useState<Record<number,boolean>>({});
  const [increasingLimit, setIncreasingLimit] = useState<Record<string,boolean>>({});

  const applyDownloadItems = (newItems: any[]) => {
    const updated = { ...selected, items: newItems };
    setSelected(updated);
    setOrders((prev: any[]) => prev.map(o => o.id === selected.id ? updated : o));
  };

  const resetDownloads = async (itemIdx: number) => {
    if (!selected) return;
    if (!confirm(`Reset download count for "${selected.items[itemIdx]?.title}"?\nThis will allow the customer to download again from 0.`)) return;
    setResettingDownload(prev => ({ ...prev, [itemIdx]: true }));
    const token = localStorage.getItem('fluffy_token') || '';
    const r = await fetch(`/api/orders?action=reset-downloads&id=${selected.id}&item=${itemIdx}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (d.error) { setMsg('⚠️ ' + d.error); }
    else {
      applyDownloadItems(d.items);
      setMsg('✓ Download count reset to 0');
      await loadEmailLogs(selected.id);
      setTimeout(() => setMsg(''), 4000);
    }
    setResettingDownload(prev => ({ ...prev, [itemIdx]: false }));
  };

  const increaseLimit = async (itemIdx: number, amount: number) => {
    if (!selected) return;
    const key = `${itemIdx}-${amount}`;
    setIncreasingLimit(prev => ({ ...prev, [key]: true }));
    const token = localStorage.getItem('fluffy_token') || '';
    const r = await fetch(`/api/orders?action=increase-download-limit&id=${selected.id}&item=${itemIdx}&amount=${amount}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (d.error) { setMsg('⚠️ ' + d.error); }
    else {
      applyDownloadItems(d.items);
      setMsg(`✓ Download limit increased by +${amount}`);
      await loadEmailLogs(selected.id);
      setTimeout(() => setMsg(''), 4000);
    }
    setIncreasingLimit(prev => ({ ...prev, [key]: false }));
  };

  const loadEmailLogs = async (orderId: string) => {
    const token = localStorage.getItem('fluffy_token') || '';
    try {
      const r = await fetch(`/api/orders?action=email-logs&id=${orderId}`, { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setEmailLogs(Array.isArray(d) ? d : []);
    } catch { setEmailLogs([]); }
  };

  const sendSingleReminder = async () => {
    if (!selected) return;
    setSendingReminderSingle(true);
    const token = localStorage.getItem('fluffy_token') || '';
    const r = await fetch(`/api/orders?action=reminder&id=${selected.id}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    const d = await r.json();
    if (d.error) { setMsg('⚠️ ' + d.error); }
    else {
      const now = new Date().toISOString();
      setOrders(prev => prev.map(o => o.id === selected.id ? { ...o, payment_reminder_sent_at: now } : o));
      setSelected((prev: any) => ({ ...prev, payment_reminder_sent_at: now }));
      setMsg('✓ Reminder sent!');
      await loadEmailLogs(selected.id);
    }
    setSendingReminderSingle(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const load = () => api.allOrders().then(o=>setOrders(Array.isArray(o)?o:[]));
  useEffect(()=>{load();},[]);

  const sendReminders = async () => {
    if (!reminderIds.length) return;
    setSendingReminder(true);
    const token = localStorage.getItem('fluffy_token') || '';
    const res = await fetch('/api/orders?action=reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ orderIds: reminderIds }),
    });
    const data = await res.json();
    if (data.error) { setMsg('⚠️ ' + data.error); }
    else {
      setOrders(prev => prev.map(o => reminderIds.includes(o.id) ? { ...o, payment_reminder_sent_at: new Date().toISOString() } : o));
      setReminderIds([]);
      setMsg('✓ Sent reminders to ' + reminderIds.length + ' order(s)');
    }
    setSendingReminder(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const select = (o:any) => {
    setSelected(o);
    setTracking(o.tracking_number||'');
    setProvider(o.shipping_provider||'');
    setStatus(o.status);
    setMsg('');
    setEmailLogs([]);
    loadEmailLogs(o.id);
    // On phones the order opens above the list, so bring it into view.
    if (window.innerWidth < 768) setTimeout(()=>document.querySelector('.admin-order-detail')?.scrollIntoView({behavior:'smooth'}), 50);
  };

  const save = async () => {
    if (!selected) return; setSaving(true);
    const updated = await api.updateOrder(selected.id, { status, tracking_number:tracking, shipping_provider:provider });
    if (updated?.error) { setSaving(false); setStatus(selected.status); setMsg('⚠️ ' + updated.error); setTimeout(()=>setMsg(''),5000); return; }
    setOrders(prev=>prev.map(o=>o.id===selected.id?{...o,...updated}:o));
    setSelected((prev:any)=>({...prev,...updated})); setSaving(false); setMsg('✓ Updated!');
    await loadEmailLogs(selected.id);
    setTimeout(()=>setMsg(''),3000);
  };

  const markPaid = async () => {
    if (!selected) return; setMarking(true);
    try {
      const token = localStorage.getItem('fluffy_token');
      const r = await fetch(`/api/orders?action=pay&id=${selected.id}`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});
      const updated = await r.json();
      if (updated.error) setMsg('⚠️ '+updated.error);
      else { setOrders(prev=>prev.map(o=>o.id===selected.id?updated:o)); setSelected(updated); setMsg('✓ Marked as paid!'); adminChanged(); await loadEmailLogs(selected.id); }
    } catch { setMsg('⚠️ Failed.'); }
    setMarking(false); setTimeout(()=>setMsg(''),4000);
  };

  const rejectSlip = async () => {
    if (!selected || !rejectReason) return;
    setRejecting(true);
    try {
      const token = localStorage.getItem('fluffy_token');
      const r = await fetch(`/api/orders?action=reject-slip&id=${selected.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: rejectReason, note: rejectNote }),
      });
      // Safe JSON parse — Vercel may return non-JSON on timeout even if the action succeeded
      let updated: any = null;
      try { updated = await r.json(); } catch {}
      adminChanged();
      if (updated?.error) {
        setMsg('⚠️ ' + updated.error);
      } else {
        // Reload order from server to get fresh state (handles timeout/partial response)
        const fresh = await api.allOrders().then((all: any[]) => all.find(o => o.id === selected.id));
        const next = fresh || updated || selected;
        setOrders(prev => prev.map(o => o.id === selected.id ? next : o));
        setSelected(next);
        setStatus(next.status);
        setRejectOpen(false);
        setRejectReason('');
        setRejectNote('');
        setMsg('✓ Slip rejected — customer notified.');
        await loadEmailLogs(selected.id);
      }
    } catch { setMsg('⚠️ Failed.'); }
    setRejecting(false);
    setTimeout(() => setMsg(''), 5000);
  };

  const deleteOrder = async (id:string) => {
    if (!confirm('Delete this order? This cannot be undone.')) return;
    setDeleting(true);
    await api.deleteOrder(id);
    setOrders(prev=>prev.filter(o=>o.id!==id));
    if (selected?.id===id) setSelected(null);
    setDeleting(false);
  };

  const printSlip = (o:any) => {
    const sa = o.shipping_address || {};
    const addr = typeof sa === 'string' ? sa : [sa.address,sa.province,sa.postal_code,sa.country].filter(Boolean).join(', ');
    const ref = (o.id||'').slice(-8).toUpperCase();
    const totalTHB = o.total_thb || o.total_amount || (parseFloat(o.total||'0')*35);
    const shippingTHB = o.shipping_thb || 0;

    // Build item rows from snapshot fields — same data as admin order detail
    const esc = (v:any) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const itemRows = (o.items||[]).map((i:any) => {
      const optionType: string = i.optionType || (i.type==='digital' ? 'digital' : 'physical');
      const optionName: string = i.optionName || i.variant?.name || '';
      const qty: number = i.qty || 1;
      const unitPrice: number = i.unitPriceTHB || i.price_thb || (i.price ? Math.round(i.price*35) : 0);
      const lineTotal: number = i.lineTotalTHB || (unitPrice * qty);
      return `
        <div class="item">
          <div class="item-title">${esc(i.title)}</div>
          ${optionName ? `<div class="item-variant">📌 ${esc(optionName)}</div>` : ''}
          <div class="item-meta">${optionType === 'digital' ? '⬇️ Digital' : '📦 Physical'} · Qty: ${esc(qty)}</div>
          <div class="item-price">
            ฿${lineTotal.toLocaleString('th-TH')}
            ${qty > 1 ? `<span class="unit-price">฿${unitPrice.toLocaleString('th-TH')} × ${qty}</span>` : ''}
          </div>
        </div>`;
    }).join('');

    const w = window.open('','_blank');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>Packing Slip #${ref}</title>
      <style>
        body { font-family: 'Sarabun', sans-serif; padding: 24px; max-width: 420px; margin: 0 auto; color: #111; }
        h2 { margin: 0 0 4px; font-size: 18px; }
        .order-ref { font-size: 13px; color: #555; margin-bottom: 4px; }
        .date { font-size: 11px; color: #888; margin-bottom: 16px; }
        hr { border: none; border-top: 1px solid #ddd; margin: 12px 0; }
        .section-title { font-size: 11px; font-weight: 700; color: #888; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 8px; }
        .ship-to { font-size: 13px; line-height: 1.6; margin-bottom: 4px; }
        .item { background: #f9fafb; border-radius: 6px; padding: 10px 12px; margin-bottom: 8px; border-left: 3px solid #d1fae5; }
        .item.digital { border-left-color: #bfdbfe; }
        .item-title { font-weight: 700; font-size: 13px; margin-bottom: 3px; }
        .item-variant { font-size: 12px; color: #374151; font-weight: 600; margin-bottom: 2px; }
        .item-meta { font-size: 11px; color: #6b7280; margin-bottom: 4px; }
        .item-price { font-weight: 800; font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
        .unit-price { font-size: 10px; color: #9ca3af; font-weight: 400; }
        .totals { margin-top: 4px; }
        .total-row { display: flex; justify-content: space-between; font-size: 12px; color: #555; margin: 3px 0; }
        .total-row.grand { font-weight: 900; font-size: 15px; color: #111; margin-top: 6px; padding-top: 6px; border-top: 1px solid #ddd; }
        @media print { body { padding: 8px; } }
      </style>
    </head><body>
      <h2>📦 Packing Slip</h2>
      <div class="order-ref">Order #${ref}</div>
      <div class="date">${new Date(o.created_at).toLocaleString('th-TH')}</div>
      <hr>
      <div class="section-title">Ship To</div>
      <div class="ship-to">
        <strong>${esc(o.customer_name)}</strong><br>
        ${addr ? esc(addr) + '<br>' : ''}
        ${esc(o.customer_phone)}
      </div>
      <hr>
      <div class="section-title">Items</div>
      ${itemRows}
      <hr>
      <div class="totals">
        ${shippingTHB > 0 ? `<div class="total-row"><span>Shipping</span><span>฿${shippingTHB.toLocaleString('th-TH')}</span></div>` : ''}
        <div class="total-row grand"><span>Total</span><span>฿${Number(totalTHB).toLocaleString('th-TH')}</span></div>
      </div>
      <script>window.print();<\/script>
    </body></html>`);
  };

  const ACTIVE_STATUSES = ['pending_payment','payment_submitted','paid','packing','shipped'];
  const INACTIVE_STATUSES = ['delivered','cancelled'];
  const filteredOrders = filterStatus==='all' ? orders : orders.filter(o=>o.status===filterStatus);
  const activeOrders   = filteredOrders.filter(o=>ACTIVE_STATUSES.includes(o.status));
  const inactiveOrders = filteredOrders.filter(o=>INACTIVE_STATUSES.includes(o.status));
  const DIGITAL_ONLY_STATUS_OPTS = ['pending_payment','payment_submitted','delivered','cancelled'];
  const PHYSICAL_STATUS_OPTS = ['pending_payment','payment_submitted','paid','packing','shipped','delivered','cancelled'];
  const STATUS_OPTS = ['pending_payment','payment_submitted','paid','packing','shipped','delivered','cancelled'];
  const FILTER_TABS = [{k:'all',label:'All'},{k:'pending_payment',label:'Pending'},{k:'payment_submitted',label:'Submitted'},{k:'paid',label:'Paid'},{k:'packing',label:'Preparing'},{k:'shipped',label:'Shipped'},{k:'delivered',label:'Delivered'},{k:'cancelled',label:'Cancelled'}];

  const fmtAddr = (sa:any) => {
    if (!sa) return '';
    if (typeof sa === 'string') return sa;
    return [sa.address,sa.province,sa.postal_code,sa.country].filter(Boolean).join(', ');
  };

  return (
    <div style={{padding:24}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <h1 style={{fontSize:24,fontWeight:900,color:'#111827',margin:0}}>Orders ({filteredOrders.length})</h1>
      </div>

      {/* Reminder panel */}
      {(()=>{
        const now = Date.now();
        const eligible = orders.filter(o => o.status==='pending_payment' && !o.slip_url && (now - new Date(o.created_at).getTime()) > 48*60*60*1000);
        if (staff || !eligible.length) return null;
        return (
          <div style={{background:'#fef3c7',border:'1.5px solid #fcd34d',borderRadius:14,padding:'12px 16px',marginBottom:16,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap' as const}}>
            <span style={{fontSize:13,color:'#92400e',fontWeight:700}}>⏰ {eligible.length} order(s) pending 48h+ without slip</span>
            <div style={{display:'flex',gap:8,flexWrap:'wrap' as const,flex:1}}>
              {eligible.map((o:any)=>(
                <label key={o.id} style={{display:'flex',gap:5,alignItems:'center',cursor:'pointer',fontSize:12,color:'#92400e',fontWeight:600,background:'white',borderRadius:8,padding:'3px 8px',border:'1px solid #fcd34d'}}>
                  <input type="checkbox" checked={reminderIds.includes(o.id)} onChange={e=>setReminderIds(prev=>e.target.checked?[...prev,o.id]:prev.filter(x=>x!==o.id))} style={{accentColor:'#d97706'}} />
                  #{(o.id||'').slice(-6).toUpperCase()}{o.payment_reminder_sent_at?' (reminded)':''}
                </label>
              ))}
            </div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              {msg&&<span style={{fontSize:12,color:'#059669',fontWeight:600}}>{msg}</span>}
              <button onClick={sendReminders} disabled={!reminderIds.length||sendingReminder}
                style={{background:reminderIds.length?'#d97706':'#e5e7eb',color:reminderIds.length?'white':'#9ca3af',border:'none',cursor:reminderIds.length&&!sendingReminder?'pointer':'not-allowed',padding:'8px 14px',borderRadius:10,fontSize:12,fontWeight:700,fontFamily:'inherit'}}>
                {sendingReminder?'Sending...':'📧 Send Reminder'}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Status filter tabs */}
      <div style={{display:'flex',gap:6,marginBottom:16,flexWrap:'wrap' as const}}>
        {FILTER_TABS.map(ft=>{
          const count = ft.k==='all'?orders.length:orders.filter(o=>o.status===ft.k).length;
          return (
            <button key={ft.k} onClick={()=>setFilterStatus(ft.k)} style={{padding:'6px 14px',borderRadius:20,border:`1.5px solid ${filterStatus===ft.k?P:'#e5e7eb'}`,background:filterStatus===ft.k?P:'white',color:filterStatus===ft.k?'white':'#374151',cursor:'pointer',fontSize:12,fontWeight:600,fontFamily:'inherit'}}>
              {ft.label} <span style={{opacity:0.7}}>({count})</span>
            </button>
          );
        })}
      </div>

      <div className="admin-orders" style={{display:'grid',gridTemplateColumns:'1fr 380px',gap:20,alignItems:'start'}}>
        <div style={{...card,overflow:'hidden'}}>
          {(()=>{
            const renderRows = (list: any[]) => list.map(o=>{
              const[c,bg]=STATUS_COLOR[o.status]||['#6b7280','#f1f5f9'];
              const thb = o.total_thb||o.total_amount||(parseFloat(o.total||'0')*35);
              return (
                <tr key={o.id} style={{borderBottom:'1px solid #f9fafb',cursor:'pointer',background:selected?.id===o.id?'#fdf2f8':'white'}}
                  onClick={()=>select(o)} onMouseEnter={e=>{if(selected?.id!==o.id)e.currentTarget.style.background='#fafafa';}} onMouseLeave={e=>{if(selected?.id!==o.id)e.currentTarget.style.background='white';}}>
                  <td style={{padding:'11px 12px',fontSize:12,fontWeight:700,color:P}}>#{(o.id||'').slice(-8).toUpperCase()}</td>
                  <td style={{padding:'11px 12px',fontSize:11,color:'#9ca3af'}}>{new Date(o.created_at).toLocaleDateString('th-TH',{day:'2-digit',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'})}</td>
                  <td style={{padding:'11px 12px',fontSize:12,color:'#374151'}}>
                    <div style={{fontWeight:600}}>{o.customer_name}</div>
                    <div style={{fontSize:10,color:'#9ca3af'}}>{o.customer_phone}</div>
                  </td>
                  <td style={{padding:'11px 12px',fontWeight:800,color:'#111827',fontSize:13}}>{fmtOrderTotal(o)}</td>
                  <td style={{padding:'11px 12px'}}><Badge color={c} bg={bg} text={STATUS_TEXT[o.status]||o.status}/></td>
                  <td style={{padding:'11px 12px'}}>
                    {o.payment_reminder_sent_at&&<span style={{fontSize:10,background:'#fef3c7',color:'#92400e',borderRadius:6,padding:'2px 6px',fontWeight:600,whiteSpace:'nowrap' as const}}>reminded</span>}
                    {!staff && <button onClick={e=>{e.stopPropagation();deleteOrder(o.id);}} disabled={deleting} style={{background:'none',border:'none',cursor:'pointer',color:'#fca5a5',fontSize:14,padding:4}}>🗑</button>}
                  </td>
                </tr>
              );
            });
            const cols = ['Order','Date','Customer','Amount','Status',''];
            const thead = <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{cols.map(h=><th key={h} style={{textAlign:'left' as const,padding:'10px 12px',fontSize:10,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>;
            if (filteredOrders.length===0) return <div style={{textAlign:'center',padding:'40px',color:'#9ca3af'}}>No orders {filterStatus!=='all'?`with status "${filterStatus}"`:'yet'}</div>;
            if (activeOrders.length===0 && inactiveOrders.length===0) return null;
            return (
              <>
                {activeOrders.length>0&&(
                  <>
                    <div style={{padding:'10px 14px',background:'#f0fdf4',borderBottom:'1px solid #d1fae5',fontSize:11,fontWeight:700,color:'#065f46',letterSpacing:0.5}}>
                      🟢 ACTIVE ORDERS ({activeOrders.length})
                    </div>
                    <table style={{width:'100%',borderCollapse:'collapse'}}>
                      {thead}
                      <tbody>{renderRows(activeOrders)}</tbody>
                    </table>
                  </>
                )}
                {inactiveOrders.length>0&&(
                  <>
                    <div style={{padding:'10px 14px',background:'#f9fafb',borderTop:activeOrders.length>0?'2px solid #e5e7eb':'none',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                      <span style={{fontSize:11,fontWeight:700,color:'#6b7280',letterSpacing:0.5}}>✓ COMPLETED / INACTIVE ({inactiveOrders.length})</span>
                      <button onClick={()=>setShowInactive(v=>!v)} style={{background:'none',border:'1px solid #e5e7eb',borderRadius:8,cursor:'pointer',fontSize:11,fontWeight:600,color:'#6b7280',padding:'3px 10px',fontFamily:'inherit'}}>
                        {showInactive?'Hide':'Show'} Completed
                      </button>
                    </div>
                    {showInactive&&(
                      <table style={{width:'100%',borderCollapse:'collapse'}}>
                        {thead}
                        <tbody>{renderRows(inactiveOrders)}</tbody>
                      </table>
                    )}
                  </>
                )}
              </>
            );
          })()}
        </div>

        {selected&&(
          <div className="admin-order-detail" style={{...card,padding:20,position:'sticky' as const,top:20,maxHeight:'90vh',overflowY:'auto' as const}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
              <div>
                <div style={{fontWeight:800,color:'#111827',fontSize:15}}>#{(selected.id||'').slice(-8).toUpperCase()}</div>
                <div style={{fontSize:11,color:'#9ca3af',marginTop:2}}>{new Date(selected.created_at).toLocaleString('th-TH')}</div>
              </div>
              <div style={{display:'flex',gap:6}}>
                <button onClick={()=>printSlip(selected)} style={{background:'#f3f4f6',border:'none',cursor:'pointer',padding:'5px 10px',borderRadius:8,fontSize:11,fontWeight:600}}>🖨️ Print</button>
                <button onClick={()=>setSelected(null)} style={{background:'none',border:'none',cursor:'pointer',color:'#9ca3af',fontSize:16}}>✕</button>
              </div>
            </div>

            {/* Customer info */}
            <div style={{background:'#f9fafb',borderRadius:10,padding:'10px 12px',marginBottom:12,fontSize:12}}>
              <div style={{fontWeight:700,color:'#374151',marginBottom:4}}>👤 {selected.customer_name}</div>
              <div style={{color:'#6b7280'}}>{selected.customer_email}</div>
              {selected.customer_phone&&<div style={{color:'#6b7280'}}>📞 {selected.customer_phone}</div>}
              {selected.shipping_address&&<div style={{color:'#6b7280',marginTop:4}}>📍 {fmtAddr(selected.shipping_address)}</div>}
            </div>

            {/* Products */}
            <div style={{borderTop:'1px solid #f3f4f6',borderBottom:'1px solid #f3f4f6',padding:'10px 0',marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',marginBottom:8}}>PRODUCTS</div>
              {(()=>{
                const selIsUSD = selected.currency === 'USD' || selected.payment_method === 'paypal';
                return (selected.items||[]).map((i:any,idx:number)=>{
                  const optionType: string = i.optionType || (i.type==='digital' ? 'digital' : i.type==='both' ? 'both' : 'physical');
                  const optionName = i.optionName || i.variant?.name || '';
                  const qty = i.qty || 1;
                  const isDigital = optionType === 'digital';
                  let lineFmt: string;
                  let unitFmt: string;
                  if (selIsUSD && i.unitPriceUSD != null) {
                    lineFmt = `$${((i.unitPriceUSD ?? 0) * qty).toFixed(2)}`;
                    unitFmt = `$${Number(i.unitPriceUSD).toFixed(2)}`;
                  } else {
                    const unitPrice = i.unitPriceTHB || i.price_thb || (i.price ? Math.round(i.price*35) : 0);
                    const lineTotal = i.lineTotalTHB || (unitPrice * qty);
                    lineFmt = `฿${Number(lineTotal).toLocaleString('th-TH')}`;
                    unitFmt = `฿${Number(unitPrice).toLocaleString('th-TH')}`;
                  }
                  return (
                    <div key={idx} style={{background:'#f9fafb',borderRadius:10,padding:'10px 12px',marginBottom:6,border:`1.5px solid ${isDigital?'#bfdbfe':'#bbf7d0'}`}}>
                      <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                        <span style={{fontSize:18,flexShrink:0}}>{i.image}</span>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:13,color:'#111827',fontWeight:700,lineHeight:1.3,marginBottom:5}}>{i.title}</div>
                          {optionName && (
                            <div style={{fontSize:12,color:'#374151',fontWeight:600,marginBottom:4}}>
                              📌 {optionName}
                            </div>
                          )}
                          <div style={{display:'flex',gap:5,flexWrap:'wrap' as const,alignItems:'center'}}>
                            <span style={{fontSize:11,fontWeight:700,background:isDigital?'#dbeafe':'#d1fae5',color:isDigital?'#1d4ed8':'#065f46',borderRadius:6,padding:'2px 8px'}}>
                              {isDigital ? '⬇️ Digital' : '📦 Physical'}
                            </span>
                            <span style={{fontSize:11,color:'#6b7280',fontWeight:600}}>Qty: {qty}</span>
                          </div>
                        </div>
                        <div style={{textAlign:'right' as const,flexShrink:0,paddingTop:2}}>
                          <div style={{fontWeight:800,color:'#111827',fontSize:14}}>{lineFmt}</div>
                          {qty>1&&<div style={{fontSize:10,color:'#9ca3af'}}>{unitFmt} × {qty}</div>}
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
              {selected.shipping_thb>0&&selected.currency!=='USD'&&<div style={{display:'flex',justifyContent:'space-between',marginTop:8,fontSize:12,color:'#6b7280'}}><span>Shipping</span><span>฿{selected.shipping_thb}</span></div>}
              <div style={{display:'flex',justifyContent:'space-between',marginTop:6,fontWeight:900,color:'#111827',fontSize:14}}>
                <span>Total</span>
                <span>{fmtOrderTotal(selected)}</span>
              </div>
            </div>

            {/* Digital Download Management — shown for paid orders with digital items */}
            {!staff && selected.payment_status === 'paid' && (selected.items||[]).some((i:any)=>(i.optionType||i.type)==='digital') && (
              <div style={{marginBottom:12,borderTop:'1px solid #f3f4f6',paddingTop:12}}>
                <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',marginBottom:8,letterSpacing:0.5}}>⬇️ DIGITAL DOWNLOAD MANAGEMENT</div>
                {(selected.items||[]).map((i:any,idx:number)=>{
                  if ((i.optionType||i.type)!=='digital') return null;
                  const count  = i.download_count  ?? 0;
                  const limit  = i.download_limit  ?? 3;
                  const left   = Math.max(0, limit - count);
                  const hit    = count >= limit;
                  const lastDl = i.last_download_at
                    ? new Date(i.last_download_at).toLocaleString('en-GB',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
                    : '—';
                  return (
                    <div key={idx} style={{background: hit ? '#fff7ed' : '#f0fdf4', borderRadius:10, padding:'12px 14px', marginBottom:8, border:`1.5px solid ${hit?'#fed7aa':'#bbf7d0'}`}}>
                      {/* Product name */}
                      <div style={{fontSize:13,fontWeight:700,color:'#111827',marginBottom:8}}>{i.title}</div>

                      {/* Stats grid */}
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,marginBottom:10}}>
                        <div style={{background:'white',borderRadius:8,padding:'8px 10px',textAlign:'center' as const}}>
                          <div style={{fontSize:18,fontWeight:900,color: hit?'#dc2626':'#1e293b'}}>{count} / {limit}</div>
                          <div style={{fontSize:10,color:'#9ca3af',fontWeight:600,marginTop:2}}>DOWNLOADS</div>
                        </div>
                        <div style={{background:'white',borderRadius:8,padding:'8px 10px',textAlign:'center' as const}}>
                          <div style={{fontSize:18,fontWeight:900,color: left===0?'#dc2626':left<=1?'#f59e0b':'#059669'}}>{left}</div>
                          <div style={{fontSize:10,color:'#9ca3af',fontWeight:600,marginTop:2}}>REMAINING</div>
                        </div>
                        <div style={{background:'white',borderRadius:8,padding:'8px 10px',textAlign:'center' as const}}>
                          <div style={{fontSize:12,fontWeight:800,color: hit?'#dc2626':'#059669', paddingTop:4}}>{hit ? '🔒 Limit Reached' : '✅ Active'}</div>
                          <div style={{fontSize:10,color:'#9ca3af',fontWeight:600,marginTop:2}}>STATUS</div>
                        </div>
                      </div>

                      {/* Last download */}
                      <div style={{fontSize:11,color:'#6b7280',marginBottom:10}}>
                        🕐 Last Download: <span style={{fontWeight:700,color:'#374151'}}>{lastDl}</span>
                      </div>

                      {/* Actions */}
                      <div style={{display:'flex',gap:6,flexWrap:'wrap' as const}}>
                        <button
                          disabled={!!resettingDownload[idx]}
                          onClick={()=>resetDownloads(idx)}
                          style={{padding:'6px 12px',borderRadius:8,border:'1.5px solid #fca5a5',background:'#fef2f2',color:'#dc2626',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                          {resettingDownload[idx]?'…':'🔄 Reset Count'}
                        </button>
                        <div style={{display:'flex',gap:4,alignItems:'center'}}>
                          <span style={{fontSize:11,color:'#6b7280',fontWeight:600}}>Increase Limit:</span>
                          {[1,3,5].map(amt=>(
                            <button key={amt}
                              disabled={!!increasingLimit[`${idx}-${amt}`]}
                              onClick={()=>increaseLimit(idx,amt)}
                              style={{padding:'6px 10px',borderRadius:8,border:'1.5px solid #bfdbfe',background:'#eff6ff',color:'#1d4ed8',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                              {increasingLimit[`${idx}-${amt}`]?'…':`+${amt}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Payment method badge */}
            {selected.payment_method&&selected.payment_method!=='promptpay'&&(
              <div style={{background:'#eff6ff',borderRadius:8,padding:'7px 11px',marginBottom:10,fontSize:12,color:'#1d4ed8',fontWeight:700}}>
                💳 Payment via: {selected.payment_method==='paypal'?'PayPal QR':'PromptPay'}
              </div>
            )}

            {/* Slip */}
            {selected.slip_url&&(
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',marginBottom:6}}>PAYMENT SLIP</div>
                <a href={selected.slip_url} target="_blank" rel="noreferrer">
                  <img src={selected.slip_url} alt="slip" style={{width:'100%',borderRadius:8,border:'1px solid #e5e7eb'}} />
                </a>
                <div style={{fontSize:10,color:'#9ca3af',marginTop:4}}>Uploaded: {selected.slip_uploaded_at?new Date(selected.slip_uploaded_at).toLocaleString('th-TH'):''}</div>
              </div>
            )}

            {/* Payment submitted — Approve / Reject */}
            {!staff && selected.payment_status==='payment_submitted'&&(
              <div style={{marginBottom:10}}>
                <div style={{background:'#ede9fe',borderRadius:8,padding:'8px 12px',fontSize:12,color:'#5b21b6',fontWeight:700,marginBottom:8}}>🕐 Payment slip submitted — awaiting review</div>
                <div style={{display:'flex',gap:8,marginBottom:rejectOpen?8:0}}>
                  <button onClick={markPaid} disabled={marking} style={{flex:1,padding:'10px',background:marking?'#10b981aa':'#10b981',color:'white',border:'none',cursor:'pointer',borderRadius:10,fontSize:13,fontWeight:700,fontFamily:'inherit',boxShadow:'0 2px 8px #10b98133'}}>
                    {marking?'Processing...':'✅ Approve Payment'}
                  </button>
                  <button onClick={()=>{setRejectOpen(o=>!o);setRejectReason('');setRejectNote('');}} style={{flex:1,padding:'10px',background:'#fef2f2',color:'#dc2626',border:'1.5px solid #fca5a5',cursor:'pointer',borderRadius:10,fontSize:13,fontWeight:700,fontFamily:'inherit'}}>
                    ✕ Reject Slip
                  </button>
                </div>
                {rejectOpen&&(
                  <div style={{background:'#fef2f2',borderRadius:10,padding:12,border:'1.5px solid #fca5a5'}}>
                    <div style={{fontSize:11,fontWeight:700,color:'#dc2626',marginBottom:8}}>REJECT REASON</div>
                    <select value={rejectReason} onChange={e=>setRejectReason(e.target.value)} style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #fca5a5',fontSize:13,outline:'none',fontFamily:'inherit',marginBottom:8,background:'white',color:'#111827',boxSizing:'border-box' as const}}>
                      <option value=''>— Select reason —</option>
                      <option value='Wrong payment amount'>Wrong payment amount</option>
                      <option value='Wrong payment proof'>Wrong payment proof</option>
                      <option value='Unreadable image'>Unreadable image</option>
                      <option value='Duplicate payment proof'>Duplicate payment proof</option>
                      <option value='Other'>Other</option>
                    </select>
                    <input value={rejectNote} onChange={e=>setRejectNote(e.target.value)} placeholder="Optional note to customer..." style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #fca5a5',fontSize:13,outline:'none',fontFamily:'inherit',marginBottom:8,boxSizing:'border-box' as const}} />
                    <div style={{display:'flex',gap:8}}>
                      <button onClick={rejectSlip} disabled={rejecting||!rejectReason} style={{flex:1,padding:'9px',background:(!rejectReason||rejecting)?'#fca5a5':'#dc2626',color:'white',border:'none',cursor:!rejectReason?'not-allowed':'pointer',borderRadius:8,fontSize:13,fontWeight:700,fontFamily:'inherit'}}>
                        {rejecting?'Sending...':'Send Rejection'}
                      </button>
                      <button onClick={()=>setRejectOpen(false)} style={{padding:'9px 14px',background:'white',color:'#6b7280',border:'1px solid #e5e7eb',cursor:'pointer',borderRadius:8,fontSize:13,fontFamily:'inherit'}}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mark paid — for orders without slip submission flow */}
            {!staff && selected.payment_status!=='paid'&&selected.payment_status!=='payment_submitted'&&(
              <div style={{display:'flex',gap:8,marginBottom:10}}>
                <button onClick={markPaid} disabled={marking} style={{flex:1,padding:'10px',background:marking?'#10b981aa':'#10b981',color:'white',border:'none',cursor:'pointer',borderRadius:10,fontSize:13,fontWeight:700,fontFamily:'inherit',boxShadow:'0 4px 12px #10b98144'}}>
                  {marking?'Processing...':'✅ Mark as Paid'}
                </button>
                <button onClick={sendSingleReminder} disabled={sendingReminderSingle} title="Send payment reminder email" style={{padding:'10px 12px',background:sendingReminderSingle?'#f59e0baa':'#f59e0b',color:'white',border:'none',cursor:'pointer',borderRadius:10,fontSize:13,fontWeight:700,fontFamily:'inherit'}}>
                  {sendingReminderSingle?'...':'📧'}
                </button>
              </div>
            )}
            {(()=>{
              const isDigOnly = (selected.items||[]).length>0 && (selected.items||[]).every((i:any)=>(i.optionType||i.type)==='digital');
              if (isDigOnly && selected.status==='delivered') return <div style={{background:'#d1fae5',borderRadius:8,padding:'8px 12px',fontSize:12,color:'#065f46',fontWeight:700,marginBottom:10}}>✅ Payment confirmed · ⬇️ Digital fulfillment complete</div>;
              if (selected.payment_status==='paid') return <div style={{background:'#d1fae5',borderRadius:8,padding:'8px 12px',fontSize:12,color:'#065f46',fontWeight:700,marginBottom:10}}>✅ Payment confirmed</div>;
              return null;
            })()}

            {(()=>{
              const digitalOnly = (selected.items||[]).length>0 && (selected.items||[]).every((i:any)=>(i.optionType||i.type)==='digital');
              const why = !staff ? '' : selected.status==='cancelled' ? 'This order is cancelled.'
                : selected.payment_status!=='paid' ? 'Waiting for the shop owner to confirm payment. Do not send it yet.'
                : digitalOnly ? 'Digital order: nothing to pack or send.' : '';
              return why ? <div style={{background:'#fef3c7',borderRadius:8,padding:'10px 12px',fontSize:12,color:'#92400e',fontWeight:700}}>{why}</div> : <>
            {/* Status update */}
            {(()=>{
              const isDigOnly = (selected.items||[]).length>0 && (selected.items||[]).every((i:any)=>(i.optionType||i.type)==='digital');
              const opts = staff ? ['paid','packing','shipped','delivered'] : isDigOnly ? DIGITAL_ONLY_STATUS_OPTS : PHYSICAL_STATUS_OPTS;
              return (
                <div style={{marginBottom:8}}>
                  <label style={{display:'block',fontSize:11,fontWeight:700,color:'#374151',marginBottom:4}}>Update Status</label>
                  <select value={status} onChange={e=>setStatus(e.target.value)} style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}>
                    {opts.map((s:string)=><option key={s} value={s}>{STATUS_TEXT[s]}</option>)}
                  </select>
                </div>
              );
            })()}

            {(()=>{
              const hasPhysical = (selected.items||[]).some((i:any)=>(i.optionType||i.type)==='physical');
              return (hasPhysical||selected.type==='physical'||selected.type==='both') ? <>
              <div style={{marginBottom:8}}>
                <label style={{display:'block',fontSize:11,fontWeight:700,color:'#374151',marginBottom:4}}>Shipping Provider</label>
                <input value={provider} onChange={e=>setProvider(e.target.value)} placeholder="Thailand Post, Kerry, Flash..." style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
              </div>
              <div style={{marginBottom:12}}>
                <label style={{display:'block',fontSize:11,fontWeight:700,color:'#374151',marginBottom:4}}>Tracking Number</label>
                <input value={tracking} onChange={e=>setTracking(e.target.value)} placeholder="TH123456789" style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
              </div>
            </> : null;
            })()}

            {msg&&<div style={{marginBottom:8,fontSize:12,fontWeight:600,color:msg.startsWith('✓')?'#059669':'#dc2626'}}>{msg}</div>}
            <button onClick={save} disabled={saving} style={{width:'100%',padding:'10px',background:saving?P+'88':P,color:'white',border:'none',cursor:'pointer',borderRadius:10,fontSize:13,fontWeight:700,fontFamily:'inherit',boxShadow:`0 4px 12px ${P}44`}}>{saving?'Saving...':'Update Order'}</button>
              </>;
            })()}

            {/* Send custom message */}
            {!staff && <CustomEmailBox orderId={selected.id} customerEmail={selected.customer_email} onSent={()=>loadEmailLogs(selected.id)} />}

            {/* Email history */}
            <div style={{marginTop:18,borderTop:'1px solid #f3f4f6',paddingTop:14}}>
              <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',marginBottom:8,letterSpacing:0.5}}>📧 EMAIL HISTORY</div>
              {emailLogs.length === 0
                ? <div style={{fontSize:12,color:'#d1d5db',fontStyle:'italic'}}>No emails logged yet</div>
                : emailLogs.map((log:any) => {
                    const EVENT_LABELS:any = {
                      order_created:'Order Created → Customer', admin_order_created:'Order Created → Admin',
                      payment_reminder:'Payment Reminder → Customer', payment_confirmed:'Payment Confirmed → Customer',
                      admin_payment_confirmed:'Payment Confirmed → Admin', tracking_added:'Tracking Updated → Customer',
                      shipped_notification:'Shipped Notification → Customer', slip_uploaded:'Slip Uploaded → Admin',
                      slip_rejected:'Slip Rejected → Customer',
                      access_link_resent:'Order Link Resent → Customer',
                      custom_message:'Custom Message → Customer',
                      download_reset:'⬇️ Download Count Reset (Admin)',
                      download_limit_changed:'⬇️ Download Limit Increased (Admin)',
                    };
                    const isErr = log.status === 'error';
                    return (
                      <div key={log.id} style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',padding:'6px 0',borderBottom:'1px solid #f9fafb',gap:8}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:11,fontWeight:700,color:isErr?'#dc2626':'#374151'}}>{EVENT_LABELS[log.event_type]||log.event_type}</div>
                          <div style={{fontSize:10,color:'#9ca3af',marginTop:1}}>{log.recipient_email}</div>
                          {isErr&&<div style={{fontSize:10,color:'#ef4444',marginTop:1}}>{log.error}</div>}
                        </div>
                        <div style={{textAlign:'right',flexShrink:0}}>
                          <span style={{fontSize:10,background:isErr?'#fee2e2':log.status==='dev_skip'?'#f3f4f6':'#d1fae5',color:isErr?'#dc2626':log.status==='dev_skip'?'#6b7280':'#065f46',borderRadius:6,padding:'2px 6px',fontWeight:600}}>{isErr?'error':log.status==='dev_skip'?'dev':' sent'}</span>
                          <div style={{fontSize:9,color:'#d1d5db',marginTop:2}}>{new Date(log.created_at).toLocaleString('th-TH',{month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit'})}</div>
                        </div>
                      </div>
                    );
                  })
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Artists Manager ─────────────────────────────────────────────────────────
function ArtistsTab() {
  const { navigate } = useRouter();
  const [artists, setArtists] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Individual state per field — fixes focus loss
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [twitter, setTwitter] = useState('');
  const [artistStatus, setArtistStatus] = useState('active');

  const load = useCallback(() => {
    api.getArtistsFresh().then((a:any)=>setArtists(Array.isArray(a)?a:[]));
  }, []);
  useEffect(()=>{load();},[load]);

  const toggleHome = async (a:any) => {
    const next = !a.show_on_homepage;
    setArtists(list=>list.map(x=>x.id===a.id?{...x,show_on_homepage:next}:x)); // optimistic
    const r = await api.updateArtist(a.id, { show_on_homepage: next });
    if (r?.error) { setMsg('⚠️ '+r.error); setArtists(list=>list.map(x=>x.id===a.id?{...x,show_on_homepage:!next}:x)); }
    else { setMsg(next?'✓ Shown on homepage':'✓ Hidden from homepage'); setTimeout(()=>setMsg(''),2500); }
  };

  const moveArtist = async (idx:number, dir:-1|1) => {
    const target = idx + dir;
    if (target < 0 || target >= artists.length) return;
    // Swap positions in local state immediately
    const next = [...artists];
    [next[idx], next[target]] = [next[target], next[idx]];
    // Assign sort_order based on new positions
    const updated = next.map((a:any, i:number) => ({ ...a, sort_order: i }));
    setArtists(updated);
    // Persist both swapped artists
    await Promise.all([
      api.updateArtist(updated[idx].id, { sort_order: idx }),
      api.updateArtist(updated[target].id, { sort_order: target }),
    ]);
  };

  const resetForm = () => {
    setName(''); setSlug(''); setBio(''); setEmail(''); setAvatarUrl(''); setCoverUrl('');
    setWebsite(''); setInstagram(''); setTwitter(''); setArtistStatus('active');
    setEditingId(null);
  };

  // Auto-generate slug from name
  const handleNameChange = (v:string) => {
    setName(v);
    if (!editingId) setSlug(v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,''));
  };

  const startEdit = (a:any) => {
    setName(a.name||''); setSlug(a.artist_slug||''); setBio(a.bio||'');
    setEmail(a.email||''); setAvatarUrl(a.avatar_url||''); setCoverUrl(a.cover_image_url||'');
    setWebsite(a.website||'');
    setInstagram(a.social_links?.instagram||''); setTwitter(a.social_links?.twitter||'');
    setArtistStatus(a.artist_status||'active');
    setEditingId(a.id); setShowForm(true);
  };

  const save = async () => {
    if (!name||!slug){setMsg('⚠️ Name and slug required.');return;}
    setSaving(true); setMsg('');
    const body = { name, artist_slug:slug, bio, email:email||undefined, avatar_url:avatarUrl||null, cover_image_url:coverUrl||null, website:website||null, social_links:{instagram:instagram||null,twitter:twitter||null}, artist_status:artistStatus };
    const result = editingId ? await api.updateArtist(editingId, body) : await api.createArtist(body);
    if (result.error){setMsg('⚠️ '+result.error);}
    else{setShowForm(false);resetForm();load();setMsg('✓ Saved!');}
    setSaving(false); setTimeout(()=>setMsg(''),4000);
  };

  const del = async (id:string) => {
    if(!confirm('Remove this artist? All their products will be hidden from the shop. Orders and sales history are kept.'))return;
    const res = await api.deleteArtist(id);
    if(res?.error){setMsg('⚠️ '+res.error);}else{setMsg(`✓ Artist removed. Products hidden: ${res?.hidden||0}.`);load();}
    setTimeout(()=>setMsg(''),4000);
  };

  const revoke = async (id:string) => {
    if(!confirm('Revoke artist access (set this account back to customer)? Their products will be hidden from the shop. Orders and sales history are kept.'))return;
    const res = await api.revokeArtist(id);
    if(res?.error){setMsg('⚠️ '+res.error);}else{setMsg('✓ Artist access revoked.');load();}
    setTimeout(()=>setMsg(''),4000);
  };

  const inp = (label:string, value:string, onChange:(v:string)=>void, placeholder='', type='text') => (
    <div>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>{label}</label>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
        onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'}
      />
    </div>
  );

  return (
    <div style={{padding:32}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:24}}>
        <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:0}}>Artists</h1>
        <button onClick={()=>{if(showForm&&!editingId){setShowForm(false);resetForm();}else{setShowForm(true);setEditingId(null);resetForm();}}}
          style={{background:P,color:'white',border:'none',cursor:'pointer',padding:'11px 22px',borderRadius:24,fontSize:14,fontWeight:700,fontFamily:'inherit',boxShadow:`0 4px 14px ${P}44`}}>
          {showForm&&!editingId?'✕ Cancel':'+ Add Artist'}
        </button>
      </div>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      {showForm&&(
        <div style={{...card,padding:28,marginBottom:24}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
            <h3 style={{fontSize:17,fontWeight:800,color:'#111827',margin:0}}>{editingId?'Edit Artist':'New Artist'}</h3>
            {editingId&&<button onClick={()=>{setShowForm(false);resetForm();}} style={{background:'none',border:'none',cursor:'pointer',color:'#9ca3af',fontSize:18}}>✕</button>}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Artist Name *</label>
              <input value={name} onChange={e=>handleNameChange(e.target.value)} placeholder="Mochi Arts"
                style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'}
              />
            </div>
            {inp('Artist Slug *', slug, setSlug, 'mochi-arts')}
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Email <span style={{color:'#9ca3af',fontWeight:400}}>(optional)</span></label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="artist@email.com (leave blank to skip)"
                style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'}
              />
              <div style={{fontSize:11,color:'#9ca3af',marginTop:3}}>Only fill if you want to create a login account for this artist.</div>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Status</label>
              <select value={artistStatus} onChange={e=>setArtistStatus(e.target.value)} style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}>
                <option value="active">✅ Active</option>
                <option value="inactive">⏸️ Inactive</option>
              </select>
            </div>
            <div style={{gridColumn:'1/-1'}}>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:5}}>Bio</label>
              <textarea value={bio} onChange={e=>setBio(e.target.value)} rows={3} placeholder="Artist bio..."
                style={{width:'100%',padding:'9px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'}
              />
            </div>
            <div style={{gridColumn:'1/-1'}}><div style={{fontWeight:700,fontSize:13,color:'#374151',marginBottom:12}}>Images</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <ImageUpload label="Avatar Image" value={avatarUrl} onChange={setAvatarUrl} folder="artists" hint="Square, 200×200px" />
                <ImageUpload label="Cover Image" value={coverUrl} onChange={setCoverUrl} folder="artists" hint="Wide banner, 1200×400px" />
              </div>
            </div>
            <div style={{gridColumn:'1/-1'}}><div style={{fontWeight:700,fontSize:13,color:'#374151',marginBottom:12}}>Social Links</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                {inp('Website', website, setWebsite, 'https://yoursite.com')}
                {inp('Instagram', instagram, setInstagram, '@username')}
                {inp('Twitter/X', twitter, setTwitter, '@username')}
              </div>
            </div>
          </div>

          {/* Preview */}
          {(name||avatarUrl)&&(
            <div style={{marginTop:20,padding:'16px',background:'#f9fafb',borderRadius:12,border:'1px solid #f3f4f6'}}>
              <div style={{fontSize:11,color:'#9ca3af',fontWeight:700,marginBottom:10,textTransform:'uppercase' as const}}>Preview</div>
              <div style={{display:'flex',gap:12,alignItems:'center'}}>
                <div style={{width:48,height:48,borderRadius:'50%',background:'#fce7f3',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,overflow:'hidden'}}>
                  {avatarUrl?<img src={avatarUrl} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:'🎨'}
                </div>
                <div>
                  <div style={{fontWeight:800,color:'#111827',fontSize:15}}>{name||'Artist Name'}</div>
                  <div style={{fontSize:12,color:'#9ca3af'}}>@{slug||'artist-slug'} · /artists/{slug||'slug'}</div>
                </div>
              </div>
            </div>
          )}

          <div style={{display:'flex',gap:10,marginTop:20}}>
            <button onClick={save} disabled={saving} style={{background:saving?P+'88':P,color:'white',border:'none',cursor:'pointer',padding:'11px 28px',borderRadius:20,fontSize:14,fontWeight:700,fontFamily:'inherit'}}>{saving?'Saving...':'Save Artist'}</button>
            <button onClick={()=>{setShowForm(false);resetForm();}} style={{background:'white',border:'1.5px solid #e5e7eb',color:'#6b7280',cursor:'pointer',padding:'11px 22px',borderRadius:20,fontSize:14,fontWeight:600,fontFamily:'inherit'}}>Cancel</button>
          </div>
        </div>
      )}

      {/* Artist table */}
      <div style={{...card,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{['ORDER','','ARTIST','SLUG','PRODUCTS','STATUS','HOMEPAGE',''].map((h,i)=><th key={i} style={{textAlign:'left',padding:'12px 16px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>
          <tbody>{artists.map((a,idx)=>(
            <tr key={a.id} style={{borderBottom:'1px solid #f9fafb'}}
              onMouseEnter={e=>(e.currentTarget.style.background='#fafafa')}
              onMouseLeave={e=>(e.currentTarget.style.background='white')}>
              <td style={{padding:'8px 12px',width:64}}>
                <div style={{display:'flex',flexDirection:'column' as const,gap:2}}>
                  <button onClick={()=>moveArtist(idx,-1)} disabled={idx===0} style={{padding:'2px 8px',borderRadius:6,border:'1.5px solid #e5e7eb',background:idx===0?'#f9fafb':'white',cursor:idx===0?'default':'pointer',fontSize:13,color:idx===0?'#d1d5db':'#374151',lineHeight:1}}>▲</button>
                  <button onClick={()=>moveArtist(idx,1)} disabled={idx===artists.length-1} style={{padding:'2px 8px',borderRadius:6,border:'1.5px solid #e5e7eb',background:idx===artists.length-1?'#f9fafb':'white',cursor:idx===artists.length-1?'default':'pointer',fontSize:13,color:idx===artists.length-1?'#d1d5db':'#374151',lineHeight:1}}>▼</button>
                </div>
              </td>
              <td style={{padding:'12px 16px',width:52}}>
                <div style={{width:40,height:40,borderRadius:'50%',background:'#fce7f3',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',fontSize:20}}>
                  {a.avatar_url?<img src={a.avatar_url} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:'🎨'}
                </div>
              </td>
              <td style={{padding:'12px 16px'}}>
                <div style={{fontWeight:700,color:'#111827',fontSize:14}}>{a.name}</div>
                <div style={{fontSize:11,color:'#9ca3af',marginTop:2}}>{a.bio?.slice(0,50)}{a.bio?.length>50?'...':''}</div>
              </td>
              <td style={{padding:'12px 16px',fontSize:13,color:'#6b7280'}}>/{a.artist_slug}</td>
              <td style={{padding:'12px 16px',fontWeight:700,color:'#111827'}}>{a.productCount||0}</td>
              <td style={{padding:'12px 16px'}}><Badge color={a.artist_status==='active'?'#059669':'#6b7280'} bg={a.artist_status==='active'?'#d1fae5':'#f3f4f6'} text={a.artist_status==='active'?'Active':'Inactive'}/></td>
              <td style={{padding:'12px 16px'}}>
                <button onClick={()=>toggleHome(a)} title="Show this artist in the homepage Artists section"
                  style={{padding:'5px 12px',borderRadius:8,border:`1.5px solid ${a.show_on_homepage?'#059669':'#e5e7eb'}`,background:a.show_on_homepage?'#d1fae5':'white',cursor:'pointer',fontSize:12,fontWeight:700,color:a.show_on_homepage?'#065f46':'#9ca3af',fontFamily:'inherit'}}>
                  {a.show_on_homepage?'✓ On homepage':'Show on homepage'}
                </button>
              </td>
              <td style={{padding:'12px 16px'}}>
                <div style={{display:'flex',gap:6}}>
                  <button onClick={()=>navigate(`/artists/${a.artist_slug}`)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>View</button>
                  <button onClick={()=>startEdit(a)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>Edit</button>
                  <button onClick={()=>revoke(a.id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fcd34d',background:'#fffbeb',cursor:'pointer',fontSize:12,fontWeight:600,color:'#b45309'}}>Revoke</button>
                  <button onClick={()=>del(a.id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:600,color:'#ef4444'}}>Delete</button>
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {artists.length===0&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>No artists yet. Click "+ Add Artist" to get started!</div>}
      </div>
    </div>
  );
}

// ── Artist Requests ─────────────────────────────────────────────────────────
function ArtistRequestsTab() {
  const [requests, setRequests] = useState<any[]>([]);
  const [artists, setArtists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [approving, setApproving] = useState<string|null>(null);  // request id being approved
  const [linkChoice, setLinkChoice] = useState('');               // selected artist profile id

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.getArtistRequests(), api.getArtistsFresh()]).then(([reqs, arts]) => {
      setRequests(Array.isArray(reqs) ? reqs : []);
      setArtists(Array.isArray(arts) ? arts : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const deleteRequest = async (id: string, name: string) => {
    if (!confirm(`Permanently delete the request from "${name}"? This cannot be undone.`)) return;
    const res = await (api as any).deleteArtistRequest(id);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Request deleted.'); load();
    setTimeout(() => setMsg(''), 4000);
  };

  const approve = async (id: string) => {
    setMsg('');
    const res = await api.approveArtistRequest(id, linkChoice || undefined);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setApproving(null); setLinkChoice(''); setMsg('✓ Approved.'); load();
    setTimeout(() => setMsg(''), 4000);
  };
  const reject = async (id: string) => {
    if (!confirm('Reject this artist request?')) return;
    const res = await api.rejectArtistRequest(id);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Rejected.'); load();
    setTimeout(() => setMsg(''), 4000);
  };
  // Revoke targets the requesting USER (works for both linked and self-promoted artists).
  const revoke = async (userId: string) => {
    if (!confirm('Revoke artist access (set this user back to customer)? Their products will be hidden from the shop. Orders and sales history are kept.')) return;
    const res = await api.revokeArtist(userId);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Artist access revoked.'); load();
    setTimeout(() => setMsg(''), 4000);
  };

  const STATUS: Record<string,{c:string,bg:string,t:string}> = {
    pending:  { c:'#92400e', bg:'#fef3c7', t:'Pending' },
    approved: { c:'#065f46', bg:'#d1fae5', t:'Approved' },
    rejected: { c:'#991b1b', bg:'#fee2e2', t:'Rejected' },
    revoked:  { c:'#92400e', bg:'#fffbeb', t:'Revoked' },
  };

  return (
    <div style={{padding:32}}>
      <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:'0 0 8px'}}>Artist Requests</h1>
      <p style={{fontSize:13,color:'#6b7280',margin:'0 0 24px'}}>Review customers who want to become artists. Approving promotes them to the artist role.</p>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      <div style={{...card,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{['NAME','EMAIL','MESSAGE','DATE','STATUS',''].map((h,i)=><th key={i} style={{textAlign:'left',padding:'12px 16px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>
          <tbody>{requests.map(r=>(
            <React.Fragment key={r.id}>
            <tr style={{borderBottom:'1px solid #f9fafb'}}>
              <td style={{padding:'12px 16px',fontWeight:700,color:'#111827',fontSize:14}}>{r.username||'—'}</td>
              <td style={{padding:'12px 16px',fontSize:13,color:'#6b7280'}}>{r.email||'—'}</td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#6b7280',maxWidth:280}}>{r.message||<span style={{color:'#cbd5e1'}}>—</span>}</td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#9ca3af'}}>{r.request_date?new Date(r.request_date).toLocaleDateString():'—'}</td>
              <td style={{padding:'12px 16px'}}><Badge color={STATUS[r.status]?.c||'#6b7280'} bg={STATUS[r.status]?.bg||'#f3f4f6'} text={STATUS[r.status]?.t||r.status}/></td>
              <td style={{padding:'12px 16px'}}>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {r.status==='pending'&&(<>
                    <button onClick={()=>{setApproving(approving===r.id?null:r.id);setLinkChoice('');}} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #6ee7b7',background:'#d1fae5',cursor:'pointer',fontSize:12,fontWeight:700,color:'#065f46'}}>Approve</button>
                    <button onClick={()=>reject(r.id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#ef4444'}}>Reject</button>
                  </>)}
                  {r.status==='approved'&&(
                    <button onClick={()=>revoke(r.user_id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fcd34d',background:'#fffbeb',cursor:'pointer',fontSize:12,fontWeight:700,color:'#b45309'}}>Revoke</button>
                  )}
                  <button onClick={()=>deleteRequest(r.id, r.username||r.email||'this user')} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#dc2626'}}>Delete</button>
                </div>
              </td>
            </tr>
            {approving===r.id&&(
              <tr style={{background:'#fafafa'}}>
                <td colSpan={6} style={{padding:'14px 16px'}}>
                  <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
                    <span style={{fontSize:13,fontWeight:700,color:'#374151'}}>Link to existing artist profile (optional):</span>
                    <select value={linkChoice} onChange={e=>setLinkChoice(e.target.value)} style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                      <option value="">— Self (promote this user as a new artist) —</option>
                      {artists.map(a=><option key={a.id} value={a.id}>{a.name} (/{a.artist_slug})</option>)}
                    </select>
                    <button onClick={()=>approve(r.id)} style={{padding:'8px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>Confirm Approve</button>
                    <button onClick={()=>{setApproving(null);setLinkChoice('');}} style={{padding:'8px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:13,fontWeight:600,color:'#6b7280'}}>Cancel</button>
                  </div>
                </td>
              </tr>
            )}
            </React.Fragment>
          ))}</tbody>
        </table>
        {!loading&&requests.length===0&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>No artist requests yet.</div>}
        {loading&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>Loading...</div>}
      </div>
    </div>
  );
}

// ── Affiliate Requests ──────────────────────────────────────────────────────
function AffiliateRequestsTab() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [approving, setApproving] = useState<string|null>(null);
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('10');
  // Invite-by-search
  const [inviteQ, setInviteQ] = useState('');
  const [inviteResults, setInviteResults] = useState<any[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    api.getAffiliateRequests().then(reqs => { setRequests(Array.isArray(reqs)?reqs:[]); setLoading(false); }).catch(()=>setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const q = inviteQ.trim();
    if (q.length < 2) { setInviteResults([]); return; }
    const t = setTimeout(() => { api.searchUsers(q).then((d:any)=>setInviteResults(d?.users||[])).catch(()=>{}); }, 250);
    return () => clearTimeout(t);
  }, [inviteQ]);
  const invite = async (u:any) => {
    const res = await api.inviteAffiliate(u.id);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg(`✓ ${u.name} invited as Fluffy Creator.`); setInviteQ(''); setInviteResults([]); load();
    setTimeout(()=>setMsg(''), 4000);
  };

  const startApprove = (id: string) => { setApproving(approving===id?null:id); setCode(''); setDiscount('10'); setMsg(''); };
  const approve = async (id: string) => {
    const c = code.toUpperCase().trim();
    if (!/^[A-Z0-9]{1,10}$/.test(c)) { setMsg('⚠️ Code must be uppercase letters/numbers, max 10 chars.'); return; }
    const res = await api.approveAffiliate(id, { code: c, discount_amount: Number(discount)||10 });
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setApproving(null); setMsg('✓ Approved & code created.'); load();
    setTimeout(()=>setMsg(''), 4000);
  };
  const reject = async (id: string) => {
    if (!confirm('Reject this Fluffy Creator request?')) return;
    const res = await api.rejectAffiliate(id);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Rejected.'); load(); setTimeout(()=>setMsg(''), 4000);
  };
  const del = async (id: string, name: string) => {
    if (!confirm(`Permanently delete the request from "${name}"?`)) return;
    const res = await api.deleteAffiliateRequest(id);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Request deleted.'); load(); setTimeout(()=>setMsg(''), 4000);
  };
  const revoke = async (userId: string) => {
    if (!confirm('Revoke Fluffy Creator access? Codes are disabled but all payout, commission and order history is kept.')) return;
    const res = await api.revokeAffiliate(userId);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Fluffy Creator access revoked.'); load(); setTimeout(()=>setMsg(''), 4000);
  };
  const enable = async (userId: string) => {
    const res = await api.enableAffiliate(userId);
    if (res?.error) { setMsg('⚠️ ' + res.error); return; }
    setMsg('✓ Fluffy Creator access re-enabled.'); load(); setTimeout(()=>setMsg(''), 4000);
  };

  const STATUS: Record<string,{c:string,bg:string,t:string}> = {
    pending:{c:'#92400e',bg:'#fef3c7',t:'Pending'}, approved:{c:'#065f46',bg:'#d1fae5',t:'Approved'}, rejected:{c:'#991b1b',bg:'#fee2e2',t:'Rejected'}, revoked:{c:'#92400e',bg:'#fffbeb',t:'Revoked'},
  };

  return (
    <div style={{padding:32}}>
      <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:'0 0 8px'}}>Fluffy Creator Requests</h1>
      <p style={{fontSize:13,color:'#6b7280',margin:'0 0 16px'}}>Approving grants Fluffy Creator access (keeps existing role) and creates their code. You can also invite a user directly below.</p>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      {/* Invite a creator directly */}
      <div style={{...card,padding:16,marginBottom:20}}>
        <div style={{fontSize:13,fontWeight:800,color:'#374151',marginBottom:8}}>✉️ Invite a Fluffy Creator</div>
        <div style={{position:'relative',maxWidth:480}}>
          <input value={inviteQ} onChange={e=>setInviteQ(e.target.value)} placeholder="Search user by name or email..." style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
          {inviteResults.length>0 && (
            <div style={{position:'absolute',top:'100%',left:0,right:0,zIndex:20,background:'white',border:'1px solid #f1f5f9',borderRadius:10,marginTop:4,overflow:'hidden',boxShadow:'0 6px 18px rgba(0,0,0,0.1)'}}>
              {inviteResults.map((u:any)=>(
                <div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',borderBottom:'1px solid #f8fafc'}}>
                  <div style={{flex:1,fontSize:13,color:'#1e293b'}}>{u.name} {u.email && <span style={{color:'#94a3b8',fontSize:11}}>· {u.email}</span>}</div>
                  {u.affiliate_enabled
                    ? <span style={{fontSize:11,color:'#059669',fontWeight:700}}>✓ Already a creator</span>
                    : <button onClick={()=>invite(u)} style={{padding:'5px 12px',borderRadius:8,border:'none',background:P,color:'white',cursor:'pointer',fontSize:12,fontWeight:700}}>Invite as Fluffy Creator</button>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div style={{...card,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{['NAME','EMAIL','PLATFORM','LINK','DATE','STATUS',''].map((h,i)=><th key={i} style={{textAlign:'left',padding:'12px 16px',fontSize:11,color:'#9ca3af',fontWeight:700,letterSpacing:0.5}}>{h}</th>)}</tr></thead>
          <tbody>{requests.map(r=>(
            <React.Fragment key={r.id}>
            <tr style={{borderBottom:'1px solid #f9fafb'}}>
              <td style={{padding:'12px 16px',fontWeight:700,color:'#111827',fontSize:14}}>{r.username||'—'}</td>
              <td style={{padding:'12px 16px',fontSize:13,color:'#6b7280'}}>{r.email||'—'}</td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#6b7280',textTransform:'capitalize'}}>{r.platform||'—'}</td>
              <td style={{padding:'12px 16px',fontSize:12,maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.social_media_link?<a href={r.social_media_link} target="_blank" rel="noreferrer" style={{color:P}}>{r.social_media_link}</a>:'—'}</td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#9ca3af'}}>{r.request_date?new Date(r.request_date).toLocaleDateString():'—'}</td>
              <td style={{padding:'12px 16px'}}><Badge color={STATUS[r.status]?.c||'#6b7280'} bg={STATUS[r.status]?.bg||'#f3f4f6'} text={STATUS[r.status]?.t||r.status}/></td>
              <td style={{padding:'12px 16px'}}>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {r.status==='pending'&&(<>
                    <button onClick={()=>startApprove(r.id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #6ee7b7',background:'#d1fae5',cursor:'pointer',fontSize:12,fontWeight:700,color:'#065f46'}}>Approve</button>
                    <button onClick={()=>reject(r.id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#ef4444'}}>Reject</button>
                  </>)}
                  {r.status==='approved'&&(
                    <button onClick={()=>revoke(r.user_id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fcd34d',background:'#fffbeb',cursor:'pointer',fontSize:12,fontWeight:700,color:'#b45309'}}>Revoke</button>
                  )}
                  {r.status==='revoked'&&(
                    <button onClick={()=>enable(r.user_id)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #6ee7b7',background:'#d1fae5',cursor:'pointer',fontSize:12,fontWeight:700,color:'#065f46'}}>Re-enable</button>
                  )}
                  <button onClick={()=>del(r.id, r.username||r.email||'this user')} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#dc2626'}}>Delete</button>
                </div>
              </td>
            </tr>
            {approving===r.id&&(
              <tr style={{background:'#fafafa'}}>
                <td colSpan={7} style={{padding:'14px 16px'}}>
                  <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
                    <span style={{fontSize:13,fontWeight:700,color:'#374151'}}>Code:</span>
                    <input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="YING10" maxLength={10} style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',textTransform:'uppercase',width:140}} />
                    <span style={{fontSize:13,fontWeight:700,color:'#374151'}}>Discount ฿:</span>
                    <input value={discount} onChange={e=>setDiscount(e.target.value)} type="number" style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',width:80}} />
                    <span style={{fontSize:12,color:'#6b7280'}}>Commission: 6% per book</span>
                    <button onClick={()=>approve(r.id)} style={{padding:'8px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>Confirm Approve</button>
                    <button onClick={()=>setApproving(null)} style={{padding:'8px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:13,fontWeight:600,color:'#6b7280'}}>Cancel</button>
                  </div>
                </td>
              </tr>
            )}
            </React.Fragment>
          ))}</tbody>
        </table>
        {!loading&&requests.length===0&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>No Fluffy Creator requests yet.</div>}
        {loading&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>Loading...</div>}
      </div>
    </div>
  );
}

// ── Affiliates (management + earnings + payouts) ─────────────────────────────
function AffiliatesTab() {
  const { user } = useAuth();
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [expanded, setExpanded] = useState<string|null>(null);
  const [selId, setSelId] = useState('');   // selected affiliate (dropdown)
  const [commissions, setCommissions] = useState<any[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    api.getAffiliates().then(d => { setAffiliates(Array.isArray(d)?d:[]); setLoading(false); }).catch(()=>setLoading(false));
    api.getCreatorCommissions().then((d:any)=>setCommissions(d?.commissions||[])).catch(()=>{});
  }, []);
  useEffect(() => { load(); }, [load]);

  const commPaid = async (id:string) => {
    const res = await api.markCommissionPaid(id);
    if (res?.error) return flash('⚠️ '+res.error);
    flash('✓ Commission marked paid.'); load();
  };

  const flash = (m: string) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

  // Admin = highest role; ensure the admin has a creator/affiliate record so they appear
  // in the list and can manage their own code. No application needed.
  const adminInList = !!user && affiliates.some((a:any) => a.id === user.id);
  const createAdminCreator = async () => {
    if (!user) return;
    const res = await api.inviteAffiliate(user.id);
    if (res?.error) return flash('⚠️ '+res.error);
    flash('✓ Creator profile created for admin.'); load();
  };

  const toggleAccess = async (a: any) => {
    const res = a.affiliate_enabled ? await api.revokeAffiliate(a.id) : await api.enableAffiliate(a.id);
    if (res?.error) return flash('⚠️ ' + res.error);
    flash(a.affiliate_enabled ? '✓ Affiliate disabled.' : '✓ Affiliate enabled.'); load();
  };
  const saveCode = async (codeRow: any, updates: any) => {
    const res = await api.updateAffiliateCode(codeRow.id, updates);
    if (res?.error) return flash('⚠️ ' + res.error);
    flash('✓ Code updated.'); load();
  };
  const delCode = async (id: string) => {
    if (!confirm('Delete this code? (Test records only — historical orders keep their snapshot.)')) return;
    const res = await api.deleteAffiliateCode(id);
    if (res?.error) return flash('⚠️ ' + res.error);
    flash('✓ Code deleted.'); load();
  };
  const addCode = async (userId: string) => {
    const c = (prompt('New code (uppercase, max 10):')||'').toUpperCase().trim();
    if (!c) return;
    const res = await api.createAffiliateCode({ user_id: userId, code: c, discount_amount: 10, affiliate_commission: 20 });
    if (res?.error) return flash('⚠️ ' + res.error);
    flash('✓ Code created.'); load();
  };
  const markPaid = async (order: any, unpay: boolean) => {
    let note: string|undefined, proof: string|undefined;
    if (!unpay) {
      note = prompt('Payout note (optional):') || undefined;
      proof = prompt('Payout proof URL (optional):') || undefined;
    }
    const res = await api.markAffiliatePaid(order.id, { unpay, payout_note: note, payout_proof_url: proof });
    if (res?.error) return flash('⚠️ ' + res.error);
    flash(unpay ? '✓ Marked unpaid.' : '✓ Marked paid.'); load();
  };

  const thb = (n:number)=>`฿${Number(n||0).toLocaleString('th-TH')}`;

  return (
    <div style={{padding:32}}>
      <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:'0 0 8px'}}>Fluffy Creators</h1>
      <p style={{fontSize:13,color:'#6b7280',margin:'0 0 16px'}}>Manage Fluffy Creator access, codes, earnings, and commission payouts. Commission counts only on delivered orders.</p>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      {/* Admin = highest role: ensure admin has a creator record (no application needed) */}
      {user && !adminInList && (
        <div style={{...card,padding:'14px 18px',marginBottom:16,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap',borderLeft:'4px solid #8b5cf6'}}>
          <span style={{fontSize:13,color:'#374151',fontWeight:600}}>👑 Admin has Fluffy Creator permissions but no creator record yet. Create one to manage your own code &amp; commissions.</span>
          <button onClick={createAdminCreator} style={{padding:'9px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700,whiteSpace:'nowrap'}}>➕ Create creator profile for admin</button>
        </div>
      )}

      {loading&&<div style={{textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>Loading...</div>}
      {!loading&&affiliates.length===0&&<div style={{...card,textAlign:'center',padding:'48px',color:'#9ca3af',fontSize:14}}>No affiliates yet.</div>}

      {/* Affiliate selector (same pattern as Artist Payouts) */}
      {!loading&&affiliates.length>0&&(
        <div style={{...card,padding:16,marginBottom:16}}>
          <label style={{display:'block',fontSize:12,fontWeight:800,color:'#374151',marginBottom:6}}>Select Fluffy Creator</label>
          <select value={selId} onChange={e=>{setSelId(e.target.value);setExpanded(null);}} style={{width:'100%',maxWidth:360,padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',background:'white'}}>
            <option value="">— Select a Fluffy Creator —</option>
            {affiliates.map((a:any)=><option key={a.id} value={a.id}>{(a.username||a.name||a.email)}{a.affiliate_enabled?'':' (disabled)'}</option>)}
          </select>
        </div>
      )}

      {(selId ? affiliates.filter(a=>a.id===selId) : []).map(a=>(
        <div key={a.id} style={{...card,marginBottom:16,padding:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12}}>
            <div>
              <div style={{fontSize:16,fontWeight:800,color:'#111827'}}>{a.username||a.name||a.email} {a.role==='artist'&&<span style={{fontSize:11,color:'#7c3aed',fontWeight:700}}>· artist</span>}</div>
              <div style={{fontSize:12,color:'#6b7280'}}>{a.name&&a.username?`${a.name} · `:''}{a.email}</div>
            </div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <Badge color={a.affiliate_enabled?'#065f46':'#6b7280'} bg={a.affiliate_enabled?'#d1fae5':'#f3f4f6'} text={a.affiliate_enabled?'Enabled':'Disabled'}/>
              <button onClick={()=>toggleAccess(a)} style={{padding:'6px 14px',borderRadius:10,border:a.affiliate_enabled?'1px solid #fcd34d':'1px solid #6ee7b7',background:a.affiliate_enabled?'#fffbeb':'#d1fae5',cursor:'pointer',fontSize:12,fontWeight:700,color:a.affiliate_enabled?'#b45309':'#065f46'}}>{a.affiliate_enabled?'Disable':'Enable'}</button>
            </div>
          </div>

          {/* Earnings */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:10,margin:'16px 0'}}>
            {[
              ['Orders', a.summary?.ordersReferred ?? 0],
              ['Physical Rev.', thb(a.summary?.physicalRevenueTHB)],
              ['Earned', thb(a.summary?.commissionEarned)],
              ['Pending', thb(a.summary?.pendingCommission)],
              ['Paid', thb(a.summary?.paidCommission)],
            ].map(([l,v])=>(
              <div key={l as string} style={{background:'#fafafa',borderRadius:12,padding:'10px 12px'}}>
                <div style={{fontSize:10,color:'#9ca3af',fontWeight:700}}>{l}</div>
                <div style={{fontSize:15,fontWeight:900,color:'#111827'}}>{v}</div>
              </div>
            ))}
          </div>

          {/* Codes */}
          <div style={{marginBottom:12}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
              <span style={{fontSize:13,fontWeight:800,color:'#374151'}}>Codes</span>
              <button onClick={()=>addCode(a.id)} style={{padding:'4px 10px',borderRadius:8,border:`1px solid ${P}`,background:'white',cursor:'pointer',fontSize:11,fontWeight:700,color:P}}>+ Add Code</button>
            </div>
            {(a.codes||[]).map((c:any)=><AffiliateCodeRow key={c.id} codeRow={c} onSave={saveCode} onDelete={delCode} />)}
            {(!a.codes||a.codes.length===0)&&<div style={{fontSize:12,color:'#9ca3af'}}>No codes.</div>}
          </div>

          {/* Payout account details */}
          <div style={{background:'#f8fafc',borderRadius:12,padding:'12px 14px',marginBottom:12}}>
            <div style={{fontSize:12,fontWeight:800,color:'#374151',marginBottom:6}}>💳 Payout Account</div>
            {a.payout_account_name||a.payout_account_number||a.payout_payment_method ? (
              <div style={{fontSize:12,color:'#475569',lineHeight:1.7}}>
                <div><b>Name:</b> {a.payout_account_name||'—'}</div>
                <div><b>Method:</b> {a.payout_payment_method||'—'}{a.payout_bank_name?` · ${a.payout_bank_name}`:''}</div>
                <div><b>Account / PayPal:</b> {a.payout_account_number||'—'}</div>
                {a.payout_note&&<div><b>Note:</b> {a.payout_note}</div>}
              </div>
            ) : <div style={{fontSize:12,color:'#9ca3af'}}>No payout account details provided yet.</div>}
          </div>

          {/* Monthly payout management */}
          <AffiliatePayoutSection a={a} onChange={load} />

          {/* Orders / payouts */}
          <button onClick={()=>setExpanded(expanded===a.id?null:a.id)} style={{padding:'6px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#6b7280'}}>
            {expanded===a.id?'Hide':'View'} referred orders ({(a.orders||[]).length})
          </button>
          {expanded===a.id&&(
            <div style={{marginTop:12,overflow:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',minWidth:680}}>
                <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>{['ORDER','DATE','CODE','AMOUNT','DISCOUNT','COMMISSION','STATUS','PAYOUT'].map((h,i)=><th key={i} style={{textAlign:'left',padding:'8px 12px',fontSize:10,color:'#9ca3af',fontWeight:700}}>{h}</th>)}</tr></thead>
                <tbody>{(a.orders||[]).map((o:any)=>{
                  const delivered = o.status==='delivered';
                  return (
                    <tr key={o.id} style={{borderBottom:'1px solid #f9fafb'}}>
                      <td style={{padding:'8px 12px',fontSize:12,fontWeight:700,color:P}}>#{(o.id||'').slice(-8).toUpperCase()}</td>
                      <td style={{padding:'8px 12px',fontSize:11,color:'#9ca3af'}}>{o.created_at?new Date(o.created_at).toLocaleDateString():'—'}</td>
                      <td style={{padding:'8px 12px',fontSize:12,fontWeight:700}}>{o.affiliate_code}</td>
                      <td style={{padding:'8px 12px',fontSize:12}}>{thb(o.total_thb)}</td>
                      <td style={{padding:'8px 12px',fontSize:12,color:'#dc2626'}}>−{thb(o.affiliate_discount_thb)}</td>
                      <td style={{padding:'8px 12px',fontSize:12,fontWeight:800,color:delivered?'#059669':'#9ca3af'}}>{thb(o.affiliate_commission_thb)}</td>
                      <td style={{padding:'8px 12px',fontSize:11,textTransform:'capitalize'}}>{o.status}</td>
                      <td style={{padding:'8px 12px'}}>
                        {delivered ? (
                          o.affiliate_paid_at
                            ? <button onClick={()=>markPaid(o,true)} style={{padding:'4px 10px',borderRadius:8,border:'1px solid #6ee7b7',background:'#d1fae5',cursor:'pointer',fontSize:11,fontWeight:700,color:'#065f46'}}>✓ Paid</button>
                            : <button onClick={()=>markPaid(o,false)} style={{padding:'4px 10px',borderRadius:8,border:`1px solid ${P}`,background:'white',cursor:'pointer',fontSize:11,fontWeight:700,color:P}}>Mark Paid</button>
                        ) : <span style={{fontSize:11,color:'#9ca3af'}}>—</span>}
                        {o.affiliate_payout_proof_url&&<a href={o.affiliate_payout_proof_url} target="_blank" rel="noreferrer" style={{marginLeft:6,fontSize:11,color:P}}>proof</a>}
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
              {(a.orders||[]).length===0&&<div style={{textAlign:'center',padding:'24px',color:'#9ca3af',fontSize:13}}>No referred orders.</div>}
            </div>
          )}
        </div>
      ))}

      {/* Digital commission records (from community ?ref= links) */}
      <h2 style={{fontSize:18,fontWeight:800,color:'#111827',margin:'28px 0 12px'}}>💾 Digital Commission Records</h2>
      <div style={{...card,overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',minWidth:760}}>
          <thead><tr style={{background:'#fafafa',borderBottom:'2px solid #f3f4f6'}}>
            {['Creator','Product','Date','Sale','%','Commission','Status',''].map((hh,i)=><th key={i} style={{textAlign:'left',padding:'10px 14px',fontSize:11,color:'#888',fontWeight:700,textTransform:'uppercase',whiteSpace:'nowrap'}}>{hh}</th>)}
          </tr></thead>
          <tbody>{commissions.map((c:any)=>{
            const st:any = c.status==='paid'?['#d1fae5','#065f46']:c.status==='confirmed'?['#dbeafe','#1d4ed8']:c.status==='cancelled'?['#fee2e2','#991b1b']:['#fef3c7','#92400e'];
            const cur=(n:number)=>c.currency==='USD'?`$${Number(n||0).toFixed(2)}`:thb(n);
            return (
              <tr key={c.id} style={{borderBottom:'1px solid #f8fafc'}}>
                <td style={{padding:'9px 14px',fontSize:13,fontWeight:700,color:'#111827'}}>{c.creator_name||'—'}</td>
                <td style={{padding:'9px 14px',fontSize:12.5,color:'#475569',maxWidth:180,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.product_title||'—'}</td>
                <td style={{padding:'9px 14px',fontSize:12,color:'#94a3b8',whiteSpace:'nowrap'}}>{c.created_at?new Date(c.created_at).toLocaleDateString():''}</td>
                <td style={{padding:'9px 14px',fontSize:13,color:'#1e293b'}}>{cur(c.sale_amount)}</td>
                <td style={{padding:'9px 14px',fontSize:12,color:'#64748b'}}>{c.commission_percent}%</td>
                <td style={{padding:'9px 14px',fontSize:13,fontWeight:800,color:'#059669'}}>{cur(c.commission_amount)}</td>
                <td style={{padding:'9px 14px'}}><span style={{background:st[0],color:st[1],borderRadius:20,padding:'2px 9px',fontSize:11,fontWeight:700,textTransform:'capitalize'}}>{c.status}</span></td>
                <td style={{padding:'9px 14px'}}>{c.status==='confirmed'&&<button onClick={()=>commPaid(c.id)} style={{padding:'4px 10px',borderRadius:8,border:'none',background:P,color:'white',cursor:'pointer',fontSize:12,fontWeight:700}}>Mark paid</button>}</td>
              </tr>
            );
          })}</tbody>
        </table>
        {commissions.length===0&&<div style={{textAlign:'center',padding:'32px',color:'#9ca3af',fontSize:13}}>No digital commission records yet.</div>}
      </div>
    </div>
  );
}

// ── 🌈 Community Dashboard (admin) ────────────────────────────────────────────
function CommunityDashboardTab() {
  const [stats, setStats] = useState<any>(null);
  const [communityTab, setCommunityTab] = useState<'posts'|'curation'|'tags'|'highlights'>('posts');
  const [statusTab, setStatusTab] = useState('published');
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [msg, setMsg] = useState('');
  // Post filters
  const [postQ, setPostQ] = useState('');
  const [postFeatured, setPostFeatured] = useState(false);
  const [postFrom, setPostFrom] = useState('');
  const [postTo, setPostTo] = useState('');

  // Community Curation
  const [themeCfg, setThemeCfg] = useState<any>(null);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [featuredBookIds, setFeaturedBookIds] = useState<string[]>([]);
  const [featuredCreators, setFeaturedCreators] = useState<{ id: string; name: string }[]>([]);
  const [bookSearch, setBookSearch] = useState('');
  const [creatorSearch, setCreatorSearch] = useState('');
  const [creatorResults, setCreatorResults] = useState<any[]>([]);

  // Tag Library
  const [tagLibType, setTagLibType] = useState('marker');
  const [tagLibItems, setTagLibItems] = useState<any[]>([]);
  const [tagLibLoading, setTagLibLoading] = useState(false);
  // External Books library
  const [libBooks, setLibBooks] = useState<any[]>([]);
  const [bookMergeSel, setBookMergeSel] = useState<string[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [newTagMedium, setNewTagMedium] = useState('Alcohol Marker');
  const [editingTagId, setEditingTagId] = useState<string|null>(null);
  const [editTagForm, setEditTagForm] = useState<{name:string;medium:string;status:string}>({name:'',medium:'',status:'approved'});
  const [tagFrom, setTagFrom] = useState('');
  const [tagTo, setTagTo] = useState('');
  const [tagMergeField, setTagMergeField] = useState('markers');

  const flash = (m:string) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };
  const loadStats = useCallback(()=>{ api.getCommunityStats().then((d:any)=>setStats(d&&!d.error?d:null)).catch(()=>{}); },[]);
  const loadPosts = useCallback((pg:number, opts:{status?:string;q?:string;featured?:boolean;from?:string;to?:string})=>{
    api.getCommunityAdminList({ page: pg, status: opts.status, q: opts.q, featured: opts.featured, date_from: opts.from, date_to: opts.to }).then((d:any)=>{
      setPosts(prev=> pg===0 ? (d?.posts||[]) : [...prev, ...(d?.posts||[])]);
      setHasMore(!!d?.hasMore);
    }).catch(()=>{});
  },[]);
  const loadBooks = useCallback(() => { api.getAdminBooks().then((d:any)=>setLibBooks(d?.books||[])).catch(()=>{}); },[]);
  const loadTagLib = useCallback((type:string) => {
    if (type === 'books') { loadBooks(); return; }
    setTagLibLoading(true);
    // Challenges live only in the library; medium/marker/palette show EVERY tag in use on posts.
    const fetcher = type === 'challenge' ? api.getAdminTags(type) : api.getAdminAllTags(type);
    fetcher.then((d:any)=>{
      console.log('[TagLib] loadTagLib fetched', type, 'count:', d?.tags?.length, 'items:', d?.tags?.map((t:any)=>t.name));
      setTagLibItems(d?.tags||[]); setTagLibLoading(false);
    }).catch(()=>setTagLibLoading(false));
  },[loadBooks]);

  // Silent refresh — updates tagLibItems without showing the loading spinner.
  // Used after add/approve so the optimistic item stays visible while waiting.
  const refreshTagLibSilent = useCallback((type:string) => {
    if (type === 'books') { loadBooks(); return; }
    const fetcher = type === 'challenge' ? api.getAdminTags(type) : api.getAdminAllTags(type);
    fetcher.then((d:any)=>{
      console.log('[TagLib] silentRefresh fetched', type, 'count:', d?.tags?.length);
      if (d?.tags) setTagLibItems(d.tags);
    }).catch(()=>{});
  },[loadBooks]);

  const renameBook = async (bk:any) => {
    const title = prompt('Book title:', bk.title); if (title===null) return;
    const author = prompt('Author / brand:', bk.author||''); if (author===null) return;
    const r = await api.renameAdminBook(bk.id, title.trim(), author.trim());
    if (r?.error) return flash('⚠️ '+r.error); flash('✓ Renamed'); loadBooks();
  };
  const deleteBook = async (bk:any) => {
    if (!confirm(`Delete "${bk.title}"? Posts using it stay but become untagged. This cannot be undone.`)) return;
    const r = await api.deleteAdminBook(bk.id);
    if (r?.error) return flash('⚠️ '+r.error); flash('✓ Deleted'); loadBooks();
  };
  const mergeBooks = async () => {
    if (bookMergeSel.length < 2) return flash('⚠️ Select 2+ books, then click the keeper');
    const to = bookMergeSel[bookMergeSel.length-1];
    const from = bookMergeSel.slice(0,-1);
    const r = await api.mergeAdminBooks(from, to);
    if (r?.error) return flash('⚠️ '+r.error); flash('✓ Merged'); setBookMergeSel([]); loadBooks();
  };

  const applyPostFilters = useCallback((pg:number)=>{
    const st = statusTab === 'all' ? '' : statusTab;
    loadPosts(pg, { status: st, q: postQ.trim(), featured: postFeatured, from: postFrom, to: postTo });
  },[statusTab, postQ, postFeatured, postFrom, postTo, loadPosts]);

  useEffect(()=>{ loadStats(); }, [loadStats]);
  // Reload page 0 whenever a filter changes (debounced for text search)
  useEffect(()=>{ const t=setTimeout(()=>{ setPage(0); applyPostFilters(0); }, 300); return ()=>clearTimeout(t); }, [applyPostFilters]);
  useEffect(()=>{ loadTagLib(tagLibType); }, [tagLibType, loadTagLib]);
  useEffect(()=>{
    api.getTheme().then((t:any)=>{
      setThemeCfg(t||{});
      setFeaturedBookIds(t?.community?.featured_books||[]);
    }).catch(()=>{});
    api.getProducts().then((d:any)=>setAllProducts(Array.isArray(d)?d:[])).catch(()=>{});
    // Resolve existing featured creators (ids → names) for display
    api.getCommunityCuration().then((d:any)=>{ if(Array.isArray(d?.featured_creators)) setFeaturedCreators(d.featured_creators.map((c:any)=>({id:c.id,name:c.name}))); }).catch(()=>{});
  },[]);

  // Featured-creator autocomplete (debounced)
  useEffect(()=>{
    const q = creatorSearch.trim();
    if (q.length < 2) { setCreatorResults([]); return; }
    const t = setTimeout(()=>{ api.searchFeaturedCreators(q).then((d:any)=>setCreatorResults(d?.creators||[])).catch(()=>{}); }, 250);
    return ()=>clearTimeout(t);
  },[creatorSearch]);

  const refresh = () => { loadStats(); setPage(0); applyPostFilters(0); };
  const doFeature = async (id:string, on:boolean) => { const r=await api.featureCommunityPost(id,on); if(r?.error)return flash('⚠️ '+r.error); flash(on?'✓ Added to Cozy Picks':'✓ Removed'); refresh(); };
  const doStatus = async (id:string, status:string, confirmMsg?:string) => { if(confirmMsg&&!confirm(confirmMsg))return; const r=await api.setCommunityStatus(id,status); if(r?.error)return flash('⚠️ '+r.error); flash('✓ Updated'); refresh(); };

  const saveCuration = async () => {
    const cfg = { ...(themeCfg||{}), community: { featured_books: featuredBookIds.slice(0,4), featured_creators: featuredCreators.slice(0,4).map(c=>c.id) } };
    const r = await api.saveTheme(cfg);
    if (r?.error) return flash('⚠️ '+r.error);
    setThemeCfg(cfg); flash('✓ Curation saved');
  };

  const approveTag = async (id:string, name?:string) => { const r=await api.approveTag(id,name); if(r?.error)return flash('⚠️ '+r.error); flash('✓ Approved'); loadTagLib(tagLibType); };
  // Set any tag's status (approved / pending / hidden) — works for unmanaged tags too
  const setTagStatus = async (t:any, status:string) => {
    const r = await api.setTagStatus(tagLibType, t.name, status);
    if (r?.error) return flash('⚠️ '+r.error);
    flash(status==='approved'?'✓ Approved':status==='hidden'?'✓ Hidden':'✓ Updated'); loadTagLib(tagLibType);
  };
  const fieldFor = (type:string) => type==='medium'?'mediums':type==='marker'?'markers':type==='palette'?'palettes':'';
  // Delete works for library tags (by id) AND for tags only used on posts (by name → stripped)
  const removeTag = async (t:any) => {
    if(!confirm(`Delete "${t.name}"? It will be removed from the library and from all posts that use it.`))return;
    const r = t.id ? await api.deleteTag(t.id) : await api.deleteTagByName(tagLibType, t.name);
    if (r?.error) return flash('⚠️ '+r.error);
    flash('✓ Deleted'); loadTagLib(tagLibType);
  };
  // Rename = rewrite the tag on all posts (canonical), and update the library entry if any
  const renameTag = async (t:any) => {
    const to = prompt(`Rename "${t.name}" to:`, t.name); if(to===null) return;
    const nv = to.trim(); if(!nv || nv===t.name) return;
    const field = fieldFor(tagLibType);
    if (field) await api.mergeCommunityTags(field, [t.name], nv);
    if (t.id) await api.approveTag(t.id, nv);
    flash('✓ Renamed'); loadTagLib(tagLibType);
  };
  const addApprovedTag = async () => {
    if (!newTagName.trim()) return;
    const name = newTagName.trim();
    const medium = tagLibType === 'marker' ? newTagMedium : undefined;
    console.log('[addApprovedTag] submitting:', { type: tagLibType, name, medium });

    const r1 = await api.submitCommunityTag(tagLibType, name, medium);
    console.log('[addApprovedTag] submitCommunityTag response:', r1);

    if (r1?.error) {
      flash('⚠️ Failed to save tag: ' + r1.error);
      return;
    }
    if (!r1?.tag?.id) {
      flash('⚠️ Tag could not be saved (no id returned)');
      return;
    }

    const r2 = await api.approveTag(r1.tag.id, name);
    console.log('[addApprovedTag] approveTag response:', r2);
    if (r2?.error) {
      flash('⚠️ Tag saved but approval failed: ' + r2.error);
      return;
    }

    // Optimistic update — add to list immediately with correct data
    const newItem = { id: r1.tag.id, name, normalized: name.toLowerCase(), medium: medium || null, status: 'approved', count: 0 };
    setTagLibItems((prev: any[]) => {
      const norm = name.toLowerCase();
      if (prev.some((t: any) => (t.normalized || t.name || '').toLowerCase() === norm)) {
        // Already present (e.g. was pending) — update status to approved
        return prev.map((t: any) => (t.normalized || t.name || '').toLowerCase() === norm ? { ...t, status: 'approved', id: r1.tag.id } : t);
      }
      return [newItem, ...prev];
    });
    setNewTagName('');
    flash('✓ Tag added');

    // Silent background refresh (no loading spinner) to sync with DB truth
    refreshTagLibSilent(tagLibType);
  };

  const saveTagEdit = async () => {
    if (!editingTagId) return;
    const r = await (api as any).updateAdminTag(editingTagId, {
      name: editTagForm.name.trim(),
      medium: tagLibType === 'marker' ? (editTagForm.medium || null) : undefined,
      status: editTagForm.status,
    });
    if (r?.error) return flash('⚠️ ' + r.error);
    setTagLibItems((prev: any[]) => prev.map((t: any) => t.id === editingTagId
      ? { ...t, name: editTagForm.name.trim(), medium: editTagForm.medium || null, status: editTagForm.status }
      : t
    ));
    setEditingTagId(null); flash('✓ Saved'); loadTagLib(tagLibType);
  };
  const mergeTags = async () => {
    const from=tagFrom.split(',').map((s:string)=>s.trim()).filter(Boolean);
    if(!from.length||!tagTo.trim())return flash('⚠️ Enter source tags and a target name');
    const r=await api.mergeCommunityTags(tagMergeField, from, tagTo.trim());
    if(r?.error)return flash('⚠️ '+r.error);
    flash(`✓ Merged ${r.changed} post(s)`); setTagFrom(''); setTagTo(''); loadTagLib(tagLibType);
  };

  const sc = (label:string, value:any, icon:string) => (
    <div key={label} style={{...card, padding:'14px 16px'}}>
      <div style={{fontSize:11,color:'#9ca3af',fontWeight:700}}>{icon} {label}</div>
      <div style={{fontSize:22,fontWeight:900,color:'#111827'}}>{value}</div>
    </div>
  );

  const tabBtn = (key:typeof communityTab, lbl:string) => (
    <button onClick={()=>setCommunityTab(key)} style={{padding:'8px 18px',borderRadius:20,border:'none',cursor:'pointer',fontSize:13,fontWeight:700,background:communityTab===key?P:P+'15',color:communityTab===key?'white':P,fontFamily:'inherit'}}>{lbl}</button>
  );

  const bookResults = bookSearch.trim() ? allProducts.filter(p=>p.title?.toLowerCase().includes(bookSearch.toLowerCase())).slice(0,6) : [];
  const pinnedBooks = allProducts.filter(p=>featuredBookIds.includes(p.id));

  return (
    <div style={{padding:32}}>
      <h1 style={{fontSize:28,fontWeight:900,color:'#111827',margin:'0 0 6px'}}>🌈 Community Dashboard</h1>
      <p style={{fontSize:13,color:'#6b7280',margin:'0 0 20px'}}>Cozy, inspiring — not viral. Keep it warm.</p>
      {msg&&<div style={{marginBottom:16,padding:'10px 16px',borderRadius:12,background:msg.startsWith('✓')?'#d1fae5':'#fee2e2',color:msg.startsWith('✓')?'#065f46':'#991b1b',fontSize:13,fontWeight:600}}>{msg}</div>}

      {/* Overview */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:12,marginBottom:24}}>
        {sc('Total creations', stats?.creations ?? '…', '🖼️')}
        {sc('Creators', stats?.creators ?? '…', '👤')}
        {sc('New today', stats?.today ?? '…', '🆕')}
        {sc('Comments', stats?.comments ?? '…', '💬')}
        {sc('Cozy Picks', `${stats?.cozyPicks ?? 0} / 6`, '🌷')}
      </div>

      {/* Sub-tabs */}
      <div style={{display:'flex',gap:8,marginBottom:20}}>
        {tabBtn('posts','🖼️ Posts')}
        {tabBtn('curation','🌷 Curation')}
        {tabBtn('highlights','✨ Highlights')}
        {tabBtn('tags','🏷️ Tag Library')}
      </div>

      {/* ── Posts (compact table) ── */}
      {communityTab==='posts' && <>
        {/* Filters */}
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:14}}>
          <input value={postQ} onChange={e=>setPostQ(e.target.value)} placeholder="🔎 Search creator or book..." style={{flex:'1 1 220px',minWidth:180,padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
          <select value={statusTab} onChange={e=>setStatusTab(e.target.value)} style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
            <option value="all">All statuses</option><option value="published">Published</option><option value="hidden">Hidden</option><option value="deleted">Deleted</option>
          </select>
          <label style={{display:'flex',alignItems:'center',gap:6,fontSize:13,color:'#374151',fontWeight:600,cursor:'pointer'}}>
            <input type="checkbox" checked={postFeatured} onChange={e=>setPostFeatured(e.target.checked)} /> 🌷 Cozy Picks only
          </label>
          <input type="date" value={postFrom} onChange={e=>setPostFrom(e.target.value)} title="From date" style={{padding:'7px 10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}} />
          <input type="date" value={postTo} onChange={e=>setPostTo(e.target.value)} title="To date" style={{padding:'7px 10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}} />
          {(postQ||postFeatured||postFrom||postTo||statusTab!=='published')&&<button onClick={()=>{setPostQ('');setPostFeatured(false);setPostFrom('');setPostTo('');setStatusTab('published');}} style={{padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',color:'#6b7280',cursor:'pointer',fontSize:12,fontWeight:600}}>Clear</button>}
        </div>

        <div style={{...card,padding:0,overflow:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:760}}>
            <thead><tr style={{background:'#f8fafc',borderBottom:'2px solid #f1f5f9'}}>
              {['','Creator','Book','Date','Status','Cozy','Actions'].map((hh,i)=>(
                <th key={i} style={{textAlign:'left',padding:'10px 12px',fontSize:11,color:'#888',fontWeight:700,textTransform:'uppercase',whiteSpace:'nowrap'}}>{hh}</th>
              ))}
            </tr></thead>
            <tbody>{posts.map(post=>{
              const book = post.product?.title || post.external_book?.title || post.external_book_title || '—';
              const stColor:any = post.status==='published'?['#d1fae5','#065f46']:post.status==='hidden'?['#fef3c7','#92400e']:['#fee2e2','#dc2626'];
              return (
                <tr key={post.id} style={{borderBottom:'1px solid #f8fafc'}}>
                  <td style={{padding:'8px 12px'}}>
                    <img src={post.thumb_url||post.artwork_url} alt="" style={{width:40,height:50,objectFit:'cover',borderRadius:6,background:'#f3f4f6',display:'block'}} />
                  </td>
                  <td style={{padding:'8px 12px',fontSize:13,fontWeight:700,color:'#111827',maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{post.creator?.name||'—'}</td>
                  <td style={{padding:'8px 12px',fontSize:12.5,color:'#475569',maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{book}</td>
                  <td style={{padding:'8px 12px',fontSize:12,color:'#94a3b8',whiteSpace:'nowrap'}}>{post.created_at?new Date(post.created_at).toLocaleDateString():''}</td>
                  <td style={{padding:'8px 12px'}}><span style={{background:stColor[0],color:stColor[1],borderRadius:20,padding:'2px 9px',fontSize:11,fontWeight:700,textTransform:'capitalize'}}>{post.status}</span></td>
                  <td style={{padding:'8px 12px',fontSize:14,textAlign:'center'}}>{post.featured?'🌷':'—'}</td>
                  <td style={{padding:'8px 12px'}}>
                    <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                      <button onClick={()=>window.open(`/#/community/${post.id}`,'_blank')} style={btnS('#e5e7eb','#374151')}>👁️</button>
                      {post.status==='published'&&<button onClick={()=>doFeature(post.id,!post.featured)} style={btnS('#fbcfe8','#9d174d')}>{post.featured?'➖':'🌷'}</button>}
                      {post.status==='published'&&<button onClick={()=>doStatus(post.id,'hidden')} style={btnS('#fef3c7','#92400e')}>🙈</button>}
                      {post.status!=='published'&&<button onClick={()=>doStatus(post.id,'published')} style={btnS('#d1fae5','#065f46')}>♻️</button>}
                      {post.status!=='deleted'&&<button onClick={()=>doStatus(post.id,'deleted','Delete this post?')} style={btnS('#fee2e2','#dc2626')}>🗑️</button>}
                    </div>
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
          {posts.length===0&&<div style={{textAlign:'center',padding:'40px',color:'#9ca3af',fontSize:14}}>No posts match these filters.</div>}
        </div>
        {hasMore&&<div style={{textAlign:'center',marginTop:18}}><button onClick={()=>{const np=page+1;setPage(np);applyPostFilters(np);}} style={{padding:'9px 24px',borderRadius:20,border:`1.5px solid ${P}`,background:'white',color:P,cursor:'pointer',fontSize:13,fontWeight:700}}>Load more</button></div>}
      </>}

      {/* ── Curation ── */}
      {communityTab==='curation' && <>
        {/* Cozy Picks */}
        <div style={{...card,padding:20,marginBottom:20}}>
          <h2 style={{fontSize:15,fontWeight:800,color:'#111827',margin:'0 0 6px'}}>🌷 Cozy Picks <span style={{fontWeight:500,color:'#9ca3af',fontSize:13}}>({stats?.cozyPicks??0}/6 pinned)</span></h2>
          <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>Pin posts from the Posts tab using the 🌷 button. Max 6. Unpin anytime.</p>
        </div>

        {/* Featured Books */}
        <div style={{...card,padding:20,marginBottom:20}}>
          <h2 style={{fontSize:15,fontWeight:800,color:'#111827',margin:'0 0 4px'}}>📚 Featured Books <span style={{fontWeight:500,color:'#9ca3af',fontSize:13}}>(max 4)</span></h2>
          <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>Pinned books shown on the Community page.</p>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:10}}>
            {pinnedBooks.map((bk:any)=>(
              <div key={bk.id} style={{display:'flex',alignItems:'center',gap:6,background:'#f8fafc',border:'1.5px solid #e5e7eb',borderRadius:10,padding:'6px 10px'}}>
                <span style={{fontSize:12,fontWeight:700,color:'#1e293b',maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>📚 {bk.title}</span>
                <button onClick={()=>setFeaturedBookIds(ids=>ids.filter(i=>i!==bk.id))} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:13,fontWeight:700}}>✕</button>
              </div>
            ))}
            {pinnedBooks.length===0&&<span style={{fontSize:12,color:'#94a3b8'}}>No books pinned yet.</span>}
          </div>
          {featuredBookIds.length < 4 && <>
            <input value={bookSearch} onChange={e=>setBookSearch(e.target.value)} placeholder="Search to add a book..." style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
            {bookResults.map((bk:any)=>(
              <button key={bk.id} onClick={()=>{ if(!featuredBookIds.includes(bk.id))setFeaturedBookIds(ids=>[...ids,bk.id]); setBookSearch(''); }} style={{display:'block',width:'100%',textAlign:'left',background:'white',border:'1px solid #f1f5f9',cursor:'pointer',padding:'8px 12px',fontSize:13,fontFamily:'inherit',color:'#1e293b'}}>{bk.title}</button>
            ))}
          </>}
        </div>

        {/* Featured Creators — autocomplete search of approved Fluffy Creators */}
        <div style={{...card,padding:20,marginBottom:20}}>
          <h2 style={{fontSize:15,fontWeight:800,color:'#111827',margin:'0 0 4px'}}>🌷 Featured Creators <span style={{fontWeight:500,color:'#9ca3af',fontSize:13}}>(max 4)</span></h2>
          <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>Search any community member and click to feature on the Community page. These appear first in Discover Creators.</p>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:10}}>
            {featuredCreators.map((cr)=>(
              <div key={cr.id} style={{display:'flex',alignItems:'center',gap:6,background:'#f8fafc',border:'1.5px solid #e5e7eb',borderRadius:10,padding:'6px 10px'}}>
                <span style={{fontSize:12,fontWeight:700,color:'#1e293b'}}>🌷 {cr.name}</span>
                <button onClick={()=>setFeaturedCreators(list=>list.filter(c=>c.id!==cr.id))} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:13,fontWeight:700}}>✕</button>
              </div>
            ))}
            {featuredCreators.length===0&&<span style={{fontSize:12,color:'#94a3b8'}}>No creators featured yet.</span>}
          </div>
          {featuredCreators.length < 4 && (
            <div style={{position:'relative'}}>
              <input value={creatorSearch} onChange={e=>setCreatorSearch(e.target.value)} placeholder="Search community members..." style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
              {creatorResults.length>0 && (
                <div style={{border:'1px solid #f1f5f9',borderRadius:10,marginTop:4,overflow:'hidden'}}>
                  {creatorResults.filter((cr:any)=>!featuredCreators.some(f=>f.id===cr.id)).map((cr:any)=>(
                    <button key={cr.id} onClick={()=>{ setFeaturedCreators(list=>[...list,{id:cr.id,name:cr.name}]); setCreatorSearch(''); setCreatorResults([]); }}
                      style={{display:'block',width:'100%',textAlign:'left',background:'white',border:'none',borderBottom:'1px solid #f8fafc',cursor:'pointer',padding:'8px 12px',fontSize:13,fontFamily:'inherit',color:'#1e293b'}}>
                      🌷 {cr.name} {cr.email && <span style={{color:'#94a3b8',fontSize:11}}>· {cr.email}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button onClick={saveCuration} style={{padding:'11px 28px',borderRadius:12,border:'none',background:P,color:'white',cursor:'pointer',fontSize:14,fontWeight:800}}>💾 Save Curation</button>
      </>}

      {/* ── Highlights & Events ── */}
      {communityTab==='highlights' && <HighlightsTab P={P} card={card} flash={flash} />}

      {/* ── Tag Library ── */}
      {communityTab==='tags' && <>
        <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'}}>
          {[['marker','🖍️ Markers'],['medium','🎨 Mediums'],['palette','🌷 Palettes'],['challenge','🏆 Challenges'],['books','📖 External Books']].map(([k,lbl])=>(
            <button key={k} onClick={()=>setTagLibType(k)} style={{padding:'7px 16px',borderRadius:18,border:'none',cursor:'pointer',fontSize:13,fontWeight:700,background:tagLibType===k?P:P+'15',color:tagLibType===k?'white':P,fontFamily:'inherit'}}>{lbl}</button>
          ))}
        </div>

        {/* External Books management */}
        {tagLibType==='books' ? (
          <div style={{...card,padding:16,marginBottom:20}}>
            <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>Community-entered books. Rename to fix spelling, merge duplicates (select 2+, last clicked = keeper), or delete (posts stay, become untagged).</p>
            {bookMergeSel.length>=2 && <button onClick={mergeBooks} style={{marginBottom:12,padding:'8px 16px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>Merge {bookMergeSel.length} → keep last</button>}
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {libBooks.map((bk:any)=>{
                const sel = bookMergeSel.includes(bk.id);
                return (
                  <div key={bk.id} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 12px',borderRadius:10,border:`1.5px solid ${sel?P:'#f1f5f9'}`,background:sel?P+'08':'white'}}>
                    <input type="checkbox" checked={sel} onChange={()=>setBookMergeSel(s=>sel?s.filter(x=>x!==bk.id):[...s,bk.id])} />
                    <div style={{flex:1}}>
                      <span style={{fontSize:13,fontWeight:700,color:'#1e293b'}}>📖 {bk.title}</span>
                      {bk.author && <span style={{fontSize:12,color:'#94a3b8'}}> by {bk.author}</span>}
                      <span style={{fontSize:11,color:'#cbd5e1'}}> · {bk.post_count||0} posts · {bk.creator_count||0} creators</span>
                    </div>
                    <button onClick={()=>renameBook(bk)} style={{padding:'4px 10px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>Rename</button>
                    <button onClick={()=>deleteBook(bk)} style={{padding:'4px 10px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:600,color:'#dc2626'}}>Delete</button>
                  </div>
                );
              })}
              {libBooks.length===0&&<span style={{fontSize:13,color:'#9ca3af'}}>No external books yet.</span>}
            </div>
          </div>
        ) : <>

        {/* Add new approved tag */}
        <div style={{...card,padding:16,marginBottom:16}}>
          <div style={{fontSize:13,fontWeight:800,color:'#374151',marginBottom:8}}>Add to library</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            {tagLibType==='marker' && (
              <select value={newTagMedium} onChange={e=>setNewTagMedium(e.target.value)} style={{padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',flexShrink:0}}>
                {['Alcohol Marker','Acrylic','Colored Pencil','Watercolor','Gel Pen','Crayon','Digital','Other'].map(m=><option key={m} value={m}>{m}</option>)}
              </select>
            )}
            <input value={newTagName} onChange={e=>setNewTagName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addApprovedTag();}}} placeholder={tagLibType==='marker'?'e.g. Ohuhu Pastel 48':'Name…'} style={{flex:1,minWidth:140,padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
            <button onClick={addApprovedTag} style={{padding:'9px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700,flexShrink:0}}>+ Add</button>
          </div>
          {tagLibType==='marker'&&<div style={{fontSize:11,color:'#9ca3af',marginTop:6}}>Marker/set names are linked to a medium so users see relevant suggestions in the Add Post form.</div>}
        </div>

        {/* Inline edit panel */}
        {editingTagId && (
          <div style={{...card,padding:16,marginBottom:16,border:`1.5px solid ${P}40`,background:P+'06'}}>
            <div style={{fontSize:13,fontWeight:800,color:'#374151',marginBottom:10}}>Edit tag</div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'flex-end'}}>
              {tagLibType==='marker'&&(
                <div><label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>Medium</label>
                  <select value={editTagForm.medium} onChange={e=>setEditTagForm(f=>({...f,medium:e.target.value}))} style={{padding:'8px 10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                    <option value="">— no medium —</option>
                    {['Alcohol Marker','Acrylic','Colored Pencil','Watercolor','Gel Pen','Crayon','Digital','Other'].map(m=><option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              )}
              <div style={{flex:1,minWidth:140}}><label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>Name</label>
                <input value={editTagForm.name} onChange={e=>setEditTagForm(f=>({...f,name:e.target.value}))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();saveTagEdit();}}} style={{width:'100%',padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} />
              </div>
              <div><label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>Status</label>
                <select value={editTagForm.status} onChange={e=>setEditTagForm(f=>({...f,status:e.target.value}))} style={{padding:'8px 10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                  <option value="approved">🟢 approved</option>
                  <option value="pending">🟡 pending</option>
                  <option value="hidden">⚫ hidden</option>
                </select>
              </div>
              <button onClick={saveTagEdit} style={{padding:'8px 16px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>Save</button>
              <button onClick={()=>setEditingTagId(null)} style={{padding:'8px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',color:'#6b7280',cursor:'pointer',fontSize:13,fontWeight:700}}>Cancel</button>
            </div>
          </div>
        )}

        {/* Tag list — every tag in use (count) + library status; rename / approve / delete */}
        {tagLibLoading ? <div style={{color:'#9ca3af',padding:16}}>Loading…</div> : (() => {
          const isMarker = tagLibType === 'marker';
          const legend = <div style={{fontSize:11,color:'#9ca3af',marginBottom:10}}>🟢 approved (shown as suggestion) · 🟡 pending · ⚫ hidden · ⚪ used on posts, not in library. Number = posts using it.</div>;

          const TagChip = ({t}:{t:any}) => {
            const dot = t.status==='approved'?'🟢':t.status==='pending'?'🟡':t.status==='hidden'?'⚫':'⚪';
            const isApproved = t.status==='approved'; const isHidden = t.status==='hidden';
            const isEditing = editingTagId === t.id;
            return (
              <div style={{display:'inline-flex',alignItems:'center',gap:6,padding:'6px 10px',borderRadius:12,border:`1.5px solid ${isEditing?P:isApproved?P:'#e5e7eb'}`,background:isEditing?P+'12':isHidden?'#f3f4f6':isApproved?P+'10':'#f9fafb',opacity:isHidden?0.65:1}}>
                <span style={{fontSize:11}}>{dot}</span>
                <span style={{fontSize:12.5,fontWeight:700,color:'#1e293b'}}>{t.name}</span>
                {(t.count>0||t.post_count>0)&&<span style={{fontSize:10,color:'#9ca3af'}}>({t.count ?? t.post_count})</span>}
                {!isApproved&&<button title="Approve" onClick={()=>setTagStatus(t,'approved')} style={{background:'#d1fae5',border:'none',borderRadius:8,cursor:'pointer',fontSize:10,fontWeight:800,color:'#065f46',padding:'2px 6px'}}>✓</button>}
                {!isHidden&&<button title="Hide" onClick={()=>setTagStatus(t,'hidden')} style={{background:'#e5e7eb',border:'none',borderRadius:8,cursor:'pointer',fontSize:10,fontWeight:800,color:'#374151',padding:'2px 6px'}}>🙈</button>}
                {t.id&&<button title="Edit" onClick={()=>{setEditingTagId(t.id);setEditTagForm({name:t.name,medium:t.medium||'',status:t.status==='unmanaged'?'approved':t.status});}} style={{background:'none',border:'none',cursor:'pointer',color:'#2563eb',fontSize:12,fontWeight:700,padding:'0 2px'}}>✎</button>}
                {!t.id&&<button title="Rename" onClick={()=>renameTag(t)} style={{background:'none',border:'none',cursor:'pointer',color:'#2563eb',fontSize:12,fontWeight:700,padding:'0 2px'}}>✎</button>}
                <button title="Delete" onClick={()=>removeTag(t)} style={{background:'none',border:'none',cursor:'pointer',color:'#dc2626',fontSize:12,fontWeight:700,padding:'0 2px'}}>✕</button>
              </div>
            );
          };

          if (isMarker) {
            // Group by medium (null/'' = "No medium assigned")
            const allMediums = ['Alcohol Marker','Acrylic','Colored Pencil','Watercolor','Gel Pen','Crayon','Digital','Other'];
            const grouped: Record<string, any[]> = {};
            tagLibItems.forEach((t: any) => {
              const key = t.medium || '__none__';
              if (!grouped[key]) grouped[key] = [];
              grouped[key].push(t);
            });
            const orderedKeys = [
              ...allMediums.filter(m => grouped[m]?.length),
              ...(grouped['__none__']?.length ? ['__none__'] : []),
              ...Object.keys(grouped).filter(k => k !== '__none__' && !allMediums.includes(k)),
            ];
            return (
              <div style={{...card,padding:16,marginBottom:20}}>
                {legend}
                {orderedKeys.length === 0 && <span style={{fontSize:13,color:'#9ca3af'}}>No tags yet. Add some above.</span>}
                {orderedKeys.map(key => (
                  <div key={key} style={{marginBottom:14}}>
                    <div style={{fontSize:11,fontWeight:800,color:P,textTransform:'uppercase',letterSpacing:0.5,marginBottom:6}}>{key==='__none__'?'— No medium assigned —':key}</div>
                    <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                      {grouped[key].map((t: any) => <TagChip key={t.id||t.normalized||t.name} t={t} />)}
                    </div>
                  </div>
                ))}
              </div>
            );
          }
          return (
            <div style={{...card,padding:16,marginBottom:20}}>
              {legend}
              <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                {tagLibItems.map((t:any)=><TagChip key={t.id||t.normalized||t.name} t={t} />)}
                {tagLibItems.length===0&&<span style={{fontSize:13,color:'#9ca3af'}}>No tags yet. Add some above.</span>}
              </div>
            </div>
          );
        })()}

        {/* Merge / rename */}
        <div style={{...card,padding:16}}>
          <div style={{fontSize:13,fontWeight:800,color:'#374151',marginBottom:8}}>Merge duplicates across posts</div>
          <p style={{fontSize:12,color:'#6b7280',margin:'0 0 10px'}}>Rewrites tag arrays on existing posts. e.g. <i>Ohuhu pastel, OHUHU Pastel</i> → <b>Ohuhu Pastel 48</b></p>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'flex-end'}}>
            <div><label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Field</label>
              <select value={tagMergeField} onChange={e=>setTagMergeField(e.target.value)} style={{padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                <option value="markers">Markers</option><option value="palettes">Palettes</option><option value="mediums">Mediums</option>
              </select></div>
            <div style={{flex:1,minWidth:180}}><label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Source (comma-separated)</label>
              <input value={tagFrom} onChange={e=>setTagFrom(e.target.value)} placeholder="Ohuhu pastel, OHUHU Pastel" style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} /></div>
            <div style={{flex:1,minWidth:140}}><label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Rename to</label>
              <input value={tagTo} onChange={e=>setTagTo(e.target.value)} placeholder="Ohuhu Pastel 48" style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box'}} /></div>
            <button onClick={mergeTags} style={{padding:'9px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>Merge</button>
          </div>
        </div>
        </>}
      </>}
    </div>
  );
}
// ─── Highlights & Events admin tab ───────────────────────────────────────────
const HL_TYPES = ['challenge','giveaway','announcement','partner','sponsored'] as const;
type HLType = typeof HL_TYPES[number];
const HL_STATUSES = ['draft','active','expired'] as const;

const EMPTY_HL = { title_th:'', title_en:'', type:'announcement' as HLType, cover_image:'', description_th:'', description_en:'', start_date:'', end_date:'', link_url:'', status:'draft' as string, sort_order:0, content_blocks:[] as any[], card_size:'md' as string, show_in_header:false as boolean };

function HighlightsTab({P,card,flash}:{P:string;card:any;flash:(m:string)=>void}) {
  const [items, setItems] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<any|null>(null);
  const [form, setForm] = React.useState<any>(EMPTY_HL);
  const [saving, setSaving] = React.useState(false);
  const [translating, setTranslating] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [blockUploading, setBlockUploading] = React.useState<number|null>(null);

  const load = () => { api.getAdminHighlights().then((d:any)=>{ setItems(d?.highlights||[]); setLoading(false); }).catch(()=>setLoading(false)); };
  React.useEffect(()=>{ load(); },[]);

  const openNew = () => { setEditing('new'); setForm({...EMPTY_HL, content_blocks:[]}); };
  const openEdit = (h:any) => { setEditing(h.id); setForm({ title_th:h.title_th||h.title||'', title_en:h.title_en||'', type:h.type||'announcement', cover_image:h.cover_image||'', description_th:h.description_th||h.description||'', description_en:h.description_en||'', start_date:h.start_date||'', end_date:h.end_date||'', link_url:h.link_url||'', status:h.status||'draft', sort_order:h.sort_order||0, content_blocks:Array.isArray(h.content_blocks)?h.content_blocks:[], card_size:h.card_size||'md', show_in_header:!!h.show_in_header }); };
  const cancel = () => { setEditing(null); };

  const translate = async () => {
    if (!editing || editing === 'new') return flash('⚠️ Save first, then auto-translate');
    setTranslating(true);
    const r = await (api as any).translateHighlight(editing).catch(() => null);
    setTranslating(false);
    if (!r || r.error) return flash('⚠️ Translation failed');
    setForm((f:any) => ({ ...f, title_en: r.title_en || f.title_en, description_en: r.description_en || f.description_en }));
    flash('✅ Translated! Review & save.');
  };

  const save = async () => {
    if (!String(form.title_th||'').trim()) return flash('⚠️ Thai title is required');
    setSaving(true);
    const r = editing==='new' ? await api.createHighlight(form) : await api.updateHighlight(editing, form);
    setSaving(false);
    if (r?.error) return flash('⚠️ '+r.error);
    flash(editing==='new'?'✓ Created':'✓ Saved'); setEditing(null); load();
  };

  const del = async (id:string) => {
    if (!confirm('Delete this highlight?')) return;
    const r = await api.deleteHighlight(id);
    if (r?.error) return flash('⚠️ '+r.error);
    flash('✓ Deleted'); load();
  };

  const uploadCover = async (e:React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    let r:any=null; try { r = await api.uploadFile(file,'community'); } catch {}
    setUploading(false);
    if (!r?.publicUrl) return flash('⚠️ Upload failed'+(r?.error?': '+r.error:''));
    setForm((f:any)=>({...f, cover_image:r.publicUrl}));
  };

  // Content blocks helpers
  const addTextBlock = () => setForm((f:any)=>({...f, content_blocks:[...f.content_blocks,{type:'text',value:''}]}));
  const addImageBlock = () => setForm((f:any)=>({...f, content_blocks:[...f.content_blocks,{type:'image',url:''}]}));
  const removeBlock = (i:number) => setForm((f:any)=>({...f, content_blocks:f.content_blocks.filter((_:any,idx:number)=>idx!==i)}));
  const updateBlock = (i:number, patch:any) => setForm((f:any)=>({...f, content_blocks:f.content_blocks.map((b:any,idx:number)=>idx===i?{...b,...patch}:b)}));
  const uploadBlockImg = async (e:React.ChangeEvent<HTMLInputElement>, i:number) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBlockUploading(i);
    let r:any=null; try { r = await api.uploadFile(file,'community'); } catch {}
    setBlockUploading(null);
    if (!r?.publicUrl) return flash('⚠️ Block image upload failed');
    updateBlock(i,{url:r.publicUrl});
  };

  const inp = (label:string, key:string, type='text', ph='') => (
    <div style={{marginBottom:12}}>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>{label}</label>
      <input type={type} value={form[key]||''} onChange={e=>setForm((f:any)=>({...f,[key]:e.target.value}))} placeholder={ph}
        style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box' as const}} />
    </div>
  );

  const statusColor = (s:string) => s==='active'?'#10b981':s==='expired'?'#94a3b8':'#f59e0b';

  if (loading) return <div style={{padding:32,textAlign:'center'}}>⏳</div>;

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
        <div>
          <h2 style={{fontSize:16,fontWeight:800,color:'#111827',margin:'0 0 3px'}}>✨ Highlights & Events</h2>
          <p style={{fontSize:12,color:'#6b7280',margin:0}}>Challenges, giveaways, announcements — max 3 active shown on Community page.</p>
        </div>
        <button onClick={openNew} style={{padding:'9px 18px',borderRadius:12,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:800}}>+ New</button>
      </div>

      {/* Form panel */}
      {editing && (
        <div style={{...card,padding:20,marginBottom:20,border:`2px solid ${P}30`}}>
          <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 16px'}}>{editing==='new'?'New Highlight':'Edit Highlight'}</h3>
          {inp('Title (TH) *', 'title_th', 'text', 'ชื่อกิจกรรม (ภาษาไทย)')}
          <div style={{marginBottom:12}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:4}}>
              <label style={{fontSize:12,fontWeight:700,color:'#374151'}}>Title (EN) <span style={{fontWeight:400,color:'#9ca3af'}}>— English</span></label>
              <button onClick={translate} disabled={translating||editing==='new'} style={{padding:'4px 11px',borderRadius:8,border:'none',background:translating?'#e5e7eb':'#0369a1',color:'white',cursor:translating||editing==='new'?'not-allowed':'pointer',fontSize:11,fontWeight:700}}>
                {translating?'Translating…':'✨ Auto-translate from Thai'}
              </button>
            </div>
            {editing==='new' && <p style={{fontSize:11,color:'#64748b',margin:'0 0 6px'}}>Save first, then auto-translate.</p>}
            <input type="text" value={form.title_en||''} onChange={e=>setForm((f:any)=>({...f,title_en:e.target.value}))} placeholder="e.g. June Coloring Challenge"
              style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box' as const}} />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Type</label>
              <select value={form.type} onChange={e=>setForm((f:any)=>({...f,type:e.target.value}))} style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                {HL_TYPES.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Status</label>
              <select value={form.status} onChange={e=>setForm((f:any)=>({...f,status:e.target.value}))} style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                {HL_STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
              </select>
            </div>
          </div>

          {/* Cover image */}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Cover Image <span style={{fontWeight:400,color:'#9ca3af'}}>(16:9 recommended, 1600×900px)</span></label>
            {form.cover_image && (
              <div style={{background:'#f8fafc',borderRadius:10,border:'1.5px solid #e5e7eb',marginBottom:8,overflow:'hidden'}}>
                <img src={form.cover_image} alt="" style={{width:'100%',objectFit:'contain',objectPosition:'center',display:'block',maxHeight:220}} />
              </div>
            )}
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <label style={{padding:'7px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151'}}>
                {uploading?'Uploading…':'📁 Upload Cover'}
                <input type="file" accept="image/*" onChange={uploadCover} style={{display:'none'}} />
              </label>
              {form.cover_image && <button onClick={()=>setForm((f:any)=>({...f,cover_image:''}))} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>✕ Remove</button>}
            </div>
          </div>

          {/* Short description — bilingual */}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Short Description (TH) <span style={{fontWeight:400,color:'#9ca3af'}}>(แสดงบนการ์ด)</span></label>
            <textarea value={form.description_th||''} onChange={e=>setForm((f:any)=>({...f,description_th:e.target.value}))} rows={2} maxLength={500} placeholder="คำอธิบายสั้น ๆ ภาษาไทย…"
              style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
          </div>
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Short Description (EN) <span style={{fontWeight:400,color:'#9ca3af'}}>(shown on card — auto-translated above)</span></label>
            <textarea value={form.description_en||''} onChange={e=>setForm((f:any)=>({...f,description_en:e.target.value}))} rows={2} maxLength={500} placeholder="Brief description shown on the card…"
              style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
          </div>

          {/* Content blocks */}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:8}}>Content Body <span style={{fontWeight:400,color:'#9ca3af'}}>(detail page — text + images)</span></label>
            {(form.content_blocks||[]).map((block:any,i:number)=>(
              <div key={i} style={{background:'#f8fafc',borderRadius:10,border:'1.5px solid #e5e7eb',padding:'10px 12px',marginBottom:8}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
                  <span style={{fontSize:11,fontWeight:700,color:'#6b7280'}}>{block.type==='text'?'📝 Text':'🖼 Image'} block {i+1}</span>
                  <button onClick={()=>removeBlock(i)} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>✕ Remove</button>
                </div>
                {block.type==='text' ? (
                  <textarea rows={4} value={block.value||''} onChange={e=>updateBlock(i,{value:e.target.value})} placeholder="Write your content here…"
                    style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
                ) : (
                  <div>
                    {block.url && (
                      <div style={{background:'white',borderRadius:8,border:'1.5px solid #e5e7eb',marginBottom:6,overflow:'hidden'}}>
                        <img src={block.url} alt="" style={{width:'100%',objectFit:'contain',objectPosition:'center',display:'block',maxHeight:160}} />
                      </div>
                    )}
                    <label style={{display:'inline-block',padding:'6px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',background:'white',cursor:blockUploading===i?'wait':'pointer',fontSize:12,fontWeight:700,color:'#374151'}}>
                      {blockUploading===i?'Uploading…':'📁 Upload Image'}
                      <input type="file" accept="image/*" onChange={e=>uploadBlockImg(e,i)} style={{display:'none'}} disabled={blockUploading!==null} />
                    </label>
                    {block.url && <button onClick={()=>updateBlock(i,{url:''})} style={{marginLeft:8,background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>✕</button>}
                  </div>
                )}
              </div>
            ))}
            <div style={{display:'flex',gap:8}}>
              <button onClick={addTextBlock} style={{padding:'6px 14px',borderRadius:8,border:`1.5px dashed ${P}60`,background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:P}}>+ Text Block</button>
              <button onClick={addImageBlock} style={{padding:'6px 14px',borderRadius:8,border:`1.5px dashed ${P}60`,background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:P}}>+ Image Block</button>
            </div>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            {inp('Start Date','start_date','date')}
            {inp('End Date','end_date','date')}
          </div>
          {inp('Link URL (optional)','link_url','url','https://')}
          {inp('Sort Order (lower = first)','sort_order','number','0')}

          {/* Card size picker */}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:8}}>Card Size (widget style)</label>
            <div style={{display:'flex',gap:8}}>
              {([['sm','Small','1×1',80],['md','Medium','1×2',140],['lg','Large','Full Width',200]] as const).map(([val,label,desc,w])=>(
                <div key={val} onClick={()=>setForm((f:any)=>({...f,card_size:val}))}
                  style={{flex:val==='lg'?2:1,border:`2px solid ${form.card_size===val?P:'#e5e7eb'}`,borderRadius:12,padding:'10px 12px',cursor:'pointer',background:form.card_size===val?P+'12':'white',transition:'all 0.15s',textAlign:'center' as const}}>
                  <div style={{width:'100%',height:val==='sm'?40:val==='md'?60:40,background:form.card_size===val?P+'30':'#f1f5f9',borderRadius:8,marginBottom:6,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:700,color:form.card_size===val?P:'#94a3b8'}}>
                    {desc}
                  </div>
                  <div style={{fontSize:11,fontWeight:800,color:form.card_size===val?P:'#374151'}}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Show in header widget toggle */}
          <div style={{marginBottom:16,padding:'12px 14px',borderRadius:12,border:`1.5px solid ${form.show_in_header?P+'50':'#e5e7eb'}`,background:form.show_in_header?P+'06':'#fafafa'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
              <div>
                <div style={{fontSize:13,fontWeight:800,color:'#1e293b'}}>📌 Show in "What's happening" widget</div>
                <div style={{fontSize:11.5,color:'#6b7280',marginTop:2}}>Pin to the Community page header (max 3 active items). Good for urgent announcements or active challenges.</div>
              </div>
              <button type="button" onClick={()=>setForm((f:any)=>({...f,show_in_header:!f.show_in_header}))}
                style={{flexShrink:0,padding:'7px 16px',borderRadius:20,border:'none',cursor:'pointer',fontSize:13,fontWeight:800,fontFamily:'inherit',background:form.show_in_header?P:'#e5e7eb',color:form.show_in_header?'white':'#6b7280',transition:'all 0.15s'}}>
                {form.show_in_header ? '✓ Yes' : 'No'}
              </button>
            </div>
          </div>

          <div style={{display:'flex',gap:8,marginTop:4}}>
            <button onClick={save} disabled={saving} style={{padding:'9px 22px',borderRadius:10,border:'none',background:P,color:'white',cursor:saving?'wait':'pointer',fontSize:13,fontWeight:800}}>{saving?'Saving…':'💾 Save'}</button>
            <button onClick={cancel} style={{padding:'9px 16px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:13,fontWeight:700,color:'#374151'}}>Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      {items.length===0 ? (
        <div style={{...card,padding:32,textAlign:'center',color:'#94a3b8'}}>
          <div style={{fontSize:36,marginBottom:8}}>✨</div>
          <div style={{fontWeight:700,color:'#374151',marginBottom:4}}>No highlights yet</div>
          <div style={{fontSize:13}}>Click "+ New" to create your first highlight or event.</div>
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {items.map((h:any)=>(
            <div key={h.id} style={{...card,padding:'12px 16px',display:'flex',gap:12,alignItems:'center'}}>
              {h.cover_image && <img src={h.cover_image} alt="" style={{width:60,height:44,objectFit:'cover',borderRadius:8,flexShrink:0}} />}
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:1}}>
                  <span style={{fontSize:13,fontWeight:800,color:'#1e293b',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{h.title_th||h.title}</span>
                  {h.title_en && <span style={{fontSize:10,fontWeight:700,color:'#0369a1',flexShrink:0}}>🇬🇧 EN ✓</span>}
                  {h.show_in_header && <span style={{fontSize:10,fontWeight:800,padding:'2px 7px',borderRadius:8,background:P+'18',color:P,flexShrink:0,whiteSpace:'nowrap'}}>📌 Header</span>}
                </div>
                <div style={{fontSize:11.5,color:'#94a3b8'}}>{h.type} {h.end_date?`· ends ${h.end_date}`:''}</div>
              </div>
              <span style={{fontSize:11,fontWeight:700,padding:'3px 9px',borderRadius:10,background:statusColor(h.status)+'20',color:statusColor(h.status),flexShrink:0}}>{h.status}</span>
              <button onClick={()=>openEdit(h)} style={{padding:'5px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151',flexShrink:0}}>Edit</button>
              <button onClick={()=>del(h.id)} style={{padding:'5px 10px',borderRadius:8,border:'1.5px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#dc2626',flexShrink:0}}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function btnS(bg:string,color:string){ return {padding:'4px 9px',borderRadius:8,border:'none',background:bg,color,cursor:'pointer',fontSize:11,fontWeight:700,fontFamily:'inherit' as const}; }

function AffiliateCodeRow({codeRow,onSave,onDelete}:{codeRow:any,onSave:(c:any,u:any)=>void,onDelete:(id:string)=>void}) {
  const [code, setCode] = useState(codeRow.code);
  const [discount, setDiscount] = useState(String(codeRow.discount_amount ?? 10));
  const dirty = code!==codeRow.code || Number(discount)!==Number(codeRow.discount_amount);
  return (
    <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',padding:'8px 0',borderBottom:'1px solid #f9fafb'}}>
      <input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={10} style={{padding:'6px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontWeight:700,textTransform:'uppercase',width:120,fontFamily:'inherit'}} />
      <span style={{fontSize:12,color:'#6b7280'}}>Discount ฿</span>
      <input value={discount} onChange={e=>setDiscount(e.target.value)} type="number" style={{padding:'6px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,width:70,fontFamily:'inherit'}} />
      <span style={{fontSize:12,color:'#6b7280'}}>Commission 6% per book</span>
      <button onClick={()=>onSave(codeRow,{active:!codeRow.active})} style={{padding:'5px 10px',borderRadius:8,border:'1px solid #e5e7eb',background:codeRow.active?'#d1fae5':'#f3f4f6',cursor:'pointer',fontSize:11,fontWeight:700,color:codeRow.active?'#065f46':'#6b7280'}}>{codeRow.active?'Active':'Inactive'}</button>
      {dirty&&<button onClick={()=>onSave(codeRow,{code:code.toUpperCase().trim(),discount_amount:Number(discount)})} style={{padding:'5px 12px',borderRadius:8,border:'none',background:P,color:'white',cursor:'pointer',fontSize:11,fontWeight:700}}>Save</button>}
      <button onClick={()=>onDelete(codeRow.id)} style={{padding:'5px 10px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:11,fontWeight:700,color:'#dc2626'}}>Delete</button>
    </div>
  );
}

// ── Affiliate monthly payout (admin) ─────────────────────────────────────────
function AffiliatePayoutSection({a, onChange}:{a:any, onChange:()=>void}) {
  const MON = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth()+1);
  const [year, setYear] = useState(now.getFullYear());
  const [paid, setPaid] = useState('');
  const [note, setNote] = useState('');
  const [proof, setProof] = useState('');
  const [status, setStatus] = useState('pending');
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);
  const years = Array.from({length:3},(_,i)=>now.getFullYear()-i);
  const thb=(n:number)=>`฿${Number(n||0).toLocaleString('th-TH')}`;

  // Calculated commission = delivered + physical orders, bucketed by DELIVERY month
  // (delivered_at; falls back to created_at for older orders without a stamp).
  const calculated = (a.orders||[]).filter((o:any)=>{
    if (o.status!=='delivered') return false;
    if (!((o.items||[]).some((i:any)=>(i.optionType||i.type)==='physical'))) return false;
    const d = new Date(o.delivered_at||o.created_at||0);
    return d.getMonth()+1===month && d.getFullYear()===year;
  }).reduce((s:number,o:any)=>s+Number(o.affiliate_commission_thb||0),0);

  const existing = (a.payouts||[]).find((py:any)=>py.month===month && py.year===year);

  useEffect(()=>{
    if (existing) { setPaid(String(existing.paid_amount??'')); setNote(existing.payout_note||''); setProof(existing.payout_proof_url||''); setStatus(existing.status||'pending'); }
    else { setPaid(String(calculated)); setNote(''); setProof(''); setStatus('pending'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[month,year,a.id]);

  const uploadProof = async (f:File) => {
    setUploading(true);
    const res = await api.uploadFile(f,'payouts');
    setUploading(false);
    if (res?.error) { setMsg('⚠️ '+res.error); return; }
    setProof(res.publicUrl||res.url||'');
  };

  const save = async () => {
    setMsg('');
    const body:any = {
      affiliate_user_id: a.id, month, year,
      calculated_commission: calculated,
      paid_amount: Number(paid)||0,
      status, payout_note: note||null, payout_proof_url: proof||null,
      paid_at: status==='paid' ? (existing?.paid_at || new Date().toISOString()) : null,
    };
    if (existing) body.id = existing.id;
    const res = await api.saveAffiliatePayout(body);
    if (res?.error) { setMsg('⚠️ '+res.error); return; }
    setMsg('✓ Saved.'); onChange(); setTimeout(()=>setMsg(''),3000);
  };
  const del = async (id:string) => {
    if (!confirm('Delete this payout record?')) return;
    const res = await api.deleteAffiliatePayout(id);
    if (res?.error) { setMsg('⚠️ '+res.error); return; }
    setMsg('✓ Deleted.'); onChange();
  };

  return (
    <div style={{background:'#fafafa',borderRadius:12,padding:14,marginBottom:12}}>
      <div style={{fontSize:12,fontWeight:800,color:'#374151',marginBottom:10}}>💸 Monthly Payout</div>
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:10}}>
        <select value={month} onChange={e=>setMonth(Number(e.target.value))} style={{padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>{MON.slice(1).map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}</select>
        <select value={year} onChange={e=>setYear(Number(e.target.value))} style={{padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>{years.map(y=><option key={y} value={y}>{y}</option>)}</select>
        <span style={{fontSize:13,color:'#374151'}}>Calculated: <b>{thb(calculated)}</b></span>
      </div>
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:10}}>
        <span style={{fontSize:12,color:'#6b7280'}}>Paid ฿</span>
        <input value={paid} onChange={e=>setPaid(e.target.value)} type="number" style={{padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,width:100,fontFamily:'inherit'}} />
        <select value={status} onChange={e=>setStatus(e.target.value)} style={{padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
          <option value="pending">Pending</option><option value="paid">Paid</option>
        </select>
        <label style={{padding:'7px 12px',borderRadius:8,border:`1px solid ${P}`,background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:P}}>
          {uploading?'Uploading…':(proof?'Replace proof':'Upload proof')}
          <input type="file" accept="image/*,.pdf" style={{display:'none'}} disabled={uploading} onChange={e=>{const f=e.target.files?.[0];if(f)uploadProof(f);e.target.value='';}} />
        </label>
        {proof&&<a href={proof} target="_blank" rel="noreferrer" style={{fontSize:12,color:P,fontWeight:700}}>view</a>}
      </div>
      <input value={note} onChange={e=>setNote(e.target.value)} placeholder="Payout note (optional)" style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',marginBottom:10,boxSizing:'border-box'}} />
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <button onClick={save} style={{padding:'8px 18px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700}}>{existing?'Update Payout':'Save Payout'}</button>
        {msg&&<span style={{fontSize:12,fontWeight:700,color:msg.startsWith('✓')?'#059669':'#dc2626'}}>{msg}</span>}
      </div>

      {(a.payouts||[]).length>0&&(
        <div style={{marginTop:12,overflow:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:560}}>
            <thead><tr style={{borderBottom:'1px solid #e5e7eb'}}>{['MONTH','CALC','PAID','STATUS','PAID DATE','PROOF',''].map((h,i)=><th key={i} style={{textAlign:'left',padding:'6px 10px',fontSize:10,color:'#9ca3af',fontWeight:700}}>{h}</th>)}</tr></thead>
            <tbody>{(a.payouts||[]).map((py:any)=>(
              <tr key={py.id} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'6px 10px',fontSize:12,fontWeight:700}}>{MON[py.month]} {py.year}</td>
                <td style={{padding:'6px 10px',fontSize:12}}>{thb(py.calculated_commission)}</td>
                <td style={{padding:'6px 10px',fontSize:12,fontWeight:800,color:'#059669'}}>{thb(py.paid_amount)}</td>
                <td style={{padding:'6px 10px',fontSize:11}}><Badge color={py.status==='paid'?'#065f46':'#92400e'} bg={py.status==='paid'?'#d1fae5':'#fef3c7'} text={py.status==='paid'?'Paid':'Pending'}/></td>
                <td style={{padding:'6px 10px',fontSize:11,color:'#9ca3af'}}>{py.paid_at?new Date(py.paid_at).toLocaleDateString():'—'}</td>
                <td style={{padding:'6px 10px'}}>{py.payout_proof_url?<a href={py.payout_proof_url} target="_blank" rel="noreferrer" style={{color:P,fontSize:11,fontWeight:700}}>View</a>:<span style={{color:'#9ca3af',fontSize:11}}>—</span>}</td>
                <td style={{padding:'6px 10px'}}><button onClick={()=>del(py.id)} style={{padding:'3px 8px',borderRadius:6,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:10,fontWeight:700,color:'#dc2626'}}>Del</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Theme text field — defined OUTSIDE component to prevent remount ──────────
// StableInput: keeps local state while typing, flushes to parent only on blur.
// This prevents the focus-loss bug caused by parent re-renders on every keystroke.
function TF({label,val,set,ph}:{label:string,val:string,set:(v:string)=>void,ph?:string}) {
  const [local, setLocal] = React.useState(val);
  // Sync from parent only when val changes from outside (e.g. preset applied)
  const prevVal = React.useRef(val);
  if (prevVal.current !== val && local === prevVal.current) {
    setLocal(val);
  }
  prevVal.current = val;
  return (
    <div style={{marginBottom:14}}>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>{label}</label>
      <input
        value={local}
        placeholder={ph}
        onChange={e=>setLocal(e.target.value)}
        onBlur={()=>set(local)}
        style={{width:'100%',padding:'10px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
        onFocus={e=>e.target.style.borderColor=P}
      />
    </div>
  );
}

// Product types for the "Others" shop section: add them or rename them.
function ProductTypesCard() {
  const P = '#f472b6';
  const [types, setTypes] = useState<any[]>([]);
  const [editId, setEditId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameTh, setNameTh] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const load = () => api.getProductTypes().then((d:any) => { if (Array.isArray(d)) setTypes(d); });
  useEffect(() => { load(); }, []);
  const clear = () => { setEditId(''); setNameEn(''); setNameTh(''); };
  const save = async () => {
    if (!nameEn.trim()) { setMsg('⚠️ English name required'); return; }
    setSaving(true); setMsg('');
    const res = await api.saveProductType({ name_en: nameEn, name_th: nameTh }, editId || undefined);
    setSaving(false);
    if (res.error) { setMsg('⚠️ ' + res.error); return; }
    clear(); setMsg('✓ Saved!'); load(); setTimeout(()=>setMsg(''),3000);
  };
  const field = { flex:1, minWidth:150, padding:'10px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', fontFamily:'inherit' };
  return (
    <div style={{background:'white',borderRadius:16,boxShadow:'0 2px 10px rgba(0,0,0,0.06)',padding:22,marginTop:24}}>
      <h2 style={{fontSize:18,fontWeight:900,color:'#111827',margin:'0 0 4px'}}>🎁 Product types for “Others” ({types.length})</h2>
      <p style={{fontSize:13,color:'#6b7280',margin:'0 0 14px'}}>Sticker, pin badge, postcard and so on. Choose one or more when you add an “Others” product.</p>
      {types.map(t=>(
        <div key={t.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,padding:'9px 0',borderBottom:'1px solid #f3f4f6'}}>
          <span style={{fontSize:14,fontWeight:700,color:'#111827'}}>{t.name_en} <span style={{fontWeight:500,color:'#6b7280'}}>/ {t.name_th}</span></span>
          <button onClick={()=>{setEditId(t.id);setNameEn(t.name_en);setNameTh(t.name_th);setMsg('');}} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600}}>Rename</button>
        </div>
      ))}
      <div style={{display:'flex',gap:10,flexWrap:'wrap' as const,marginTop:14}}>
        <input value={nameEn} onChange={e=>setNameEn(e.target.value)} placeholder="English name, e.g. Washi Tape" style={field} />
        <input value={nameTh} onChange={e=>setNameTh(e.target.value)} placeholder="ชื่อภาษาไทย" style={field} />
        <button onClick={save} disabled={saving} style={{padding:'10px 20px',borderRadius:10,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:'inherit'}}>{saving?'Saving...':editId?'Save name':'+ Add type'}</button>
        {editId&&<button onClick={clear} style={{padding:'10px 14px',borderRadius:10,border:'none',background:'#f3f4f6',cursor:'pointer',fontSize:13,fontWeight:600}}>Cancel</button>}
      </div>
      {msg&&<div style={{marginTop:10,fontSize:13,fontWeight:600,color:msg.startsWith('✓')?'#059669':'#dc2626'}}>{msg}</div>}
    </div>
  );
}

// ── Theme & CMS ─────────────────────────────────────────────────────────────
function CategoriesTab() {
  const P = '#f472b6';
  const card = { background:'white', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.06)' };
  const [cats, setCats] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [name, setName]     = useState('');
  const [slug, setSlug]     = useState('');
  const [icon, setIcon]     = useState('🎨');
  const [iconType, setIconType] = useState<'emoji'|'image'>('emoji');
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [msg, setMsg]       = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const tok = () => localStorage.getItem('fluffy_token') || '';
  const load = async () => {
    const r = await fetch('/api/categories', { headers:{ Authorization:`Bearer ${tok()}` } });
    const d = await r.json();
    setCats(Array.isArray(d) ? d : []);
  };
  useEffect(() => { load(); }, []);

  const startNew  = () => { setEditing({}); setName(''); setSlug(''); setIcon('🎨'); setIconType('emoji'); setActive(true); setSortOrder('0'); setMsg(''); };
  const startEdit = (ct:any) => { setEditing(ct); setName(ct.name); setSlug(ct.slug); setIcon(ct.icon||'🎨'); setIconType(ct.icon_type||'emoji'); setActive(ct.active); setSortOrder(String(ct.sort_order||0)); setMsg(''); };
  const cancel    = () => { setEditing(null); setMsg(''); };

  const uploadIcon = async (file: File) => {
    setUploading(true);
    const result = await api.uploadFile(file, 'categories');
    setUploading(false);
    if (result.error) { alert('Upload failed: ' + result.error); return; }
    setIcon(result.publicUrl);
    setIconType('image');
  };

  const save = async () => {
    if (!name.trim()) { setMsg('⚠️ Name required'); return; }
    setSaving(true); setMsg('');
    const body = { name:name.trim(), slug:slug.trim()||name.trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''), icon, icon_type:iconType, active, sort_order:parseInt(sortOrder)||0 };
    const url  = editing?.id ? `/api/categories?id=${editing.id}` : '/api/categories';
    const meth = editing?.id ? 'PUT' : 'POST';
    const res  = await fetch(url, { method:meth, headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok()}`}, body:JSON.stringify(body) }).then(r=>r.json());
    if (res.error) { setMsg('⚠️ ' + res.error); setSaving(false); return; }
    setMsg('✓ Saved!'); await load(); setTimeout(cancel, 1000); setSaving(false);
  };

  const del = async (id:string, n:string) => {
    if (!confirm(`Delete "${n}"?`)) return;
    await fetch(`/api/categories?id=${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` } });
    load();
  };

  const toggleActive = async (ct:any) => {
    await fetch(`/api/categories?id=${ct.id}`, { method:'PUT', headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok()}`}, body:JSON.stringify({ active:!ct.active }) });
    load();
  };

  const inp = (label:string, val:string, set:(v:string)=>void, ph='', type='text') => (
    <div style={{marginBottom:12}}>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>{label}</label>
      <input type={type} value={val} onChange={e=>set(e.target.value)} placeholder={ph}
        style={{width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
        onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
    </div>
  );

  if (editing !== null) return (
    <div style={{padding:28,maxWidth:520}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:900,color:'#111827',margin:0}}>{editing?.id ? 'Edit Category' : 'New Category'}</h1>
        <button onClick={cancel} style={{background:'#f3f4f6',border:'none',cursor:'pointer',padding:'8px 16px',borderRadius:10,fontSize:13,fontWeight:600}}>✕ Cancel</button>
      </div>
      <div style={{...card,padding:24}}>
        {inp('Category Name *', name, setName, 'Animals')}
        <div style={{display:'grid',gridTemplateColumns:'1fr 80px',gap:12}}>
          {inp('Slug', slug, setSlug, 'animals')}
          {inp('Sort Order', sortOrder, setSortOrder, '0', 'number')}
        </div>
        {/* Icon */}
        <div style={{marginBottom:12}}>
          <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Icon</label>
          <div style={{display:'flex',gap:8,marginBottom:8}}>
            <button type="button" onClick={()=>setIconType('emoji')} style={{padding:'7px 14px',borderRadius:8,border:`1.5px solid ${iconType==='emoji'?P:'#e5e7eb'}`,background:iconType==='emoji'?P+'10':'white',cursor:'pointer',fontSize:12,fontWeight:600,color:iconType==='emoji'?P:'#374151'}}>
              😀 Emoji
            </button>
            <button type="button" onClick={()=>setIconType('image')} style={{padding:'7px 14px',borderRadius:8,border:`1.5px solid ${iconType==='image'?P:'#e5e7eb'}`,background:iconType==='image'?P+'10':'white',cursor:'pointer',fontSize:12,fontWeight:600,color:iconType==='image'?P:'#374151'}}>
              🖼️ Image
            </button>
          </div>
          {iconType==='emoji'
            ? <input value={icon} onChange={e=>setIcon(e.target.value)} placeholder="🎨"
                style={{width:80,padding:'10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:24,textAlign:'center' as const,outline:'none'}} />
            : <div style={{display:'flex',gap:10,alignItems:'center'}}>
                {icon && iconType==='image' && <img src={icon} alt="" style={{width:48,height:48,borderRadius:8,objectFit:'cover',border:'1px solid #e5e7eb'}} />}
                <label style={{cursor:'pointer',padding:'8px 14px',borderRadius:8,border:`1.5px solid ${P}`,background:'#fdf2f8',color:P,fontSize:12,fontWeight:700}}>
                  {uploading?'⏳ Uploading...':'📤 Upload Image'}
                  <input type="file" accept="image/*" style={{display:'none'}} onChange={e=>{const f=e.target.files?.[0];if(f)uploadIcon(f);}} />
                </label>
              </div>
          }
        </div>
        <div style={{marginBottom:14,display:'flex',alignItems:'center',gap:8}}>
          <input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} id="cat-active" style={{width:15,height:15,accentColor:P}} />
          <label htmlFor="cat-active" style={{fontSize:13,fontWeight:700,color:'#374151',cursor:'pointer'}}>Active (visible on site)</label>
        </div>
        {/* Preview */}
        <div style={{background:'#f9fafb',borderRadius:12,padding:'12px 16px',marginBottom:14,display:'flex',alignItems:'center',gap:12}}>
          <div style={{fontSize:32}}>
            {iconType==='image'&&icon ? <img src={icon} alt="" style={{width:40,height:40,borderRadius:8,objectFit:'cover'}} /> : <span>{icon||'🎨'}</span>}
          </div>
          <div>
            <div style={{fontWeight:700,color:'#111827'}}>{name||'Category Name'}</div>
            <div style={{fontSize:11,color:'#9ca3af'}}>/categories/{slug||'slug'}</div>
          </div>
          <span style={{marginLeft:'auto',fontSize:11,fontWeight:700,background:active?'#d1fae5':'#f3f4f6',color:active?'#065f46':'#9ca3af',borderRadius:20,padding:'2px 10px'}}>{active?'Active':'Inactive'}</span>
        </div>
        {msg&&<div style={{marginBottom:10,fontSize:13,fontWeight:600,color:msg.startsWith('✓')?'#059669':'#dc2626'}}>{msg}</div>}
        <button onClick={save} disabled={saving} style={{padding:'11px 24px',background:saving?P+'88':P,color:'white',border:'none',cursor:'pointer',borderRadius:12,fontSize:14,fontWeight:700,fontFamily:'inherit'}}>
          {saving?'Saving...':'💾 Save Category'}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{padding:28}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:900,color:'#111827',margin:0}}>Categories ({cats.length})</h1>
        <button onClick={startNew} style={{background:P,color:'white',border:'none',cursor:'pointer',padding:'10px 20px',borderRadius:20,fontSize:14,fontWeight:700,fontFamily:'inherit',boxShadow:`0 4px 14px ${P}44`}}>+ Add Category</button>
      </div>
      <p style={{fontSize:13,color:'#6b7280',marginBottom:16}}>Themes for coloring books, used on the shop page and homepage. Add them here, then assign books to them.</p>
      <div style={{...card,overflow:'hidden'}}>
        {cats.length===0 ? (
          <div style={{textAlign:'center' as const,padding:'48px',color:'#9ca3af'}}>
            No categories yet. Click "+ Add Category" to create your first.<br/>
            <small style={{color:'#d97706'}}>Tip: Create categories matching your existing products (Animals, Kawaii, Fantasy, etc.)</small>
          </div>
        ) : (
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>
              {['Icon','Name','Slug','Order','Status',''].map(h=><th key={h} style={{textAlign:'left' as const,padding:'11px 14px',fontSize:11,color:'#9ca3af',fontWeight:700}}>{h}</th>)}
            </tr></thead>
            <tbody>{cats.map(ct=>(
              <tr key={ct.id} style={{borderBottom:'1px solid #f9fafb'}}
                onMouseEnter={e=>e.currentTarget.style.background='#fafafa'}
                onMouseLeave={e=>e.currentTarget.style.background='white'}>
                <td style={{padding:'10px 14px',fontSize:24}}>
                  {ct.icon_type==='image'&&ct.icon ? <img src={ct.icon} alt="" style={{width:32,height:32,borderRadius:6,objectFit:'cover'}} /> : <span>{ct.icon}</span>}
                </td>
                <td style={{padding:'10px 14px',fontWeight:700,color:'#111827',fontSize:14}}>{ct.name}</td>
                <td style={{padding:'10px 14px',fontSize:12,color:'#6b7280',fontFamily:'monospace'}}>{ct.slug}</td>
                <td style={{padding:'10px 14px',fontSize:13,color:'#374151'}}>{ct.sort_order}</td>
                <td style={{padding:'10px 14px'}}>
                  <button onClick={()=>toggleActive(ct)} style={{padding:'3px 10px',borderRadius:20,border:'none',cursor:'pointer',fontSize:11,fontWeight:700,background:ct.active?'#d1fae5':'#f3f4f6',color:ct.active?'#065f46':'#9ca3af'}}>
                    {ct.active?'✅ Active':'⬜ Inactive'}
                  </button>
                  {ct.show_on_homepage&&<span style={{fontSize:10,background:'#dbeafe',color:'#1d4ed8',borderRadius:20,padding:'2px 8px',fontWeight:700,marginLeft:4}}>🏠</span>}
                </td>
                <td style={{padding:'10px 14px',display:'flex',gap:6}}>
                  <button onClick={()=>startEdit(ct)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600}}>Edit</button>
                  <button onClick={()=>del(ct.id,ct.name)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:600,color:'#ef4444'}}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <ProductTypesCard />
    </div>
  );
}

// ── Rich Text Editor ─────────────────────────────────────────────────────────
function RichEditor({ value, onChange, onImageUpload }: { value: string; onChange: (v: string) => void; onImageUpload?: (file: File) => Promise<string | null> }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [imgUploading, setImgUploading] = React.useState(false);
  // Track whether we've done the initial population — don't fire onChange until user actually types
  const initialized = React.useRef(false);
  const lastHtml = React.useRef('');

  // Use layout effect so innerHTML is set synchronously before any browser events can fire
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    try { document.execCommand('styleWithCSS', false, 'false'); } catch {}
    ref.current.innerHTML = value || '';
    lastHtml.current = value || '';
    initialized.current = true;
  }, []); // only on mount — value is stable via key prop on parent

  const syncHtml = () => {
    if (!ref.current || !initialized.current) return;
    const html = ref.current.innerHTML;
    if (html !== lastHtml.current) { lastHtml.current = html; onChange(html); }
  };

  const exec = (cmd: string, val?: string) => {
    try { document.execCommand('styleWithCSS', false, 'false'); } catch {}
    document.execCommand(cmd, false, val);
    ref.current?.focus();
    setTimeout(syncHtml, 0);
  };

  const handleInput = () => {
    syncHtml();
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) exec('createLink', url);
  };

  const insertImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (onImageUpload) {
      setImgUploading(true);
      const url = await onImageUpload(file);
      setImgUploading(false);
      if (url) exec('insertHTML', `<img src="${url}" style="max-width:100%;border-radius:8px;margin:8px 0;" />`);
    }
    e.target.value = '';
  };

  const btnStyle = (active?: boolean) => ({
    padding: '4px 9px', borderRadius: 6, border: '1.5px solid #e5e7eb', background: active ? '#f3e8ff' : 'white',
    cursor: 'pointer', fontSize: 13, fontWeight: 700, color: active ? '#7c3aed' : '#374151', lineHeight: 1,
  });

  return (
    <div style={{ border: '1.5px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 4, padding: '6px 8px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' as const, alignItems: 'center' }}>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('bold')}} style={btnStyle()}><b>B</b></button>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('italic')}} style={btnStyle()}><i>I</i></button>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('underline')}} style={btnStyle()}><u>U</u></button>
        <div style={{ width: 1, background: '#e5e7eb', margin: '0 2px', alignSelf: 'stretch' }} />
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('formatBlock','<h2>')}} style={btnStyle()}>H2</button>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('formatBlock','<h3>')}} style={btnStyle()}>H3</button>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('formatBlock','<p>')}} style={btnStyle()}>¶</button>
        <div style={{ width: 1, background: '#e5e7eb', margin: '0 2px', alignSelf: 'stretch' }} />
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('insertUnorderedList')}} style={btnStyle()}>• List</button>
        <button type="button" onMouseDown={e=>{e.preventDefault();exec('insertOrderedList')}} style={btnStyle()}>1. List</button>
        <div style={{ width: 1, background: '#e5e7eb', margin: '0 2px', alignSelf: 'stretch' }} />
        <button type="button" onMouseDown={e=>{e.preventDefault();insertLink()}} style={btnStyle()}>🔗 Link</button>
        {onImageUpload && (
          <label style={{...btnStyle(), display:'inline-flex', alignItems:'center', gap:3}}>
            {imgUploading ? '⏳' : '🖼️ Image'}
            <input type="file" accept="image/*" onChange={insertImage} style={{display:'none'}} />
          </label>
        )}
      </div>
      {/* Editable area */}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onBlur={handleInput}
        style={{ minHeight: 220, padding: '12px 14px', fontSize: 14, lineHeight: 1.8, outline: 'none', fontFamily: 'inherit', color: '#1e293b' }}
      />
    </div>
  );
}

// ── Fluffy Journal Tab ────────────────────────────────────────────────────────
const JOURNAL_TYPES = ['tips','tools','favorites','journal'] as const;
const JOURNAL_TYPE_LABELS: Record<string,string> = { tips:'🎨 มุมระบายสี / Coloring Tips', tools:'🖍️ มุมอุปกรณ์ / Tools', favorites:'🩷 มุมโปรด / My Favorites', journal:'📔 เล่าให้ฟัง / Journal' };
const EMPTY_ARTICLE = { title_th:'', title_en:'', slug:'', excerpt_th:'', excerpt_en:'', article_type:'tips', cover_image:'', cover_crop:null as any, status:'draft', sort_order:0, external_link_url:'', external_link_label:'', external_link_label_en:'', content_blocks:[] as any[] };
const JOURNAL_BLOCK_TYPES = [
  { type:'text', label:'Text' },
  { type:'image', label:'Image' },
  { type:'imageText', label:'Image + Text' },
  { type:'quote', label:'Quote / Note' },
  { type:'cta', label:'CTA Button' },
] as const;
const JOURNAL_IMAGE_SIZES = ['small','medium','large','full'] as const;
const JOURNAL_IMAGE_ALIGNS = ['left','center','right'] as const;

const newJournalBlock = (type:string) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  type,
  heading_th:'',
  heading_en:'',
  text_th:'',
  text_en:'',
  image:'',
  size:'medium',
  align:'center',
  caption_th:'',
  caption_en:'',
  layout:'image-left',
  link_url:'',
  link_new_tab:true,
  button_label_th:'',
  button_label_en:'',
  button_style:'pink',
  note_th:'',
  note_en:'',
  image_url:'',
  image_alt_th:'',
  image_alt_en:'',
});

const plainFromHtml = (html:string) => String(html || '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/p>/gi, '\n\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .trim();

const recoverJournalBlocks = (article:any) => {
  if (Array.isArray(article.content_blocks) && article.content_blocks.length > 0) return article.content_blocks;
  const text_th = plainFromHtml(article.content_th || '');
  const text_en = plainFromHtml(article.content_en || '');
  if (!text_th && !text_en) return [];
  return [{ ...newJournalBlock('text'), id:`legacy-${article.id || Date.now()}`, text_th, text_en }];
};

const defaultJournalCoverCrop = (url:string) => ({
  imageUrl:url,
  focalPointX:0.5,
  focalPointY:0.5,
  zoom:1,
  useOriginal:false,
});

const normalizeJournalHtml = (html:string) => {
  if (!html || typeof window === 'undefined') return html || '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button').forEach(el => el.remove());
  doc.body.querySelectorAll('*').forEach(el => {
    const style = (el.getAttribute('style') || '').toLowerCase();
    const tag = el.tagName.toLowerCase();
    const wrap = (name:string) => {
      const wrapper = doc.createElement(name);
      while (el.firstChild) wrapper.appendChild(el.firstChild);
      el.appendChild(wrapper);
    };
    if (style.includes('font-weight') && /(bold|700|800|900)/.test(style)) wrap('strong');
    if (style.includes('font-style') && style.includes('italic')) wrap('em');
    if (style.includes('text-decoration') && style.includes('underline')) wrap('u');
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      const value = attr.value || '';
      if (name.startsWith('on') || name === 'style') el.removeAttribute(attr.name);
      if ((name === 'href' || name === 'src') && !/^(https?:|mailto:|tel:|\/|#)/i.test(value)) el.removeAttribute(attr.name);
    });
    if (tag === 'a') {
      el.setAttribute('rel', 'noopener noreferrer');
      if (!el.getAttribute('target')) el.setAttribute('target', '_blank');
    }
  });
  return doc.body.innerHTML;
};

const normalizeJournalBlocksForSave = (blocks:any[]) => (Array.isArray(blocks) ? blocks : []).map(block => {
  const next = { ...(block || {}) };
  if (next.type === 'text' || next.type === 'imageText') {
    next.text_th = normalizeJournalHtml(next.text_th || '');
    next.text_en = normalizeJournalHtml(next.text_en || '');
  }
  return next;
});

function JournalTab() {
  const [items, setItems] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<string|null>(null);
  const [form, setForm] = React.useState<any>({...EMPTY_ARTICLE});
  const [saving, setSaving] = React.useState(false);
  const [translating, setTranslating] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [flash, setFlash] = React.useState('');
  const showFlash = (m:string) => { setFlash(m); setTimeout(()=>setFlash(''),3000); };

  const load = () => {
    api.getAdminJournalArticles().then((d:any)=>{
      if (d?.error) {
        setItems([]);
        showFlash('⚠️ '+d.error);
      } else {
        setItems(Array.isArray(d)?d:[]);
      }
      setLoading(false);
    }).catch(()=>setLoading(false));
  };
  React.useEffect(()=>{ load(); },[]);

  const openNew = () => { setEditing('new'); setForm({...EMPTY_ARTICLE}); };
  const openEdit = (a:any) => {
    setEditing(a.id);
    setForm({
      title_th:a.title_th||'',
      title_en:a.title_en||'',
      slug:a.slug||'',
      excerpt_th:a.excerpt_th||'',
      excerpt_en:a.excerpt_en||'',
      article_type:a.article_type||'tips',
      cover_image:a.cover_image||'',
      cover_crop:a.cover_crop||null,
      status:a.status||'draft',
      sort_order:a.sort_order||0,
      external_link_url:a.external_link_url||'',
      external_link_label:a.external_link_label||'',
      external_link_label_en:a.external_link_label_en||'',
      content_blocks:recoverJournalBlocks(a),
    });
  };
  const cancel = () => setEditing(null);

  const save = async () => {
    if (!form.title_th.trim()) return showFlash('⚠️ Thai title is required');
    if (!localStorage.getItem('fluffy_token')) return showFlash('⚠️ Not authenticated. Please log in again.');
    setSaving(true);
    const payload = {...form, content_blocks:normalizeJournalBlocksForSave(form.content_blocks)};
    const r = editing==='new' ? await api.createJournalArticle(payload) : await api.updateJournalArticle(editing!, payload);
    setSaving(false);
    if (r?.error) return showFlash('⚠️ '+r.error);
    showFlash(editing==='new'?'✓ Article created':'✓ Saved');
    setEditing(null); load();
  };

  const del = async (id:string) => {
    if (!confirm('Delete this article?')) return;
    const r = await api.deleteJournalArticle(id);
    if (r?.error) return showFlash('⚠️ '+r.error);
    showFlash('✓ Deleted'); load();
  };

  const translate = async () => {
    if (!editing || editing==='new') return showFlash('⚠️ Save the article first, then translate');
    setTranslating(true);
    const r = await api.translateJournalArticle(editing).catch(()=>null);
    setTranslating(false);
    if (!r || r.error) return showFlash('⚠️ Translation failed');
    setForm((f:any)=>({...f, title_en:r.title_en||f.title_en, excerpt_en:r.excerpt_en||f.excerpt_en, external_link_label_en:r.external_link_label_en||f.external_link_label_en, content_blocks:Array.isArray(r.content_blocks)?r.content_blocks:f.content_blocks}));
    showFlash('✓ English translation generated');
  };

  const uploadImg = async (e:React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    let r:any=null; try { r = await api.uploadFile(file,'community'); } catch {}
    setUploading(false);
    if (!r?.publicUrl) return showFlash('⚠️ '+(r?.error || 'Upload failed'));
    setForm((f:any)=>({...f, cover_image:r.publicUrl, cover_crop:defaultJournalCoverCrop(r.publicUrl)}));
  };

  const uploadContentImg = async (file: File): Promise<string | null> => {
    let r:any=null; try { r = await api.uploadFile(file,'community'); } catch {}
    if (!r?.publicUrl) { showFlash('⚠️ '+(r?.error || 'Image upload failed')); return null; }
    return r.publicUrl;
  };

  const blocks = Array.isArray(form.content_blocks) ? form.content_blocks : [];
  const setBlocks = (next:any[]) => setForm((f:any)=>({...f,content_blocks:next}));
  const addBlock = (type:string) => setBlocks([...blocks, newJournalBlock(type)]);
  const updateBlock = (idx:number, patch:any) => setBlocks(blocks.map((b:any,i:number)=>i===idx?{...b,...patch}:b));
  const removeBlock = (idx:number) => setBlocks(blocks.filter((_:any,i:number)=>i!==idx));
  const moveBlock = (idx:number, dir:-1|1) => {
    const next = [...blocks];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setBlocks(next);
  };
  const uploadBlockImage = async (idx:number, e:React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const url = await uploadContentImg(file);
    if (url) updateBlock(idx, { image:url });
  };

  const inp = (label:string, key:string, type='text', rows=0) => (
    <div style={{marginBottom:12}}>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>{label}</label>
      {rows>0
        ? <textarea rows={rows} value={form[key]||''} onChange={e=>setForm((f:any)=>({...f,[key]:e.target.value}))}
            style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
        : <input type={type} value={form[key]||''} onChange={e=>setForm((f:any)=>({...f,[key]:e.target.value}))}
            style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box' as const}} />
      }
    </div>
  );

  const blockTextInput = (idx:number, block:any, key:string, label:string, rows=0) => (
    <div style={{marginBottom:10}}>
      <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>{label}</label>
      {rows > 0
        ? <textarea rows={rows} value={block[key]||''} onChange={e=>updateBlock(idx,{[key]:e.target.value})}
            style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
        : <input value={block[key]||''} onChange={e=>updateBlock(idx,{[key]:e.target.value})}
            style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit',boxSizing:'border-box' as const}} />
      }
    </div>
  );

  const blockRichInput = (idx:number, block:any, key:string, label:string) => (
    <div style={{marginBottom:10}}>
      <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>{label}</label>
      <RichEditor key={`${block.id || idx}-${key}`} value={block[key]||''} onChange={v=>updateBlock(idx,{[key]:v})} />
    </div>
  );

  const blockLinkControls = (idx:number, block:any) => (
    <div style={{background:'#f8fafc',borderRadius:10,padding:12,marginTop:10}}>
      {blockTextInput(idx, block, 'link_url', 'Link URL')}
      <label style={{display:'flex',alignItems:'center',gap:8,fontSize:12,fontWeight:700,color:'#64748b',marginBottom:10}}>
        <input type="checkbox" checked={block.link_new_tab !== false} onChange={e=>updateBlock(idx,{link_new_tab:e.target.checked})} />
        Open in new tab
      </label>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        {blockTextInput(idx, block, 'button_label_th', 'Button label (TH)')}
        {blockTextInput(idx, block, 'button_label_en', 'Button label (EN)')}
      </div>
    </div>
  );

  const renderCtaEditor = (block:any, idx:number) => (
    <div style={{background:'#fff7fb',borderRadius:10,padding:12}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        {blockTextInput(idx, block, 'button_label_th', 'Button text (TH)')}
        {blockTextInput(idx, block, 'button_label_en', 'Button text (EN)')}
      </div>
      {blockTextInput(idx, block, 'link_url', 'URL')}
      <div style={{background:'#fff',border:'1.5px solid #fce7f3',borderRadius:10,padding:10,marginBottom:10}}>
        {block.image_url && <img src={block.image_url} alt="" style={{width:88,height:88,objectFit:'cover',borderRadius:10,display:'block',marginBottom:8}} />}
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap' as const,marginBottom:10}}>
          <label style={{padding:'7px 12px',borderRadius:9,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151'}}>
            📁 Upload CTA image
            <input type="file" accept="image/*" onChange={async e=>{ const file=e.target.files?.[0]; e.target.value=''; if (!file) return; const url=await uploadContentImg(file); if (url) updateBlock(idx,{image_url:url}); }} style={{display:'none'}} />
          </label>
          {block.image_url && <button onClick={()=>updateBlock(idx,{image_url:''})} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>Remove image</button>}
        </div>
        {blockTextInput(idx, block, 'image_url', 'Image URL')}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
          {blockTextInput(idx, block, 'image_alt_th', 'Image alt (TH)')}
          {blockTextInput(idx, block, 'image_alt_en', 'Image alt (EN)')}
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        <div>
          <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Button style</label>
          <select value={block.button_style||'pink'} onChange={e=>updateBlock(idx,{button_style:e.target.value})} style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit'}}>
            <option value="pink">Pink</option>
            <option value="outline">Outline</option>
          </select>
        </div>
        <label style={{display:'flex',alignItems:'center',gap:8,fontSize:12,fontWeight:700,color:'#64748b',paddingTop:22}}>
          <input type="checkbox" checked={block.link_new_tab !== false} onChange={e=>updateBlock(idx,{link_new_tab:e.target.checked})} />
          Open in new tab
        </label>
      </div>
      {blockTextInput(idx, block, 'note_th', 'Optional note (TH)', 3)}
      {blockTextInput(idx, block, 'note_en', 'Optional note (EN)', 3)}
    </div>
  );

  const coverCrop = form.cover_crop || (form.cover_image ? defaultJournalCoverCrop(form.cover_image) : null);
  const updateCoverCrop = (patch:any) => setForm((f:any)=>({...f,cover_crop:{...(f.cover_crop || defaultJournalCoverCrop(f.cover_image)),...patch}}));

  const renderBlockEditor = (block:any, idx:number) => {
    const isText = block.type === 'text' || block.type === 'quote' || block.type === 'imageText';
    const isImage = block.type === 'image' || block.type === 'imageText';
    return (
      <div key={block.id || idx} style={{background:'white',border:'1.5px solid #e5e7eb',borderRadius:12,padding:14,marginBottom:10}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:12}}>
          <div style={{fontSize:12,fontWeight:900,color:'#374151'}}>Block {idx+1}: {JOURNAL_BLOCK_TYPES.find(x=>x.type===block.type)?.label || block.type}</div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap' as const}}>
            <button onClick={()=>moveBlock(idx,-1)} disabled={idx===0} style={{padding:'4px 8px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:idx===0?'not-allowed':'pointer',fontSize:11}}>↑</button>
            <button onClick={()=>moveBlock(idx,1)} disabled={idx===blocks.length-1} style={{padding:'4px 8px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:idx===blocks.length-1?'not-allowed':'pointer',fontSize:11}}>↓</button>
            <button onClick={()=>removeBlock(idx)} style={{padding:'4px 8px',borderRadius:8,border:'none',background:'#fee2e2',color:'#dc2626',cursor:'pointer',fontSize:11,fontWeight:700}}>Remove</button>
          </div>
        </div>

        {block.type === 'cta' && renderCtaEditor(block, idx)}

        {block.type === 'imageText' && (
          <div style={{marginBottom:10}}>
            <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Layout</label>
            <select value={block.layout||'image-left'} onChange={e=>updateBlock(idx,{layout:e.target.value})} style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit'}}>
              <option value="image-left">Image left / text right</option>
              <option value="text-left">Text left / image right</option>
            </select>
          </div>
        )}

        {isImage && (
          <div style={{background:'#f8fafc',borderRadius:10,padding:12,marginBottom:10}}>
            {block.image && <img src={block.image} alt="" style={{width:'100%',maxWidth:260,height:150,objectFit:'cover',borderRadius:10,display:'block',marginBottom:8}} />}
            <div style={{display:'flex',gap:8,flexWrap:'wrap' as const,alignItems:'center',marginBottom:10}}>
              <label style={{padding:'7px 12px',borderRadius:9,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151'}}>
                📁 Upload image
                <input type="file" accept="image/*" onChange={e=>uploadBlockImage(idx,e)} style={{display:'none'}} />
              </label>
              {block.image && <button onClick={()=>updateBlock(idx,{image:''})} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>Remove image</button>}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              <div>
                <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Image size</label>
                <select value={block.size||'medium'} onChange={e=>updateBlock(idx,{size:e.target.value})} style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit'}}>
                  {JOURNAL_IMAGE_SIZES.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Alignment</label>
                <select value={block.align||'center'} onChange={e=>updateBlock(idx,{align:e.target.value})} style={{width:'100%',padding:'8px 10px',borderRadius:9,border:'1.5px solid #e5e7eb',fontSize:12.5,fontFamily:'inherit'}}>
                  {JOURNAL_IMAGE_ALIGNS.map(a=><option key={a} value={a}>{a[0].toUpperCase()+a.slice(1)}</option>)}
                </select>
              </div>
            </div>
            {blockTextInput(idx, block, 'caption_th', 'Caption (TH)', 2)}
            {blockTextInput(idx, block, 'caption_en', 'Caption (EN)', 2)}
            {blockLinkControls(idx, block)}
          </div>
        )}

        {isText && (
          <div style={{background:block.type==='quote'?'#fffbeb':'#fdf9ff',borderRadius:10,padding:12}}>
            {blockTextInput(idx, block, 'heading_th', 'Heading (TH)')}
            {blockTextInput(idx, block, 'heading_en', 'Heading (EN)')}
            {block.type === 'quote' ? (
              <>
                {blockTextInput(idx, block, 'text_th', 'Text (TH)', 5)}
                {blockTextInput(idx, block, 'text_en', 'Text (EN)', 5)}
              </>
            ) : (
              <>
                {blockRichInput(idx, block, 'text_th', 'Body (TH)')}
                {blockRichInput(idx, block, 'text_en', 'Body (EN)')}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  if (loading) return <div style={{padding:32,textAlign:'center'}}>⏳</div>;

  return (
    <div>
      {flash && <div style={{background:flash.startsWith('⚠️')?'#fef2f2':'#f0fdf4',border:`1px solid ${flash.startsWith('⚠️')?'#fca5a5':'#86efac'}`,borderRadius:10,padding:'10px 16px',marginBottom:16,fontSize:13,fontWeight:600,color:flash.startsWith('⚠️')?'#dc2626':'#16a34a'}}>{flash}</div>}

      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
        <div>
          <h2 style={{fontSize:16,fontWeight:800,color:'#111827',margin:'0 0 3px'}}>📝 Fluffy Journal</h2>
          <p style={{fontSize:12,color:'#6b7280',margin:0}}>Write cozy journal articles in Thai — auto-translate to English.</p>
        </div>
        <button onClick={openNew} style={{padding:'9px 18px',borderRadius:12,border:'none',background:P,color:'white',cursor:'pointer',fontSize:13,fontWeight:800}}>+ New Article</button>
      </div>

      {/* Form panel */}
      {editing && (
        <div style={{background:'white',borderRadius:16,padding:20,marginBottom:20,border:`2px solid ${P}30`,boxShadow:'0 1px 8px rgba(0,0,0,0.06)'}}>
          <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 16px'}}>{editing==='new'?'New Article':'Edit Article'}</h3>

          {/* Cover image */}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Cover Image</label>
            {form.cover_image && (
              <div style={{background:'#f8fafc',border:'1.5px solid #e5e7eb',borderRadius:12,padding:12,marginBottom:8}}>
                <div style={{width:'100%',maxWidth:280,aspectRatio:'1/1',overflow:'hidden',borderRadius:10,background:'#fff',marginBottom:10}}>
                  <img src={form.cover_image} alt="" style={{
                    width:'100%',
                    height:'100%',
                    objectFit:coverCrop?.useOriginal?'contain':'cover',
                    objectPosition:`${((coverCrop?.focalPointX ?? 0.5) * 100).toFixed(0)}% ${((coverCrop?.focalPointY ?? 0.5) * 100).toFixed(0)}%`,
                    transform:coverCrop?.useOriginal?'none':`scale(${coverCrop?.zoom || 1})`,
                    display:'block',
                  }} />
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Horizontal position</label>
                    <input type="range" min="0" max="1" step="0.01" value={coverCrop?.focalPointX ?? 0.5} onChange={e=>updateCoverCrop({focalPointX:parseFloat(e.target.value),useOriginal:false})} style={{width:'100%'}} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:800,color:'#64748b',marginBottom:4}}>Vertical position</label>
                    <input type="range" min="0" max="1" step="0.01" value={coverCrop?.focalPointY ?? 0.5} onChange={e=>updateCoverCrop({focalPointY:parseFloat(e.target.value),useOriginal:false})} style={{width:'100%'}} />
                  </div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap' as const}}>
                  <label style={{fontSize:11,fontWeight:800,color:'#64748b'}}>Zoom</label>
                  <input type="range" min="1" max="2.4" step="0.05" value={coverCrop?.zoom || 1} onChange={e=>updateCoverCrop({zoom:parseFloat(e.target.value),useOriginal:false})} style={{width:180}} />
                  <button onClick={()=>updateCoverCrop({zoom:1,focalPointX:0.5,focalPointY:0.5,useOriginal:true})} style={{padding:'6px 10px',borderRadius:8,border:'1px solid #e5e7eb',background:coverCrop?.useOriginal?'#f0fdf4':'white',color:coverCrop?.useOriginal?'#16a34a':'#374151',cursor:'pointer',fontSize:11.5,fontWeight:800}}>Use original image</button>
                  <button onClick={()=>updateCoverCrop({zoom:1,focalPointX:0.5,focalPointY:0.5,useOriginal:false})} style={{padding:'6px 10px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',color:'#374151',cursor:'pointer',fontSize:11.5,fontWeight:800}}>Reset crop</button>
                </div>
              </div>
            )}
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <label style={{padding:'7px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,color:'#374151'}}>
                {uploading?'Uploading…':'📁 Upload Image'}
                <input type="file" accept="image/*" onChange={uploadImg} style={{display:'none'}} />
              </label>
              {form.cover_image && <button onClick={()=>setForm((f:any)=>({...f,cover_image:'',cover_crop:null}))} style={{background:'none',border:'none',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>✕ Remove</button>}
            </div>
          </div>

          {/* Type + Status */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 80px',gap:12,marginBottom:12}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Type</label>
              <select value={form.article_type} onChange={e=>setForm((f:any)=>({...f,article_type:e.target.value}))} style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                {JOURNAL_TYPES.map(t=><option key={t} value={t}>{JOURNAL_TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Status</label>
              <select value={form.status} onChange={e=>setForm((f:any)=>({...f,status:e.target.value}))} style={{width:'100%',padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit'}}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Order</label>
              <input type="number" value={form.sort_order||0} onChange={e=>setForm((f:any)=>({...f,sort_order:parseInt(e.target.value)||0}))} style={{width:'100%',padding:'9px 10px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',boxSizing:'border-box' as const}} />
            </div>
          </div>

          {/* Thai fields */}
          <div style={{background:'#fdf9ff',borderRadius:12,padding:'14px 16px',marginBottom:12,border:'1.5px solid #f3e8ff'}}>
            <div style={{fontSize:12,fontWeight:800,color:'#7c3aed',marginBottom:10}}>🇹🇭 Thai (source of truth)</div>
            {inp('Title (TH) *','title_th')}
            {inp('Slug','slug')}
            {inp('Excerpt (TH)','excerpt_th','text',2)}
          </div>

          {/* English fields + translate button */}
          <div style={{background:'#f0f9ff',borderRadius:12,padding:'14px 16px',marginBottom:16,border:'1.5px solid #bae6fd'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
              <div style={{fontSize:12,fontWeight:800,color:'#0369a1'}}>🇬🇧 English (auto-generated)</div>
              <button onClick={translate} disabled={translating||editing==='new'} style={{padding:'5px 12px',borderRadius:8,border:'none',background:translating?'#e5e7eb':'#0369a1',color:'white',cursor:translating||editing==='new'?'not-allowed':'pointer',fontSize:11,fontWeight:700}}>
                {translating?'Translating…':'✨ Auto-translate from Thai'}
              </button>
            </div>
            {editing==='new' && <p style={{fontSize:11,color:'#64748b',margin:'0 0 10px'}}>Save the article first, then auto-translate.</p>}
            {inp('Title (EN)','title_en')}
            {inp('Excerpt (EN)','excerpt_en','text',2)}
          </div>

          {/* Flexible content blocks */}
          <div style={{background:'#f8fafc',borderRadius:12,padding:'14px 16px',marginBottom:16,border:'1.5px solid #e2e8f0'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:12,flexWrap:'wrap' as const}}>
              <div>
                <div style={{fontSize:12,fontWeight:900,color:'#334155'}}>Story content blocks</div>
                <div style={{fontSize:11,color:'#94a3b8',marginTop:2}}>Use these for article layouts, image sizes, captions and A+ style sections.</div>
              </div>
              <div style={{display:'flex',gap:6,flexWrap:'wrap' as const}}>
                {JOURNAL_BLOCK_TYPES.map(b=>(
                  <button key={b.type} onClick={()=>addBlock(b.type)} style={{padding:'6px 10px',borderRadius:9,border:`1.5px solid ${P}25`,background:'white',color:P,cursor:'pointer',fontSize:11.5,fontWeight:800}}>
                    + {b.label}
                  </button>
                ))}
              </div>
            </div>
            {blocks.length === 0 ? (
              <div style={{textAlign:'center',padding:'22px 12px',fontSize:12.5,color:'#94a3b8',border:'1.5px dashed #cbd5e1',borderRadius:10}}>
                No blocks yet. Legacy rich content will render until blocks are added.
              </div>
            ) : blocks.map((block:any, idx:number)=>renderBlockEditor(block, idx))}
          </div>

          <div style={{display:'flex',gap:8}}>
            <button onClick={save} disabled={saving} style={{padding:'9px 22px',borderRadius:10,border:'none',background:P,color:'white',cursor:saving?'wait':'pointer',fontSize:13,fontWeight:800}}>{saving?'Saving…':'💾 Save'}</button>
            <button onClick={cancel} style={{padding:'9px 16px',borderRadius:10,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:13,fontWeight:700,color:'#374151'}}>Cancel</button>
          </div>
        </div>
      )}

      {/* Articles list */}
      {items.length === 0 && !editing ? (
        <div style={{textAlign:'center',padding:'60px 24px',color:'#94a3b8'}}>
          <div style={{fontSize:48,marginBottom:12}}>📝</div>
          <div style={{fontWeight:700,fontSize:15,color:'#374151',marginBottom:6}}>No journal articles yet</div>
          <div style={{fontSize:13}}>Click "+ New Article" to write your first cozy story.</div>
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column' as const,gap:10}}>
          {items.map(a=>(
            <div key={a.id} style={{background:'white',borderRadius:14,padding:'14px 16px',display:'flex',gap:14,alignItems:'center',border:'1.5px solid #f3f4f6',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
              {a.cover_image && <img src={a.cover_image} alt="" style={{width:52,height:52,objectFit:'cover',borderRadius:8,flexShrink:0}} />}
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:800,fontSize:14,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' as const}}>{a.title_th}</div>
                <div style={{fontSize:11,color:'#6b7280',marginTop:2}}>
                  {JOURNAL_TYPE_LABELS[a.article_type] || a.article_type}
                  {a.title_en && <span style={{marginLeft:8,color:'#0369a1'}}>🇬🇧 EN ✓</span>}
                </div>
              </div>
              <span style={{fontSize:11,fontWeight:700,padding:'3px 9px',borderRadius:8,background:a.status==='published'?'#dcfce7':'#fef3c7',color:a.status==='published'?'#16a34a':'#d97706',flexShrink:0}}>{a.status}</span>
              <button onClick={()=>openEdit(a)} style={{padding:'6px 12px',borderRadius:8,border:'1.5px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:700,flexShrink:0}}>Edit</button>
              <button onClick={()=>del(a.id)} style={{padding:'6px 10px',borderRadius:8,border:'none',background:'#fee2e2',cursor:'pointer',fontSize:12,fontWeight:700,color:'#dc2626',flexShrink:0}}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PagesCMSTab() {
  const P = '#f472b6'; // module-level primary color constant
  const card = { background:'white', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.06)' };
  const [pgs, setPgs] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [status, setStatus] = useState('draft');
  const [excerpt, setExcerpt] = useState('');
  const [showOnHomepage, setShowOnHomepage] = useState(false);
  const [sortOrder, setSortOrder] = useState('0');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadErr, setLoadErr] = useState('');

  const tok = () => localStorage.getItem('fluffy_token') || '';
  const load = async () => {
    setLoadErr('');
    try {
      const r = await fetch('/api/pages', { headers:{ Authorization:`Bearer ${tok()}` } });
      const d = await r.json();
      if (d.error) { setLoadErr('API error: ' + d.error); return; }
      if (!Array.isArray(d)) { setLoadErr('Unexpected response: ' + JSON.stringify(d).slice(0,100)); return; }
      setPgs(d);
    } catch(e:any) { setLoadErr('Fetch failed: ' + e.message); }
  };
  useEffect(() => { load(); }, []);

  const startNew  = () => { setEditing({}); setTitle(''); setSlug(''); setContent(''); setImageUrl(''); setStatus('draft'); setExcerpt(''); setShowOnHomepage(false); setSortOrder('0'); setMsg(''); };
  const startEdit = (p:any) => { setEditing(p); setTitle(p.title); setSlug(p.slug); setContent(p.content||''); setImageUrl(p.image_url||''); setStatus(p.status); setExcerpt(p.excerpt||''); setShowOnHomepage(p.show_on_homepage||false); setSortOrder(String(p.sort_order||0)); setMsg(''); };
  const cancel    = () => { setEditing(null); setMsg(''); };

  const save = async () => {
    if (!title.trim() || !slug.trim()) { setMsg('⚠️ Title and slug required'); return; }
    setSaving(true); setMsg('');
    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-');
    const body = { title:title.trim(), slug:cleanSlug, content, excerpt:excerpt.trim()||null, image_url:imageUrl||null, status, show_on_homepage:showOnHomepage, sort_order:parseInt(sortOrder)||0 };
    const url  = editing?.id ? `/api/pages?id=${editing.id}` : '/api/pages';
    const meth = editing?.id ? 'PUT' : 'POST';
    let result: any;
    try {
      const r = await fetch(url, { method:meth, headers:{'Content-Type':'application/json', Authorization:`Bearer ${tok()}`}, body:JSON.stringify(body) });
      result = await r.json();
    } catch(e:any) { setMsg('⚠️ Network error: ' + e.message); setSaving(false); return; }
    if (result.error) { setMsg('⚠️ ' + result.error + (result.hint ? ' — ' + result.hint : '')); setSaving(false); return; }
    // Update editing state with saved data so form reflects DB state
    setEditing(result);
    setSlug(result.slug); // slug may have been cleaned by API
    setMsg('✓ Saved successfully!');
    await load(); // refresh list in background
    setSaving(false);
  };

  const del = async (id:string, t:string) => {
    if (!confirm(`Delete "${t}"?`)) return;
    await fetch(`/api/pages?id=${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` } });
    load();
  };

  const toggle = async (p:any) => {
    const s = p.status==='published' ? 'draft' : 'published';
    await fetch(`/api/pages?id=${p.id}`, { method:'PUT', headers:{'Content-Type':'application/json', Authorization:`Bearer ${tok()}`}, body:JSON.stringify({status:s}) });
    load();
  };

  const F = (label:string, val:string, set:(v:string)=>void, ph='', area=false) => (
    <div style={{marginBottom:12}}>
      <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>{label}</label>
      {area
        ? <textarea value={val} onChange={e=>set(e.target.value)} placeholder={ph} rows={12}
            style={{width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}}
            onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
        : <input value={val} onChange={e=>set(e.target.value)} placeholder={ph}
            style={{width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
            onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
      }
    </div>
  );

  if (editing !== null) return (
    <div style={{padding:28,maxWidth:720}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:900,color:'#111827',margin:0}}>{editing?.id ? 'Edit Page' : 'New Page'}</h1>
        <button onClick={cancel} style={{background:'#f3f4f6',border:'none',cursor:'pointer',padding:'8px 16px',borderRadius:10,fontSize:13,fontWeight:600}}>✕ Cancel</button>
      </div>
      <div style={{...card,padding:24}}>
        {F('Title *', title, setTitle, 'About Us')}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div>
            {F('Slug *', slug, setSlug, 'about-us')}
            <div style={{fontSize:11,color:'#6b7280',marginTop:-8,marginBottom:12}}>
              URL: /pages/{slug||'your-slug'}
              {title&&!slug&&<button type="button" onClick={()=>setSlug(title.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''))} style={{marginLeft:8,background:'none',border:'none',cursor:'pointer',color:P,fontSize:11,fontWeight:600}}>Auto</button>}
            </div>
          </div>
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Status</label>
            <select value={status} onChange={e=>setStatus(e.target.value)} style={{width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit'}}>
              <option value="draft">📝 Draft</option>
              <option value="published">✅ Published</option>
            </select>
          </div>
        </div>
        {/* Cover image upload */}
        <div style={{marginBottom:12}}>
          <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>Cover Image (optional)</label>
          {imageUrl && (
            <div style={{position:'relative' as const,marginBottom:8,display:'inline-block'}}>
              <img src={imageUrl} alt="cover" style={{width:'100%',maxWidth:340,height:160,objectFit:'cover',borderRadius:10,border:'1.5px solid #e5e7eb',display:'block'}} />
              <button onClick={()=>setImageUrl('')} style={{position:'absolute' as const,top:6,right:6,background:'rgba(0,0,0,0.55)',color:'white',border:'none',borderRadius:'50%',width:24,height:24,cursor:'pointer',fontSize:12,lineHeight:'24px',textAlign:'center' as const}}>✕</button>
            </div>
          )}
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label style={{display:'flex',alignItems:'center',gap:6,padding:'8px 14px',borderRadius:10,border:`1.5px solid ${P}`,background:'#fdf2f8',cursor:uploadingCover?'not-allowed':'pointer',fontSize:12,fontWeight:700,color:P}}>
              {uploadingCover ? '⏳ Uploading…' : '📤 Upload Image'}
              <input type="file" accept="image/*" style={{display:'none'}} disabled={uploadingCover} onChange={async e=>{
                const file = e.target.files?.[0]; if (!file) return;
                setUploadingCover(true);
                const result = await api.uploadFile(file, 'pages');
                setUploadingCover(false);
                if (result.error) { alert('Upload failed: ' + result.error); return; }
                setImageUrl(result.publicUrl);
                e.target.value = '';
              }} />
            </label>
            <span style={{fontSize:11,color:'#9ca3af'}}>or paste URL:</span>
            <input value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://..."
              style={{flex:1,padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:12,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
              onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
          </div>
        </div>
        {F('Excerpt (optional)', excerpt, setExcerpt, 'Short summary shown on homepage and pages list...')}
        <div style={{display:'grid',gridTemplateColumns:'1fr 100px',gap:12,marginBottom:12}}>
          <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',background:showOnHomepage?P+'10':'#f9fafb',border:`1.5px solid ${showOnHomepage?P:'#e5e7eb'}`,borderRadius:10,padding:'10px 14px',fontSize:13,fontWeight:600,color:showOnHomepage?P:'#374151',transition:'all 0.1s'}}>
            <input type="checkbox" checked={showOnHomepage} onChange={e=>setShowOnHomepage(e.target.checked)} style={{accentColor:P,width:15,height:15}} />
            🏠 Show on Homepage
          </label>
          <div>
            <label style={{display:'block',fontSize:11,fontWeight:700,color:'#374151',marginBottom:4}}>Sort Order</label>
            <input type="number" value={sortOrder} onChange={e=>setSortOrder(e.target.value)} placeholder="0"
              style={{width:'100%',padding:'10px 13px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
              onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
          </div>
        </div>
        <div style={{marginBottom:12}}>
          <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:4}}>Content</label>
          <HtmlEditor value={content} onChange={setContent} />
        </div>
        {msg&&<div style={{marginBottom:12,fontSize:13,fontWeight:600,color:msg.startsWith('✓')?'#059669':'#dc2626'}}>{msg}</div>}
        <button onClick={save} disabled={saving} style={{padding:'12px 28px',background:saving?P+'88':P,color:'white',border:'none',cursor:'pointer',borderRadius:12,fontSize:14,fontWeight:700,fontFamily:'inherit'}}>
          {saving?'Saving...':'💾 Save Page'}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{padding:28}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:900,color:'#111827',margin:0}}>Pages ({pgs.length})</h1>
        <button onClick={startNew} style={{background:P,color:'white',border:'none',cursor:'pointer',padding:'10px 20px',borderRadius:20,fontSize:14,fontWeight:700,fontFamily:'inherit',boxShadow:`0 4px 14px ${P}44`}}>+ Add Page</button>
      </div>
      {loadErr&&<div style={{background:'#fef2f2',border:'1.5px solid #fca5a5',borderRadius:12,padding:'12px 16px',marginBottom:16,fontSize:13,color:'#dc2626',fontWeight:600}}>
        ⚠️ {loadErr}
        <button onClick={load} style={{marginLeft:12,background:'none',border:'none',cursor:'pointer',color:P,fontWeight:700,fontSize:12}}>Retry</button>
      </div>}
      <div style={{...card,overflow:'hidden'}}>
        {!loadErr&&pgs.length===0?(
          <div style={{textAlign:'center' as const,padding:'48px',color:'#9ca3af'}}>
            No pages yet. Click "+ Add Page" to create your first page.<br/>
            <small style={{color:'#d97706'}}>If this keeps appearing, run the SQL in Supabase to create the pages table.</small>
          </div>
        ):(
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'2px solid #f3f4f6',background:'#fafafa'}}>
              {['Title','Slug','Status','Updated',''].map(h=><th key={h} style={{textAlign:'left' as const,padding:'11px 16px',fontSize:11,color:'#9ca3af',fontWeight:700}}>{h}</th>)}
            </tr></thead>
            <tbody>{pgs.map(p=>(
              <tr key={p.id} style={{borderBottom:'1px solid #f9fafb'}}
                onMouseEnter={e=>e.currentTarget.style.background='#fafafa'}
                onMouseLeave={e=>e.currentTarget.style.background='white'}>
                <td style={{padding:'12px 16px',fontWeight:700,color:'#111827',fontSize:14}}>{p.title}</td>
                <td style={{padding:'12px 16px',fontSize:12,color:'#6b7280',fontFamily:'monospace'}}>/pages/{p.slug}</td>
                <td style={{padding:'12px 16px'}}>
                  <button onClick={()=>toggle(p)} style={{padding:'4px 12px',borderRadius:20,border:'none',cursor:'pointer',fontSize:11,fontWeight:700,background:p.status==='published'?'#d1fae5':'#f3f4f6',color:p.status==='published'?'#065f46':'#6b7280'}}>
                    {p.status==='published'?'✅ Published':'📝 Draft'}
                  </button>
                </td>
                <td style={{padding:'12px 16px',fontSize:11,color:'#9ca3af'}}>{new Date(p.updated_at||p.created_at).toLocaleDateString('th-TH')}</td>
                <td style={{padding:'12px 16px',display:'flex',gap:6}}>
                  <button onClick={()=>startEdit(p)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600}}>Edit</button>
                  <a href={`/#/pages/${p.slug}`} target="_blank" rel="noreferrer" style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,textDecoration:'none',color:'#374151'}}>👁 View</a>
                  <button onClick={()=>{navigator.clipboard.writeText(`${window.location.origin}/#/pages/${p.slug}`);}} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #e5e7eb',background:'white',cursor:'pointer',fontSize:12,fontWeight:600,color:'#374151'}}>📋 Copy URL</button>
                  <button onClick={()=>del(p.id,p.title)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #fca5a5',background:'#fef2f2',cursor:'pointer',fontSize:12,fontWeight:600,color:'#ef4444'}}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function FeaturedProductsPicker({ draft, setDraft, onAutoSave }: any) {
  const [allProducts, setAllProducts] = useState<any[]>([]);
  useEffect(() => { api.getProducts().then((p:any) => setAllProducts(Array.isArray(p)?p:[])); }, []);
  const ids: string[] = draft.featuredProductIds || [];
  const toggle = (id: string) => {
    setDraft((d: any) => {
      const cur: string[] = d.featuredProductIds || [];
      const next = { ...d, featuredProductIds: cur.includes(id) ? cur.filter((x:string)=>x!==id) : [...cur, id] };
      // Auto-save immediately so homepage reflects the change without requiring
      // the user to find and click the global "Save Changes" button.
      if (onAutoSave) onAutoSave(next);
      return next;
    });
  };
  return (
    <div style={{marginTop:8,marginBottom:16}}>
      <label style={{display:'block',fontSize:13,fontWeight:700,color:'#374151',marginBottom:4}}>Featured Products on Homepage</label>
      <p style={{fontSize:12,color:'#6b7280',marginBottom:10}}>Select products to show in "Featured Collections". If none selected, section is hidden.</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:8,maxHeight:280,overflowY:'auto',padding:2}}>
        {allProducts.map((p:any)=>{
          const sel = ids.includes(p.id);
          return (
            <label key={p.id} style={{display:'flex',gap:8,alignItems:'center',cursor:'pointer',background:sel?P+'10':'#f9fafb',border:`1.5px solid ${sel?P:'#e5e7eb'}`,borderRadius:10,padding:'8px 10px',transition:'all 0.1s'}}>
              <input type="checkbox" checked={sel} onChange={()=>toggle(p.id)} style={{accentColor:P,flexShrink:0}} />
              <span style={{fontSize:16}}>{p.image}</span>
              <div style={{minWidth:0}}>
                <div style={{fontSize:12,fontWeight:700,color:'#374151',overflow:'hidden',whiteSpace:'nowrap' as const,textOverflow:'ellipsis'}}>{p.title}</div>
                <div style={{fontSize:11,color:'#9ca3af'}}>฿{p.price_thb||'—'}</div>
              </div>
            </label>
          );
        })}
      </div>
      {ids.length > 0 && <div style={{marginTop:6,fontSize:12,color:P,fontWeight:600}}>{ids.length} product{ids.length!==1?'s':''} selected</div>}
    </div>
  );
}

// ── Creator & Artist Policies Tab ─────────────────────────────────────────────
// Dedicated editor for the guideline + agreement copy shown on the request pages,
// in BOTH languages. Stored as legal_pages slugs: "<base>" (Thai) and "<base>-en"
// (English). Guidelines = one bullet per line. Agreement = free text.
function PoliciesTab() {
  const P = '#f472b6';
  const card = { background:'white', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.06)' };
  const tok = () => localStorage.getItem('fluffy_token') || '';
  const [pages, setPages] = useState<Record<string, any>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [savingKey, setSavingKey] = useState('');

  const ITEMS: { base: string; title: string; kind: 'bullets'|'text' }[] = [
    { base: 'artist-guidelines',    title: '🎨 Artist Guidelines',          kind: 'bullets' },
    { base: 'artist-agreement',     title: '🎨 Artist Agreement',           kind: 'text' },
    { base: 'affiliate-guidelines', title: '🤝 Fluffy Creator Guidelines',  kind: 'bullets' },
    { base: 'affiliate-agreement',  title: '🤝 Fluffy Creator Agreement',   kind: 'text' },
  ];

  const load = async () => {
    const r = await fetch('/api/pages?type=legal', { headers: { Authorization: `Bearer ${tok()}` } });
    const all = await r.json().catch(() => []);
    const map: Record<string, any> = {};
    (Array.isArray(all) ? all : []).forEach((pg: any) => { map[pg.slug] = pg; });
    setPages(map);
    const d: Record<string, string> = {};
    ITEMS.forEach(it => {
      d[it.base] = map[it.base]?.content || '';
      d[`${it.base}-en`] = map[`${it.base}-en`]?.content || '';
    });
    setDraft(d);
  };
  useEffect(() => { load(); }, []);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };

  const save = async (slug: string, title: string) => {
    setSavingKey(slug);
    const content = draft[slug] || '';
    const existing = pages[slug];
    try {
      if (existing?.id) {
        await fetch(`/api/pages?type=legal&id=${existing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify({ content, published: true }) });
      } else {
        await fetch('/api/pages?type=legal', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify({ title, slug, content, published: true }) });
      }
      flash('✓ Saved'); await load();
    } catch { flash('⚠️ Save failed'); }
    setSavingKey('');
  };

  const ta = (slug: string) => (
    <textarea value={draft[slug] || ''} onChange={e => setDraft(d => ({ ...d, [slug]: e.target.value }))} rows={7}
      style={{ width:'100%', padding:'11px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, fontFamily:'inherit', boxSizing:'border-box', resize:'vertical', lineHeight:1.6 }} />
  );

  return (
    <div style={{ padding:32 }}>
      <h1 style={{ fontSize:28, fontWeight:900, color:'#111827', margin:'0 0 6px' }}>📜 Creator & Artist Policies</h1>
      <p style={{ fontSize:13, color:'#6b7280', margin:'0 0 8px' }}>Edit the guidelines &amp; agreements shown on the Artist and Fluffy Creator request pages — in both languages.</p>
      <p style={{ fontSize:12, color:'#9ca3af', margin:'0 0 20px' }}>Guidelines: <b>one bullet per line</b>. Agreement: free text. Leave English empty to fall back to the built-in defaults.</p>
      {msg && <div style={{ marginBottom:16, padding:'10px 16px', borderRadius:12, background:msg.startsWith('✓')?'#d1fae5':'#fee2e2', color:msg.startsWith('✓')?'#065f46':'#991b1b', fontSize:13, fontWeight:600 }}>{msg}</div>}

      {ITEMS.map(it => (
        <div key={it.base} style={{ ...card, padding:20, marginBottom:18 }}>
          <h2 style={{ fontSize:16, fontWeight:800, color:'#111827', margin:'0 0 4px' }}>{it.title}</h2>
          <p style={{ fontSize:11.5, color:'#9ca3af', margin:'0 0 14px' }}>{it.kind === 'bullets' ? 'One bullet per line.' : 'Full agreement text.'}</p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6 }}>
                <label style={{ fontSize:12.5, fontWeight:700, color:'#374151' }}>🇹🇭 ไทย (Thai)</label>
                <button onClick={() => save(it.base, it.title.replace(/^[^\sA-Za-z]+\s*/, ''))} disabled={savingKey===it.base} style={{ padding:'5px 14px', borderRadius:8, border:'none', background:P, color:'white', cursor:'pointer', fontSize:12, fontWeight:700 }}>{savingKey===it.base?'Saving…':'Save TH'}</button>
              </div>
              {ta(it.base)}
            </div>
            <div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6 }}>
                <label style={{ fontSize:12.5, fontWeight:700, color:'#374151' }}>🇬🇧 English</label>
                <button onClick={() => save(`${it.base}-en`, `${it.title.replace(/^[^\sA-Za-z]+\s*/, '')} (EN)`)} disabled={savingKey===`${it.base}-en`} style={{ padding:'5px 14px', borderRadius:8, border:'none', background:P, color:'white', cursor:'pointer', fontSize:12, fontWeight:700 }}>{savingKey===`${it.base}-en`?'Saving…':'Save EN'}</button>
              </div>
              {ta(`${it.base}-en`)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Legal Pages Tab ───────────────────────────────────────────────────────────

function LegalPagesTab() {
  const P = '#f472b6';
  const card = { background:'white', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.06)' };
  const [pages, setPages]   = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [title, setTitle]   = useState('');
  const [slug, setSlug]     = useState('');
  const [content, setContent] = useState('');
  const [published, setPublished] = useState(false);
  const [msg, setMsg]       = useState('');
  const [saving, setSaving] = useState(false);

  const tok = () => localStorage.getItem('fluffy_token') || '';

  const load = async () => {
    const r = await fetch('/api/pages?type=legal', { headers: { Authorization: `Bearer ${tok()}` } });
    const d = await r.json();
    if (Array.isArray(d)) setPages(d);
  };
  useEffect(() => { load(); }, []);

  const DEFAULT_PAGES = [
    { slug: 'about-us',          title: 'About Us' },
    { slug: 'privacy-policy',    title: 'Privacy Policy' },
    { slug: 'terms-of-service',  title: 'Terms of Service' },
    { slug: 'artist-guidelines', title: 'Artist Guidelines' },
  ];

  const startEdit = (p: any) => {
    setEditing(p);
    setTitle(p.title || '');
    setSlug(p.slug || '');
    setContent(p.content || '');
    setPublished(p.published || false);
    setMsg('');
  };

  const startNew = () => {
    setEditing({});
    setTitle(''); setSlug(''); setContent(''); setPublished(false); setMsg('');
  };

  const cancel = () => { setEditing(null); setMsg(''); };

  const save = async () => {
    if (!title.trim() || !slug.trim()) { setMsg('⚠️ Title and slug required'); return; }
    setSaving(true); setMsg('');
    const body = { title: title.trim(), slug: slug.trim(), content, published };
    let result: any;
    if (editing?.id) {
      const r = await fetch(`/api/pages?type=legal&id=${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify(body) });
      result = await r.json();
    } else {
      const r = await fetch('/api/pages?type=legal', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify(body) });
      result = await r.json();
    }
    setSaving(false);
    if (result.error) { setMsg('⚠️ ' + result.error); return; }
    setEditing(result);
    setMsg('✓ Saved!');
    load();
  };

  const del = async (id: string, t: string) => {
    if (!confirm(`Delete "${t}"?`)) return;
    await fetch(`/api/pages?type=legal&id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok()}` } });
    load();
  };

  const togglePublish = async (p: any) => {
    await fetch(`/api/pages?type=legal&id=${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify({ published: !p.published }) });
    load();
  };

  const missingDefaults = DEFAULT_PAGES.filter(d => !pages.find(p => p.slug === d.slug));

  const seedMissing = async () => {
    for (const d of missingDefaults) {
      await fetch('/api/pages?type=legal', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` }, body: JSON.stringify({ title: d.title, slug: d.slug, content: '', published: false }) });
    }
    load();
  };

  if (editing !== null) return (
    <div style={{ padding: 28, maxWidth: 720 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#111827', margin: 0 }}>{editing?.id ? `Edit: ${title}` : 'New Legal Page'}</h1>
        <button onClick={cancel} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>✕ Cancel</button>
      </div>
      <div style={{ ...card, padding: 24 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Privacy Policy"
            style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }}
            onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Slug *</label>
          <input value={slug} onChange={e => setSlug(e.target.value)} placeholder="privacy-policy"
            style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'monospace', boxSizing: 'border-box' as const }}
            onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>URL: /{slug || 'page-slug'}</div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Content</label>
          <HtmlEditor value={content} onChange={setContent} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: published ? P + '10' : '#f9fafb', border: `1.5px solid ${published ? P : '#e5e7eb'}`, borderRadius: 10, padding: '11px 16px', marginBottom: 16, width: 'fit-content' }}>
          <input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} style={{ width: 16, height: 16, accentColor: P }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: published ? P : '#374151' }}>{published ? '✅ Published — visible to public' : '📝 Draft — not visible to public'}</span>
        </label>
        {msg && <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 600, color: msg.startsWith('✓') ? '#059669' : '#dc2626' }}>{msg}</div>}
        <button onClick={save} disabled={saving} style={{ padding: '12px 28px', background: saving ? P + '88' : P, color: 'white', border: 'none', cursor: 'pointer', borderRadius: 12, fontSize: 14, fontWeight: 700, fontFamily: 'inherit' }}>
          {saving ? 'Saving…' : '💾 Save Page'}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: '#111827', margin: '0 0 4px' }}>Legal Pages ({pages.length})</h1>
          <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>Accessible via footer links only. Never shown in Blog or Pages listing.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {missingDefaults.length > 0 && (
            <button onClick={seedMissing} style={{ background: '#fff7ed', border: '1.5px solid #fb923c', color: '#c2410c', cursor: 'pointer', padding: '9px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>
              ＋ Seed {missingDefaults.length} default page{missingDefaults.length > 1 ? 's' : ''}
            </button>
          )}
          <button onClick={startNew} style={{ background: P, color: 'white', border: 'none', cursor: 'pointer', padding: '10px 20px', borderRadius: 20, fontSize: 14, fontWeight: 700, fontFamily: 'inherit', boxShadow: `0 4px 14px ${P}44` }}>+ New Page</button>
        </div>
      </div>

      <div style={{ ...card, overflow: 'hidden' }}>
        {pages.length === 0 ? (
          <div style={{ textAlign: 'center' as const, padding: '48px', color: '#9ca3af' }}>
            No legal pages yet. Run the SQL below or click "Seed default pages".
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid #f3f4f6', background: '#fafafa' }}>
              {['Title', 'Slug / URL', 'Status', 'Updated', ''].map(h => (
                <th key={h} style={{ textAlign: 'left' as const, padding: '11px 16px', fontSize: 11, color: '#9ca3af', fontWeight: 700 }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>{pages.map((p: any) => (
              <tr key={p.id} style={{ borderBottom: '1px solid #f9fafb' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#111827', fontSize: 14 }}>{p.title}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>/{p.slug}</td>
                <td style={{ padding: '12px 16px' }}>
                  <button onClick={() => togglePublish(p)} style={{ padding: '4px 12px', borderRadius: 20, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700, background: p.published ? '#d1fae5' : '#f3f4f6', color: p.published ? '#065f46' : '#6b7280' }}>
                    {p.published ? '✅ Published' : '📝 Draft'}
                  </button>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 11, color: '#9ca3af' }}>
                  {p.updated_at ? new Date(p.updated_at).toLocaleDateString('th-TH') : '—'}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => startEdit(p)} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Edit</button>
                    <a href={`/#/${p.slug}`} target="_blank" rel="noreferrer" style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600, textDecoration: 'none', color: '#374151' }}>👁 View</a>
                    <button onClick={() => del(p.id, p.title)} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #fca5a5', background: '#fef2f2', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#ef4444' }}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

    </div>
  );
}

function ThemeTab() {
  const { theme, saveTheme } = useTheme();
  // Initialize draft ONCE from theme — do NOT reinitialize on every render
  const [draft, setDraft] = useState<ThemeConfig>(() => ({...theme}));
  const [section, setSection] = useState('brand');
  const [saved, setSaved] = useState('');
  // Memoize upd so it never changes reference
  const upd = useCallback((k:keyof ThemeConfig, v:any) => setDraft(p=>({...p,[k]:v})), []);
  const save = useCallback(async () => {
    setDraft(d => { saveTheme(d); return d; });
    setSaved('✓ Saved!'); setTimeout(()=>setSaved(''),3000);
  }, [saveTheme]);

  const SECTIONS=[['brand','🏷️','Brand & Logo'],['colors','🎨','Colors'],['hero','⭐','Hero Section'],['banner','📢','Banner'],['pages','📐','Page Sections'],['background','🖼️','Background'],['footer','🦶','Footer CMS'],['payment','💳','Payment Settings']] as const;
  const PRESETS=[
    {name:'Sakura',primaryColor:'#f472b6',secondaryColor:'#c084fc',accentColor:'#fb923c',bgColor:'#fdf2f8',bgColor2:'#faf5ff',textColor:'#4a1942'},
    {name:'Ocean', primaryColor:'#38bdf8',secondaryColor:'#818cf8',accentColor:'#34d399',bgColor:'#f0f9ff',bgColor2:'#eef2ff',textColor:'#0c4a6e'},
    {name:'Forest',primaryColor:'#4ade80',secondaryColor:'#a3e635',accentColor:'#facc15',bgColor:'#f0fdf4',bgColor2:'#f7fee7',textColor:'#14532d'},
    {name:'Sunset',primaryColor:'#fb923c',secondaryColor:'#f43f5e',accentColor:'#a78bfa',bgColor:'#fff7ed',bgColor2:'#fff1f2',textColor:'#431407'},
    {name:'Lavender',primaryColor:'#a78bfa',secondaryColor:'#f0abfc',accentColor:'#fb7185',bgColor:'#f5f3ff',bgColor2:'#fdf4ff',textColor:'#2e1065'},
  ];

  // TF defined outside component — see below

  return (
    <div className="admin-theme" style={{padding:32,display:'grid',gridTemplateColumns:'240px 1fr',gap:24}}>
      <div>
        <div style={{...card,overflow:'hidden',marginBottom:16}}>
          {SECTIONS.map(([id,icon,label])=>(
            <button key={id} onClick={()=>setSection(id)} style={{width:'100%',padding:'13px 16px',border:'none',textAlign:'left',cursor:'pointer',display:'flex',gap:10,alignItems:'center',background:section===id?'#fce7f3':'transparent',borderLeft:`3px solid ${section===id?P:'transparent'}`,color:section===id?P:'#374151',fontWeight:section===id?700:500,fontSize:14,fontFamily:'inherit',borderBottom:'1px solid #f3f4f6'}}>
              {icon} {label}
            </button>
          ))}
        </div>
        <button onClick={save} style={{width:'100%',padding:'13px',background:P,color:'white',border:'none',cursor:'pointer',borderRadius:16,fontSize:15,fontWeight:800,fontFamily:'inherit',boxShadow:`0 4px 16px ${P}44`,marginBottom:12}}>💾 {saved||'Save Changes'}</button>
        <div style={{background:'#fef3c7',borderRadius:12,padding:'12px 14px',fontSize:12,color:'#92400e',lineHeight:1.6}}>⚡ Changes preview when you change inputs. Click Save to apply globally.</div>
      </div>
      <div style={{...card,padding:28}}>
        {section==='brand'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:4}}>Brand & Logo</h2>
          <p style={{fontSize:13,color:'#6b7280',marginBottom:20}}>Customize your store's identity</p>
          <TF label="Store Name" val={draft.logoText} set={v=>upd('logoText',v)} />
          <div style={{marginBottom:20}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:8}}>Font Family</label>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              {[
                {name:'Itim',label:'Itim — น่ารักมาก 🌸',css:"'Itim', sans-serif"},
                {name:'Mitr',label:'Mitr — กลมน่ารัก',css:"'Mitr', sans-serif"},
                {name:'Sriracha',label:'Sriracha — สนุก',css:"'Sriracha', sans-serif"},
                {name:'Kanit',label:'Kanit — ทันสมัย',css:"'Kanit', sans-serif"},
                {name:'Sarabun',label:'Sarabun — อ่านง่าย',css:"'Sarabun', sans-serif"},
                {name:'Prompt',label:'Prompt — เรียบหรู',css:"'Prompt', sans-serif"},
                {name:'Nunito',label:'Nunito — English only',css:"'Nunito', sans-serif"},
                {name:'Quicksand',label:'Quicksand — English only',css:"'Quicksand', sans-serif"},
              ].map(f=>{
                const active = draft.fontFamily?.includes(f.name);
                return (
                  <button key={f.name} onClick={()=>upd('fontFamily',f.css)}
                    style={{padding:'10px 14px',borderRadius:12,border:`2px solid ${active?P:'#e5e7eb'}`,background:active?'#fce7f3':'white',cursor:'pointer',textAlign:'left' as const,fontFamily:f.css,fontSize:14,color:active?P:'#374151',fontWeight:active?700:400}}>
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{marginBottom:16}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:8}}>Logo Emoji</label>
            <div style={{display:'flex',gap:8,flexWrap:'wrap' as const}}>
              {['🐰','🌸','🎨','🦊','🐱','🌈','💕','🍓','🦄','🌺','✨','🎀'].map(e=>(
                <button key={e} onClick={()=>upd('logoEmoji',e)} style={{width:44,height:44,borderRadius:12,border:`2px solid ${draft.logoEmoji===e?P:'#e5e7eb'}`,background:draft.logoEmoji===e?'#fce7f3':'white',cursor:'pointer',fontSize:22}}>{e}</button>
              ))}
            </div>
          </div>
          <ImageCropEditor title="Logo Image (optional)" hint="Upload a logo image. If set, replaces the emoji across the site." value={draft.logoImageCrop} aspectRatio={1} onChange={v=>upd('logoImageCrop',v)} />
          <TF label="Logo URL for Emails (optional)" val={draft.logoUrl||''} set={v=>upd('logoUrl',v)} ph="https://fluffypub.com/logo.png — paste a public image URL to show in emails" />
          <div style={{padding:20,borderRadius:14,background:'#fdf2f8',border:`2px dashed ${P}40`,textAlign:'center' as const,marginTop:16}}>
            {draft.logoImageCrop?.croppedDataUrl
              ? <img src={draft.logoImageCrop.croppedDataUrl} style={{width:48,height:48,borderRadius:'50%',objectFit:'cover',marginBottom:6}} alt="logo" />
              : <div style={{fontSize:32,marginBottom:6}}>{draft.logoEmoji}</div>}
            <div style={{fontSize:20,fontWeight:900,color:draft.primaryColor}}>{draft.logoText}</div>
            <div style={{fontSize:11,color:'#9ca3af',marginTop:4}}>Preview</div>
          </div>
        </>)}
        {section==='colors'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:4}}>Colors</h2>
          <p style={{fontSize:13,color:'#6b7280',marginBottom:16}}>Choose a preset or customize each color</p>
          <div style={{display:'flex',gap:8,flexWrap:'wrap' as const,marginBottom:20}}>
            {PRESETS.map(pr=><button key={pr.name} onClick={()=>setDraft(d=>({...d,...pr}))} style={{padding:'8px 16px',borderRadius:20,border:`2px solid ${pr.primaryColor}`,background:`linear-gradient(135deg,${pr.bgColor},${pr.bgColor2})`,cursor:'pointer',fontSize:13,fontWeight:700,color:pr.textColor}}>{pr.name}</button>)}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            {([['primaryColor','Primary Color'],['secondaryColor','Secondary Color'],['accentColor','Accent Color'],['textColor','Text Color'],['bgColor','Background 1'],['bgColor2','Background 2']] as const).map(([k,label])=>(
              <div key={k}>
                <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>{label}</label>
                <div style={{display:'flex',gap:8,alignItems:'center'}}>
                  <input type="color" value={draft[k] as string} onChange={e=>upd(k,e.target.value)} style={{width:40,height:38,borderRadius:8,border:'1.5px solid #e5e7eb',cursor:'pointer',padding:2}} />
                  <input value={draft[k] as string} onChange={e=>upd(k,e.target.value)} style={{flex:1,padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:12,outline:'none',fontFamily:'monospace'}} />
                </div>
              </div>
            ))}
          </div>
        </>)}
        {section==='hero'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:20}}>Hero Section</h2>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            <TF label="Headline (EN)" val={draft.heroTitle} set={v=>upd('heroTitle',v)} />
            <TF label="Headline (TH)" val={draft.heroTitle_th||''} set={v=>upd('heroTitle_th',v)} ph="ภาษาไทย (ไม่บังคับ)" />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            <TF label="Subtitle (EN)" val={draft.heroSubtitle} set={v=>upd('heroSubtitle',v)} />
            <TF label="Subtitle (TH)" val={draft.heroSubtitle_th||''} set={v=>upd('heroSubtitle_th',v)} ph="ภาษาไทย (ไม่บังคับ)" />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            <TF label="Hero Badge (EN)" val={draft.heroBadge||''} set={v=>upd('heroBadge',v)} ph="e.g. 🌸 Digital Coloring Books — Download Instantly" />
            <TF label="Hero Badge (TH)" val={draft.heroBadge_th||''} set={v=>upd('heroBadge_th',v)} ph="ภาษาไทย (ไม่บังคับ)" />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            <TF label="Shop Button (EN)" val={draft.heroShopBtn||''} set={v=>upd('heroShopBtn',v)} ph="Shop Now 🛍️" />
            <TF label="Shop Button (TH)" val={draft.heroShopBtn_th||''} set={v=>upd('heroShopBtn_th',v)} ph="ช้อปเลย 🛍️" />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            <TF label="Artists Button (EN)" val={draft.heroArtistsBtn||''} set={v=>upd('heroArtistsBtn',v)} ph="Meet Artists 🎨" />
            <TF label="Artists Button (TH)" val={draft.heroArtistsBtn_th||''} set={v=>upd('heroArtistsBtn_th',v)} ph="พบศิลปิน 🎨" />
          </div>
          <div style={{marginBottom:6,fontSize:13,fontWeight:700,color:'#374151'}}>Stats (leave empty to hide)</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
            {([['statBooks','Books Count','500+'],['statColorists','Happy Colorists Count','12K+'],['statArtists','Artists Count','50+'],['statRating','Rating','4.9 ⭐']] as [keyof typeof draft, string, string][]).map(([k,lbl,ph])=>(
              <div key={k} style={{marginBottom:14}}>
                <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>{lbl}</label>
                <input value={(draft as any)[k]||''} placeholder={ph} onChange={e=>upd(k,e.target.value)} style={{width:'100%',padding:'10px 14px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box'}} onFocus={e=>e.target.style.borderColor='#f472b6'} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
              </div>
            ))}
          </div>
          <TF label="Background Gradient (CSS)" val={draft.heroBgColor} set={v=>upd('heroBgColor',v)} />
          <ImageCropEditor title="Hero Image (Desktop)" hint="Wide image 1600×600px." value={draft.heroCrop} aspectRatio={16/6} onChange={v=>upd('heroCrop',v)} />
          <div style={{marginTop:16}}><ImageCropEditor title="Hero Image (Mobile)" hint="Portrait 4:3 crop." value={draft.mobileHeroCrop} aspectRatio={4/3} onChange={v=>upd('mobileHeroCrop',v)} /></div>
        </>)}
        {section==='banner'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:20}}>Banner</h2>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:0}}>
            <TF label="Banner Text (EN)" val={draft.bannerText} set={v=>upd('bannerText',v)} />
            <TF label="Banner Text (TH)" val={draft.bannerText_th||''} set={v=>upd('bannerText_th',v)} ph="ข้อความแบนเนอร์ภาษาไทย (ไม่บังคับ)" />
          </div>
          <div style={{marginBottom:14}}>
            <label style={{display:'block',fontSize:12,fontWeight:700,color:'#374151',marginBottom:6}}>Banner Color</label>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <input type="color" value={draft.bannerBg} onChange={e=>upd('bannerBg',e.target.value)} style={{width:40,height:38,borderRadius:8,border:'1.5px solid #e5e7eb',cursor:'pointer',padding:2}} />
              <input value={draft.bannerBg} onChange={e=>upd('bannerBg',e.target.value)} style={{flex:1,padding:'9px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:12,outline:'none',fontFamily:'monospace'}} />
            </div>
          </div>
          <div style={{borderRadius:12,overflow:'hidden'}}><div style={{background:draft.bannerBg,color:'white',textAlign:'center' as const,padding:'11px',fontSize:13,fontWeight:600}}>{draft.bannerText}</div></div>
        </>)}
        {section==='pages'&&(<>

          {/* ── Card: Maintenance Mode ────────────────────────── */}
          <div style={{background:draft.maintenance_mode?'#fef2f2':'white',border:`1.5px solid ${draft.maintenance_mode?'#fca5a5':'#f3f4f6'}`,borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>🔧</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Maintenance Mode</span>
              {draft.maintenance_mode&&<span style={{fontSize:11,fontWeight:800,background:'#dc2626',color:'white',borderRadius:6,padding:'2px 8px',letterSpacing:0.5}}>ON</span>}
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>When ON, public pages show a maintenance screen. Admin users bypass it automatically.</p>
            <label style={{display:'flex',alignItems:'center',gap:12,cursor:'pointer',background:draft.maintenance_mode?'#fee2e2':'#f9fafb',border:`1.5px solid ${draft.maintenance_mode?'#f87171':'#e5e7eb'}`,borderRadius:10,padding:'12px 16px',width:'fit-content'}}>
              <input type="checkbox" checked={!!draft.maintenance_mode} onChange={e=>setDraft((d:any)=>({...d,maintenance_mode:e.target.checked}))} style={{width:18,height:18,accentColor:'#dc2626'}} />
              <span style={{fontSize:14,fontWeight:800,color:draft.maintenance_mode?'#dc2626':'#374151'}}>
                {draft.maintenance_mode?'🔴 Maintenance Mode ON — site is hidden from public':'⚪ Maintenance Mode OFF — site is live'}
              </span>
            </label>
          </div>

          {/* ── Card: Header Navigation ───────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>🔗</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Header Navigation Labels</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Text shown in the top navigation bar. Leave empty to use defaults.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['nav_books','nav_books_th','Coloring Books','สมุดระบายสี'],
                ['nav_others','nav_others_th','Others','สินค้าอื่นๆ'],
                ['nav_artists','nav_artists_th','Artists','ศิลปิน'],
                ['nav_blog','nav_blog_th','Blog','บทความ'],
              ] as [string,string,string,string][]).map(([key,keyTh,label,phTh])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={label}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder={phTh}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Browse by Category ─────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>📂</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Browse by Category Section</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Displayed on the homepage when categories with products exist.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['categories_title','categories_title_th','Section title','Browse by Category 🎨','เลือกดูตามหมวดหมู่ 🎨'],
                ['categories_subtitle','categories_subtitle_th','Subtitle','Find your perfect coloring style','ค้นหาสไตล์ที่ใช่สำหรับคุณ'],
              ] as [string,string,string,string,string][]).map(([key,keyTh,label,ph,phTh])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder={phTh}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Meet Our Artists ────────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>🎨</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Meet Our Artists Section</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Shown on the homepage when active artists exist.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['artists_title','artists_title_th','Section title','Meet Our Artists 🌟','พบกับศิลปินของเรา 🌟'],
                ['artists_subtitle','artists_subtitle_th','Subtitle','Talented creators bringing joy through coloring','ศิลปินผู้สร้างสรรค์ความสุขผ่านการระบายสี'],
              ] as [string,string,string,string,string][]).map(([key,keyTh,label,ph,phTh])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder={phTh}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Color Your World (Community) ─────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>🌈</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Color Your World (Community Cozy Picks)</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Homepage carousel of admin-picked Cozy Picks. Shows below the featured collection.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['community_title','community_title_th','Section title','🌈 Color Your World','🌈 แต่งแต้มโลกของคุณ'],
                ['community_subtitle','community_subtitle_th','Subtitle','Real coloring results from our community','ผลงานระบายสีจริงจากชุมชนของเรา'],
                ['community_btn','community_btn_th','Button text','✨ Explore Community →','✨ สำรวจชุมชน →'],
              ] as [string,string,string,string,string][]).map(([key,keyTh,label,ph,phTh])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder={phTh}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Page Headers ───────────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>📄</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Page Headers</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Customize the emoji or photo and title for each page. Upload a photo to replace the emoji.</p>
            <div style={{display:'flex',flexDirection:'column' as const,gap:14}}>
              {([
                ['Community','community_emoji','community_title','community_title_th','community_header_img','🌈','Color Your World','แต่งแต้มโลกของคุณ'],
                ['Shop (All Books)','shop_emoji','shop_title','shop_title_th','shop_header_img','📚','All Books','สินค้าทั้งหมด'],
                ['Digital Products','digital_emoji','digital_title','digital_title_th','digital_header_img','💾','Digital Products','สินค้าดิจิทัล'],
                ['Artists','artists_page_emoji','artists_page_title','artists_page_title_th','artists_header_img','🎨','Our Artists','ศิลปินของเรา'],
                ['Free Downloads','free_emoji','free_title','free_title_th','free_header_img','⬇️','Free Downloads','ดาวน์โหลดฟรี'],
                ['Fluffy Journal','journal_emoji','journal_title','journal_title_th','journal_header_img','📝','Fluffy Journal','Fluffy Journal'],
              ] as [string,string,string,string,string,string,string,string][]).map(([pageLabel,emojiKey,titleKey,titleThKey,imgKey,defEmoji,defTitleEn,defTitleTh])=>{
                const L:any = draft.labels||{};
                const img = L[imgKey];
                return (
                  <div key={titleKey} style={{border:'1.5px solid #f3f4f6',borderRadius:12,padding:14}}>
                    <div style={{fontSize:12,fontWeight:800,color:'#374151',marginBottom:10}}>{pageLabel}</div>
                    <div style={{display:'flex',alignItems:'flex-start',gap:12}}>
                      {/* Emoji / photo preview */}
                      <div style={{width:64,height:64,borderRadius:14,background:'#f8fafc',border:'1.5px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'center',fontSize:30,overflow:'hidden',flexShrink:0}}>
                        {img ? <img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : (L[emojiKey]||defEmoji)}
                      </div>
                      <div style={{flex:1,display:'flex',flexDirection:'column' as const,gap:8}}>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                          <div>
                            <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:3}}>Emoji</label>
                            <input value={L[emojiKey]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [emojiKey]:e.target.value}}))} placeholder={defEmoji} maxLength={4}
                              style={{width:'100%',padding:'7px 8px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:18,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
                          </div>
                          <div style={{display:'flex',flexDirection:'column' as const,justifyContent:'flex-end'}}>
                            <label style={{flex:1,padding:'7px',borderRadius:8,border:`1.5px dashed ${P}50`,textAlign:'center' as const,cursor:'pointer',fontSize:11,fontWeight:700,color:P,display:'flex',alignItems:'center',justifyContent:'center',gap:4}}>
                              📷 {img ? 'Replace photo' : 'Upload photo'}
                              <input type="file" accept="image/*" style={{display:'none'}} onChange={async e=>{
                                const f=e.target.files?.[0]; e.target.value='';
                                if(!f)return;
                                const r:any=await api.uploadFile(f,'page-headers');
                                const url=r?.publicUrl||r?.url;
                                if(url) setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [imgKey]:url}}));
                              }} />
                            </label>
                          </div>
                        </div>
                        {img && <button onClick={()=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [imgKey]:''}}))} style={{alignSelf:'flex-start' as const,padding:'5px 12px',borderRadius:8,border:'1.5px solid #fca5a5',background:'white',color:'#dc2626',cursor:'pointer',fontSize:11,fontWeight:700}}>✕ Remove photo — use emoji</button>}
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                          <div>
                            <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:3}}>Title (EN)</label>
                            <input value={L[titleKey]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [titleKey]:e.target.value}}))} placeholder={defTitleEn}
                              style={{width:'100%',padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
                          </div>
                          <div>
                            <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:3}}>Title (TH)</label>
                            <input value={L[titleThKey]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [titleThKey]:e.target.value}}))} placeholder={defTitleTh}
                              style={{width:'100%',padding:'7px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Card: Community Badges (Creator / Customer) ────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>🌷</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Community Badges</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>The mark shown next to names in Community. Use an emoji, or upload your own image (image overrides emoji).</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              {([
                ['🌷 Fluffy Creator','creator_badge','creator_badge_img','🌷'],
                ['👤 Community Member','customer_badge','customer_badge_img','👤'],
              ] as [string,string,string,string][]).map(([label,emojiKey,imgKey,def])=>{
                const L:any = draft.labels||{};
                const img = L[imgKey];
                return (
                  <div key={emojiKey} style={{border:'1.5px solid #f3f4f6',borderRadius:12,padding:14}}>
                    <div style={{fontSize:13,fontWeight:800,color:'#374151',marginBottom:10}}>{label}</div>
                    <div style={{display:'flex',alignItems:'center',gap:12}}>
                      <div style={{width:52,height:52,borderRadius:'50%',background:'#f8fafc',border:'1.5px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,overflow:'hidden',flexShrink:0}}>
                        {img ? <img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : (L[emojiKey]||def)}
                      </div>
                      <div style={{flex:1}}>
                        <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>Emoji</label>
                        <input value={L[emojiKey]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [emojiKey]:e.target.value}}))} placeholder={def} maxLength={4}
                          style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:18,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}} />
                      </div>
                    </div>
                    <div style={{display:'flex',gap:8,marginTop:10}}>
                      <label style={{flex:1,padding:'8px',borderRadius:8,border:`1.5px dashed ${P}50`,textAlign:'center',cursor:'pointer',fontSize:12,fontWeight:700,color:P}}>
                        📤 Upload image
                        <input type="file" accept="image/*" style={{display:'none'}} onChange={async e=>{
                          const f=e.target.files?.[0]; e.target.value='';
                          if(!f)return;
                          const r:any=await api.uploadFile(f,'badges');
                          const url=r?.publicUrl||r?.url;
                          if(url) setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [imgKey]:url}}));
                        }} />
                      </label>
                      {img && <button onClick={()=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [imgKey]:''}}))} style={{padding:'8px 12px',borderRadius:8,border:'1.5px solid #fca5a5',background:'white',color:'#dc2626',cursor:'pointer',fontSize:12,fontWeight:700}}>Remove</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Card: Featured Products ───────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>⭐</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Featured Products Section</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Shown on the homepage. Select which products to highlight and customize the section text.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
              {([
                ['featured_eyebrow','featured_eyebrow_th','Eyebrow text','✨ Handpicked for You'],
                ['featured_title','featured_title_th','Section title','Featured Collections'],
                ['featured_btn','featured_btn_th','Button text','View All Books →'],
              ] as [string,string,string,string][]).map(([key,keyTh,label,ph])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder="ภาษาไทย (ไม่บังคับ)"
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
            <div style={{borderTop:'1px solid #f3f4f6',paddingTop:14}}>
              <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:6}}>FEATURED PRODUCTS <span style={{fontWeight:400}}>(select which products appear)</span></label>
              <FeaturedProductsPicker draft={draft} setDraft={setDraft} onAutoSave={saveTheme} />
            </div>
          </div>

          {/* ── Card: Blog / Pages ────────────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>📄</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Blog / Featured Pages Section</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Shows pages marked "Show on Homepage" in Pages CMS. Hidden automatically when no pages are selected.</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['blog_eyebrow','blog_eyebrow_th','Eyebrow text','📄 From the Blog'],
                ['blog_title','blog_title_th','Section title','Latest Updates'],
                ['blog_btn','blog_btn_th','Button text','View All Posts →'],
              ] as [string,string,string,string][]).map(([key,keyTh,label,ph])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder="ภาษาไทย (ไม่บังคับ)"
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Newsletter ─────────────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>💌</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Newsletter Section</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Email signup section at the bottom of the homepage.</p>
            <label style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',background:draft.showNewsletter?P+'10':'#f9fafb',border:`1.5px solid ${draft.showNewsletter?P:'#e5e7eb'}`,borderRadius:10,padding:'11px 16px',marginBottom:14,width:'fit-content'}}>
              <input type="checkbox" checked={draft.showNewsletter||false} onChange={e=>setDraft((d:any)=>({...d,showNewsletter:e.target.checked}))} style={{width:16,height:16,accentColor:P}} />
              <span style={{fontSize:13,fontWeight:700,color:draft.showNewsletter?P:'#374151'}}>{draft.showNewsletter?'✅ Newsletter visible on homepage':'⬜ Newsletter hidden'}</span>
            </label>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              {([
                ['newsletter_title','newsletter_title_th','Title','Join the Fluffy Family!','เข้าร่วมครอบครัว Fluffy!'],
                ['newsletter_body','newsletter_body_th','Body text','Get new releases, exclusive discounts, and coloring tips delivered to your inbox 🌸','รับข่าวสาร ส่วนลดพิเศษ และเคล็ดลับการระบายสีส่งตรงถึงอีเมลคุณ 🌸'],
                ['newsletter_btn','newsletter_btn_th','Button text','Subscribe 🌸','สมัครรับข่าวสาร 🌸'],
                ['newsletter_success','newsletter_success_th','Success message','🎉 You\'re in! Welcome to the family!','🎉 ยินดีต้อนรับเข้าสู่ครอบครัว!'],
              ] as [string,string,string,string,string][]).map(([key,keyTh,label,ph,phTh])=>(
                <React.Fragment key={key}>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (EN)</label>
                    <input value={(draft.labels||{})[key]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [key]:e.target.value}}))} placeholder={ph}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                  <div>
                    <label style={{display:'block',fontSize:11,fontWeight:700,color:'#6b7280',marginBottom:4}}>{label} (TH)</label>
                    <input value={(draft.labels||{})[keyTh]||''} onChange={e=>setDraft((d:any)=>({...d,labels:{...(d.labels||{}), [keyTh]:e.target.value}}))} placeholder={phTh}
                      style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1.5px solid #e5e7eb',fontSize:13,outline:'none',fontFamily:'inherit',boxSizing:'border-box' as const}}
                      onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── Card: Section Order ───────────────────────────── */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <span style={{fontSize:18}}>↕️</span>
              <span style={{fontSize:14,fontWeight:800,color:'#111827'}}>Homepage Section Order</span>
            </div>
            <p style={{fontSize:12,color:'#9ca3af',margin:'0 0 14px'}}>Drag or click ↑↓ to reorder sections on the homepage.</p>
            {draft.sections?.map((s:string,i:number)=>{
              const sLabels:any={hero:'🌟 Hero Banner',featured:'⭐ Featured Products',community:'🌈 Color Your World',categories:'📂 Browse by Category',artists:'🎨 Meet Our Artists',newsletter:'💌 Newsletter',blog:'📄 Blog / Pages'};
              return (
                <div key={s} style={{display:'flex',alignItems:'center',gap:10,background:'#fafafa',borderRadius:10,padding:'11px 14px',marginBottom:6,border:'1px solid #f3f4f6'}}>
                  <span style={{color:'#d1d5db',fontSize:16,userSelect:'none' as const}}>⠿</span>
                  <span style={{flex:1,fontWeight:600,fontSize:14,color:'#374151'}}>{sLabels[s]||s}</span>
                  <button onClick={()=>{const a=[...draft.sections];if(i>0){[a[i],a[i-1]]=[a[i-1],a[i]];upd('sections',a);}}} disabled={i===0}
                    style={{padding:'5px 11px',borderRadius:7,border:'1px solid #e5e7eb',background:'white',cursor:i===0?'not-allowed':'pointer',opacity:i===0?0.4:1,fontSize:13,fontWeight:700}}>↑</button>
                  <button onClick={()=>{const a=[...draft.sections];if(i<a.length-1){[a[i],a[i+1]]=[a[i+1],a[i]];upd('sections',a);}}} disabled={i===draft.sections.length-1}
                    style={{padding:'5px 11px',borderRadius:7,border:'1px solid #e5e7eb',background:'white',cursor:i===draft.sections.length-1?'not-allowed':'pointer',opacity:i===draft.sections.length-1?0.4:1,fontSize:13,fontWeight:700}}>↓</button>
                </div>
              );
            })}
          </div>

        </>)}
        {section==='background'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:8}}>Background</h2>
          <p style={{fontSize:13,color:'#6b7280',marginBottom:20}}>Upload a site-wide background image</p>
          <ImageCropEditor title="Background Image" hint="Large image. Set focal point for responsive display." value={draft.bgImageCrop} aspectRatio={16/9} onChange={v=>upd('bgImageCrop',v)} />
        </>)}
        {section==='footer'&&<FooterCMSEditor footer={draft.footer} onFooterChange={upd} />}
        {section==='payment'&&(<>
          <h2 style={{fontSize:20,fontWeight:900,color:'#111827',marginBottom:4}}>Payment Settings</h2>
          <p style={{fontSize:13,color:'#6b7280',marginBottom:20}}>
            🇹🇭 Thai site uses <strong>PromptPay</strong> · 🌍 English site uses <strong>PayPal</strong> (payment link)
          </p>

          {/* Bank Transfer (backup, shown under the PromptPay QR at checkout) */}
          <div style={{background:draft.bankTransfer?.enabled?'#f0fdf4':'white',border:`1.5px solid ${draft.bankTransfer?.enabled?'#86efac':'#f3f4f6'}`,borderRadius:14,padding:'18px 20px',marginBottom:20,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
              <span style={{fontSize:18}}>🏦</span>
              <span style={{fontSize:15,fontWeight:800,color:'#111827'}}>Bank Transfer (backup)</span>
              {draft.bankTransfer?.enabled&&<span style={{fontSize:11,fontWeight:800,background:'#16a34a',color:'white',borderRadius:6,padding:'2px 8px',letterSpacing:0.5}}>ON</span>}
            </div>
            <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>When enabled, the Thai PromptPay checkout shows these bank details as a small "Can't scan the QR?" card under the QR. Same flow — customers still upload a slip for admin approval.</p>
            <label style={{display:'flex',alignItems:'center',gap:12,cursor:'pointer',background:draft.bankTransfer?.enabled?'#dcfce7':'#f9fafb',border:`1.5px solid ${draft.bankTransfer?.enabled?'#86efac':'#e5e7eb'}`,borderRadius:10,padding:'12px 16px',width:'fit-content',marginBottom:draft.bankTransfer?.enabled?14:0}}>
              <input type="checkbox" checked={!!draft.bankTransfer?.enabled} onChange={e=>setDraft((d:any)=>({...d,bankTransfer:{...d.bankTransfer,enabled:e.target.checked}}))} style={{width:18,height:18,accentColor:'#16a34a'}} />
              <span style={{fontSize:14,fontWeight:800,color:draft.bankTransfer?.enabled?'#16a34a':'#374151'}}>
                {draft.bankTransfer?.enabled?'✅ Bank Transfer Enabled':'⚪ Bank Transfer Disabled'}
              </span>
            </label>
            {draft.bankTransfer?.enabled&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <TF label="Bank Name" val={draft.bankTransfer?.bank_name||''} set={v=>setDraft((d:any)=>({...d,bankTransfer:{...d.bankTransfer,bank_name:v}}))} ph="e.g. SCB / Kasikorn" />
                <TF label="Account Name" val={draft.bankTransfer?.account_name||''} set={v=>setDraft((d:any)=>({...d,bankTransfer:{...d.bankTransfer,account_name:v}}))} ph="Account holder name" />
                <div style={{gridColumn:'1/-1'}}><TF label="Account Number" val={draft.bankTransfer?.account_number||''} set={v=>setDraft((d:any)=>({...d,bankTransfer:{...d.bankTransfer,account_number:v}}))} ph="xxx-x-xxxxx-x" /></div>
              </div>
            )}
          </div>

          {/* PayPal toggle */}
          <div style={{background:draft.paypal?.enabled?'#f0fdf4':'white',border:`1.5px solid ${draft.paypal?.enabled?'#86efac':'#f3f4f6'}`,borderRadius:14,padding:'18px 20px',marginBottom:20,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
              <span style={{fontSize:18}}>🅿️</span>
              <span style={{fontSize:15,fontWeight:800,color:'#111827'}}>PayPal Payment Link</span>
              {draft.paypal?.enabled&&<span style={{fontSize:11,fontWeight:800,background:'#16a34a',color:'white',borderRadius:6,padding:'2px 8px',letterSpacing:0.5}}>ON</span>}
            </div>
            <p style={{fontSize:12,color:'#6b7280',margin:'0 0 12px'}}>When enabled, English-site customers see a "Pay with PayPal" button instead of PromptPay. Opens PayPal in a new tab with the order amount pre-filled.</p>
            <label style={{display:'flex',alignItems:'center',gap:12,cursor:'pointer',background:draft.paypal?.enabled?'#dcfce7':'#f9fafb',border:`1.5px solid ${draft.paypal?.enabled?'#86efac':'#e5e7eb'}`,borderRadius:10,padding:'12px 16px',width:'fit-content'}}>
              <input type="checkbox" checked={!!draft.paypal?.enabled} onChange={e=>setDraft((d:any)=>({...d,paypal:{...d.paypal,enabled:e.target.checked}}))} style={{width:18,height:18,accentColor:'#16a34a'}} />
              <span style={{fontSize:14,fontWeight:800,color:draft.paypal?.enabled?'#16a34a':'#374151'}}>
                {draft.paypal?.enabled?'✅ PayPal Enabled for English site':'⚪ PayPal Disabled'}
              </span>
            </label>
          </div>

          {/* PayPal.me username */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{fontSize:14,fontWeight:800,color:'#374151',marginBottom:14}}>🔗 PayPal.me Username</div>
            <TF label="PayPal.me Username" val={draft.paypal?.username||''} set={v=>setDraft((d:any)=>({...d,paypal:{...d.paypal,username:v.replace(/^@/,'')}}))} ph="yourpaypalname" />
            {draft.paypal?.username&&(
              <div style={{marginTop:8,background:'#f0fdf4',borderRadius:8,padding:'8px 12px',fontSize:12,color:'#166534'}}>
                🔗 Payment link preview: <strong>paypal.me/{draft.paypal.username}/[amount]USD</strong>
              </div>
            )}
            <p style={{fontSize:11,color:'#9ca3af',marginTop:8}}>Your PayPal.me username (without @). Customers are sent to this link to complete payment.</p>
          </div>

          {/* Exchange rate */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{fontSize:14,fontWeight:800,color:'#374151',marginBottom:14}}>💱 THB → USD Exchange Rate</div>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
              <span style={{fontSize:13,color:'#374151',fontWeight:600}}>1 USD =</span>
              <input type="number" value={draft.paypal?.usd_rate||35} min={1} step={0.5}
                onChange={e=>setDraft((d:any)=>({...d,paypal:{...d.paypal,usd_rate:parseFloat(e.target.value)||35}}))}
                style={{width:90,padding:'8px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:14,fontWeight:700,fontFamily:'inherit'}} />
              <span style={{fontSize:13,color:'#374151',fontWeight:600}}>THB</span>
            </div>
            <p style={{fontSize:11,color:'#9ca3af'}}>Used to convert the order total to USD for the PayPal link. Update when the exchange rate changes.</p>
          </div>

          {/* PayPal email */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',marginBottom:16,boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{fontSize:14,fontWeight:800,color:'#374151',marginBottom:14}}>📧 PayPal Email (for reference)</div>
            <TF label="PayPal Email" val={draft.paypal?.email||''} set={v=>setDraft((d:any)=>({...d,paypal:{...d.paypal,email:v}}))} ph="your@paypal.com" />
            <p style={{fontSize:11,color:'#9ca3af',marginTop:4}}>Shown in confirmation email so customers know who they paid.</p>
          </div>

          {/* Custom instructions */}
          <div style={{background:'white',border:'1.5px solid #f3f4f6',borderRadius:14,padding:'18px 20px',boxShadow:'0 1px 4px rgba(0,0,0,0.04)'}}>
            <div style={{fontSize:14,fontWeight:800,color:'#374151',marginBottom:14}}>📝 Extra Instructions (optional)</div>
            <textarea value={draft.paypal?.instructions||''} onChange={e=>setDraft((d:any)=>({...d,paypal:{...d.paypal,instructions:e.target.value}}))}
              rows={3} placeholder="e.g. Please include your order number in the PayPal note."
              style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #e5e7eb',fontSize:13,fontFamily:'inherit',resize:'vertical' as const,boxSizing:'border-box' as const}} />
            <p style={{fontSize:11,color:'#9ca3af',marginTop:6}}>Shown below the PayPal button and included in the confirmation email.</p>
          </div>
        </>)}
      </div>
    </div>
  );
}

// ── Custom Email Box ─────────────────────────────────────────────────────────
function CustomEmailBox({ orderId, customerEmail, onSent }: { orderId: string; customerEmail: string; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState('');

  const send = async () => {
    if (!subject.trim() || !message.trim()) { setResult('⚠️ Subject and message are required.'); return; }
    if (!confirm(`Send email to ${customerEmail}?\n\nSubject: ${subject}`)) return;
    setSending(true); setResult('');
    try {
      const token = localStorage.getItem('fluffy_token');
      const res = await fetch(`/api/orders?action=custom-email&id=${orderId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ subject, message }),
      });
      // Safe parse — Vercel may return non-JSON on timeout even if the email sent
      let data: any = null;
      try { data = await res.json(); } catch {}
      if (data?.error) { setResult(`⚠️ ${data.error}`); }
      else { setResult('✓ Email sent!'); setSubject(''); setMessage(''); onSent(); }
    } catch { setResult('⚠️ Network error.'); }
    setSending(false);
  };

  return (
    <div style={{ marginTop: 14, borderTop: '1px solid #f3f4f6', paddingTop: 14 }}>
      <button onClick={() => { setOpen(v => !v); setResult(''); }}
        style={{ width: '100%', textAlign: 'left' as const, background: open ? '#fdf2f8' : '#f9fafb', border: `1.5px solid ${open ? '#f9a8d4' : '#e5e7eb'}`, borderRadius: 10, padding: '9px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: open ? '#be185d' : '#374151', fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>✉️ Send Message to Customer</span>
        <span style={{ fontSize: 10, opacity: 0.6 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
          <div style={{ fontSize: 11, color: '#9ca3af' }}>To: {customerEmail}</div>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 12, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }} />
          <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Message body..."
            rows={5} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 12, outline: 'none', fontFamily: 'inherit', resize: 'vertical' as const, boxSizing: 'border-box' as const }} />
          {result && <div style={{ fontSize: 12, fontWeight: 600, color: result.startsWith('✓') ? '#059669' : '#dc2626' }}>{result}</div>}
          <button onClick={send} disabled={sending}
            style={{ padding: '9px', background: sending ? '#f9a8d4' : '#f472b6', color: 'white', border: 'none', cursor: sending ? 'not-allowed' : 'pointer', borderRadius: 10, fontSize: 12, fontWeight: 700, fontFamily: 'inherit' }}>
            {sending ? 'Sending...' : '📤 Send Email'}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Footer text field — defined OUTSIDE to prevent focus loss on re-renders ──
function FooterTextField({ label, value, onChange, onBlur, placeholder }: {
  label: string; value: string; onChange: (v: string) => void;
  onBlur?: () => void; placeholder?: string;
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>{label}</label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        style={{ width: '100%', padding: '9px 13px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }}
        onFocus={e => e.target.style.borderColor = P}
      />
    </div>
  );
}

// ── Footer CMS Editor ────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 9);

function FooterCMSEditor({ footer, onFooterChange }: { footer: FooterConfig; onFooterChange: (k: any, v: any) => void }) {
  // Local state for text fields — prevents focus loss from prop re-renders
  const [description, setDescription] = useState(footer.description || '');
  const [descriptionTh, setDescriptionTh] = useState(footer.description_th || '');
  const [copyright, setCopyright]     = useState(footer.copyright || '');
  const [copyrightTh, setCopyrightTh] = useState(footer.copyright_th || '');
  const [trustBadges, setTrustBadges] = useState(footer.trustBadges || '');
  const [trustBadgesTh, setTrustBadgesTh] = useState(footer.trustBadges_th || '');
  const [cmsPages, setCmsPages] = useState<any[]>([]);
  useEffect(() => {
    api.getPages().then((d:any) => setCmsPages(Array.isArray(d) ? d.filter((p:any) => p.status==='published') : []));
  }, []);

  const [editingCol, setEditingCol]   = useState<string | null>(null);
  const [editingLink, setEditingLink] = useState<{ colId: string; linkId: string } | null>(null);

  // Flush local text to parent (only on blur)
  const flushText = useCallback(() => {
    onFooterChange('footer', { ...footer, description, description_th: descriptionTh||undefined, copyright, copyright_th: copyrightTh||undefined, trustBadges, trustBadges_th: trustBadgesTh||undefined });
  }, [footer, description, descriptionTh, copyright, copyrightTh, trustBadges, trustBadgesTh, onFooterChange]);

  // Column/link operations (non-text, no focus issue)
  const updCol = useCallback((updates: Partial<FooterConfig>) => {
    onFooterChange('footer', { ...footer, description, description_th: descriptionTh||undefined, copyright, copyright_th: copyrightTh||undefined, trustBadges, trustBadges_th: trustBadgesTh||undefined, ...updates });
  }, [footer, description, descriptionTh, copyright, copyrightTh, trustBadges, trustBadgesTh, onFooterChange]);

  const addColumn = () => {
    const col: FooterColumn = { id: uid(), title: 'New Column', links: [] };
    updCol({ columns: [...footer.columns, col] });
    setEditingCol(col.id);
  };

  const updateColumn = useCallback((colId: string, updates: Partial<FooterColumn>) => {
    updCol({ columns: footer.columns.map(c => c.id === colId ? { ...c, ...updates } : c) });
  }, [footer.columns, updCol]);

  const deleteColumn = useCallback((colId: string) => {
    if (!confirm('Delete this column?')) return;
    updCol({ columns: footer.columns.filter(c => c.id !== colId) });
    if (editingCol === colId) setEditingCol(null);
  }, [footer.columns, editingCol, updCol]);

  const addLink = useCallback((colId: string) => {
    const link: FooterLink = { id: uid(), label: 'New Link', url: '/', newTab: false, enabled: true };
    updateColumn(colId, { links: [...(footer.columns.find(c => c.id === colId)?.links || []), link] });
    setEditingLink({ colId, linkId: link.id });
  }, [footer.columns, updateColumn]);

  const updateLink = (colId: string, linkId: string, updates: Partial<FooterLink>) => {
    updateColumn(colId, {
      links: (footer.columns.find(c => c.id === colId)?.links || []).map(l => l.id === linkId ? { ...l, ...updates } : l),
    });
  };

  const deleteLink = (colId: string, linkId: string) => {
    updateColumn(colId, {
      links: (footer.columns.find(c => c.id === colId)?.links || []).filter(l => l.id !== linkId),
    });
    if (editingLink?.linkId === linkId) setEditingLink(null);
  };

  const moveColumn = useCallback((colId: string, dir: number) => {
    const cols = [...footer.columns];
    const i = cols.findIndex(c => c.id === colId);
    const j = i + dir;
    if (j < 0 || j >= cols.length) return;
    [cols[i], cols[j]] = [cols[j], cols[i]];
    updCol({ columns: cols });
  }, [footer.columns, updCol]);

  const moveLink = (colId: string, linkId: string, dir: number) => {
    const col = footer.columns.find(c => c.id === colId);
    if (!col) return;
    const links = [...col.links];
    const i = links.findIndex(l => l.id === linkId);
    const j = i + dir;
    if (j < 0 || j >= links.length) return;
    [links[i], links[j]] = [links[j], links[i]];
    updateColumn(colId, { links });
  };

  // Field inputs use FooterTextField component (defined outside) to prevent focus loss

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 900, color: '#111827', marginBottom: 4 }}>Footer CMS</h2>
      <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>Edit footer content and links</p>

      {/* Global settings — local state to prevent focus loss */}
      <div style={{ ...card, padding: 20, marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, fontWeight: 800, color: '#111827', margin: '0 0 14px' }}>Global Settings</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <FooterTextField label="Description (EN)" value={description} onChange={setDescription} onBlur={flushText} placeholder="Store description..." />
          <FooterTextField label="Description (TH)" value={descriptionTh} onChange={setDescriptionTh} onBlur={flushText} placeholder="คำอธิบายร้านค้า (ไม่บังคับ)" />
          <FooterTextField label="Copyright Text (EN)" value={copyright} onChange={setCopyright} onBlur={flushText} placeholder="© 2026 Fluffy Pub. Made with 💕" />
          <FooterTextField label="Copyright Text (TH)" value={copyrightTh} onChange={setCopyrightTh} onBlur={flushText} placeholder="ภาษาไทย (ไม่บังคับ)" />
          <FooterTextField label="Trust Badges (EN)" value={trustBadges} onChange={setTrustBadges} onBlur={flushText} placeholder="🔒 Secure · ⚡ Downloads · 💯 Guaranteed" />
          <FooterTextField label="Trust Badges (TH)" value={trustBadgesTh} onChange={setTrustBadgesTh} onBlur={flushText} placeholder="ภาษาไทย (ไม่บังคับ)" />
        </div>
      </div>

      {/* Columns */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 800, color: '#111827', margin: 0 }}>Footer Columns ({footer.columns.length})</h3>
        <button onClick={addColumn} style={{ background: P, color: 'white', border: 'none', cursor: 'pointer', padding: '8px 16px', borderRadius: 20, fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}>+ Add Column</button>
      </div>

      {footer.columns.map((col, ci) => (
        <div key={col.id} style={{ ...card, padding: 18, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {editingCol === col.id ? (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input value={col.title} onChange={e => updateColumn(col.id, { title: e.target.value })}
                    style={{ padding: '6px 10px', borderRadius: 8, border: `1.5px solid ${P}`, fontSize: 14, fontWeight: 700, outline: 'none', fontFamily: 'inherit', width: 120 }}
                    onBlur={() => setEditingCol(null)}
                    autoFocus
                    placeholder="EN"
                  />
                  <input value={col.title_th||''} onChange={e => updateColumn(col.id, { title_th: e.target.value||undefined })}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 14, outline: 'none', fontFamily: 'inherit', width: 120 }}
                    onBlur={() => setEditingCol(null)}
                    placeholder="TH (ไม่บังคับ)"
                  />
                </div>
              ) : (
                <span style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>{col.title}{col.title_th ? ` / ${col.title_th}` : ''}</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button onClick={() => setEditingCol(col.id)} style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', fontSize: 11, fontWeight: 600, color: '#374151' }}>Rename</button>
              <button onClick={() => moveColumn(col.id, -1)} disabled={ci === 0} style={{ padding: '4px 8px', borderRadius: 7, border: '1px solid #e5e7eb', background: 'white', cursor: ci === 0 ? 'not-allowed' : 'pointer', opacity: ci === 0 ? 0.4 : 1, fontSize: 11 }}>↑</button>
              <button onClick={() => moveColumn(col.id, 1)} disabled={ci === footer.columns.length - 1} style={{ padding: '4px 8px', borderRadius: 7, border: '1px solid #e5e7eb', background: 'white', cursor: ci === footer.columns.length - 1 ? 'not-allowed' : 'pointer', opacity: ci === footer.columns.length - 1 ? 0.4 : 1, fontSize: 11 }}>↓</button>
              <button onClick={() => deleteColumn(col.id)} style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #fca5a5', background: '#fef2f2', cursor: 'pointer', fontSize: 11, fontWeight: 600, color: '#ef4444' }}>Delete</button>
            </div>
          </div>

          {/* Links */}
          <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
            {col.links.map((link, li) => (
              <div key={link.id} style={{ background: editingLink?.linkId === link.id ? '#fdf2f8' : '#f9fafb', borderRadius: 10, padding: '10px 12px', marginBottom: 8, border: `1px solid ${editingLink?.linkId === link.id ? P + '40' : '#f3f4f6'}` }}>
                {editingLink?.linkId === link.id ? (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 }}>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 3 }}>Label (EN)</label>
                        <input value={link.label} onChange={e => updateLink(col.id, link.id, { label: e.target.value })}
                          style={{ width: '100%', padding: '6px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }} />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 3 }}>Label (TH)</label>
                        <input value={link.label_th||''} onChange={e => updateLink(col.id, link.id, { label_th: e.target.value||undefined })}
                          placeholder="ภาษาไทย (ไม่บังคับ)"
                          style={{ width: '100%', padding: '6px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }} />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 3 }}>URL</label>
                        <input value={link.url} onChange={e => updateLink(col.id, link.id, { url: e.target.value })}
                          placeholder="/products or https://..."
                          style={{ width: '100%', padding: '6px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <label style={{ display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#374151' }}>
                        <input type="checkbox" checked={link.newTab} onChange={e => updateLink(col.id, link.id, { newTab: e.target.checked })} style={{ accentColor: P }} />
                        Open in new tab
                      </label>
                      <label style={{ display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#374151' }}>
                        <input type="checkbox" checked={link.enabled} onChange={e => updateLink(col.id, link.id, { enabled: e.target.checked })} style={{ accentColor: P }} />
                        Enabled
                      </label>
                      <button onClick={() => setEditingLink(null)} style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: 8, border: `1px solid ${P}`, background: P, color: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Done</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: link.enabled ? '#374151' : '#9ca3af' }}>{link.label}</span>
                    <span style={{ fontSize: 11, color: '#9ca3af' }}>{link.url}</span>
                    {!link.enabled && <span style={{ fontSize: 10, background: '#f3f4f6', color: '#9ca3af', borderRadius: 4, padding: '1px 6px' }}>Off</span>}
                    {link.newTab && <span style={{ fontSize: 10, background: '#dbeafe', color: '#2563eb', borderRadius: 4, padding: '1px 6px' }}>↗</span>}
                    <button onClick={() => moveLink(col.id, link.id, -1)} disabled={li === 0} style={{ padding: '2px 6px', borderRadius: 5, border: '1px solid #e5e7eb', background: 'white', cursor: li === 0 ? 'not-allowed' : 'pointer', opacity: li === 0 ? 0.4 : 1, fontSize: 10 }}>↑</button>
                    <button onClick={() => moveLink(col.id, link.id, 1)} disabled={li === col.links.length - 1} style={{ padding: '2px 6px', borderRadius: 5, border: '1px solid #e5e7eb', background: 'white', cursor: li === col.links.length - 1 ? 'not-allowed' : 'pointer', opacity: li === col.links.length - 1 ? 0.4 : 1, fontSize: 10 }}>↓</button>
                    <button onClick={() => setEditingLink({ colId: col.id, linkId: link.id })} style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', fontSize: 11, color: '#374151' }}>Edit</button>
                    <button onClick={() => deleteLink(col.id, link.id)} style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fef2f2', cursor: 'pointer', fontSize: 11, color: '#ef4444' }}>✕</button>
                  </div>
                )}
              </div>
            ))}
            <button onClick={() => addLink(col.id)} style={{ padding: '6px 14px', borderRadius: 10, border: `1.5px dashed ${P}40`, background: '#fdf2f8', color: P, cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit', width: '100%', marginTop: 4 }}>+ Add Link</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// The header and the rows share these widths. With "auto" the empty header cells
// collapsed and every label sat one box too far to the right.
const VARIANT_COLS = '1fr 90px 90px 64px 44px 30px 30px 30px';

// ── Variants Editor ───────────────────────────────────────────────────────────
function VariantsEditor({ variants, onChange, artistDefault, creatorDefault }: { variants: any[]; onChange: (v: any[]) => void; artistDefault: string; creatorDefault: string }) {
  const vuid = () => Math.random().toString(36).slice(2, 9);

  const add = () => onChange([...variants, { id: vuid(), name: '', price_thb: '', price_usd: '', enabled: true, stock: '', stock_quantity: '' }]);
  const update = (id: string, key: string, val: any) => onChange(variants.map(v => v.id === id ? { ...v, [key]: val } : v));
  const del = (id: string) => onChange(variants.filter(v => v.id !== id));
  const move = (i: number, dir: number) => {
    const a = [...variants]; const j = i + dir;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; onChange(a);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
          Product Variants <span style={{ color: '#9ca3af', fontWeight: 400 }}>(each variant has its own price and stock)</span>
        </label>
        <button onClick={add} style={{ padding: '4px 12px', borderRadius: 8, border: `1.5px solid ${P}`, background: '#fdf2f8', color: P, cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'inherit' }}>+ Add Variant</button>
      </div>
      {variants.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: VARIANT_COLS, gap: 6, padding: '0 0 4px', marginBottom: 4 }}>
          <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700, paddingLeft: 10 }}>VARIANT NAME</span>
          <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700, paddingLeft: 18 }}>PRICE ฿</span>
          <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700, paddingLeft: 18 }}>PRICE $</span>
          <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700, textAlign: 'center' as const }}>STOCK</span>
          <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700 }}>ON</span>
        </div>
      )}

      {variants.length === 0 && (
        <div style={{ padding: '12px 16px', background: '#f9fafb', borderRadius: 10, fontSize: 13, color: '#9ca3af', textAlign: 'center' as const }}>
          No variants. Add variants like "สันห่วงปกติ", "สันห่วงเปิดบน", "Digital file" etc.
        </div>
      )}

      {variants.map((v, i) => (
        <div key={v.id} style={{ background: '#f9fafb', borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: VARIANT_COLS, gap: 6, alignItems: 'center' }}>
            <input
              value={v.name}
              onChange={e => update(v.id, 'name', e.target.value)}
              placeholder="e.g. สันห่วงปกติ"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' as const }}
              onFocus={e => e.target.style.borderColor = P}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            />
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }}>฿</span>
              <input type="number" value={v.price_thb||v.price||''} onChange={e => update(v.id, 'price_thb', e.target.value)} placeholder="THB"
                style={{ padding: '7px 6px 7px 18px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 12, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' as const }}
                onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            </div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }}>$</span>
              <input type="number" value={v.price_usd||''} onChange={e => update(v.id, 'price_usd', e.target.value)} placeholder="USD"
                style={{ padding: '7px 6px 7px 18px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 12, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' as const }}
                onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            </div>

            {/* Stock per variant */}
            <div style={{ position: 'relative' }}>
              <input type="number" min="0"
                value={v.stock_quantity !== undefined && v.stock_quantity !== '' ? v.stock_quantity : (v.stock !== undefined && v.stock !== '' ? v.stock : '')}
                onChange={e => { const val = e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value)||0); onChange(variants.map(v2 => v2.id === v.id ? { ...v2, stock_quantity: val, stock: val } : v2)); }}
                placeholder="∞"
                style={{ padding: '7px 6px', borderRadius: 8, border: `1.5px solid ${(v.stock_quantity===0||v.stock===0)?'#fca5a5':'#e5e7eb'}`, fontSize: 12, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' as const, background: (v.stock_quantity===0||v.stock===0)?'#fef2f2':'white' }}
                onFocus={e => e.target.style.borderColor = P}
                onBlur={e => e.target.style.borderColor = (v.stock_quantity===0||v.stock===0)?'#fca5a5':'#e5e7eb'}
                title="Stock quantity for this variant. Leave empty = unlimited. 0 = out of stock." />
              {(v.stock_quantity===0||v.stock===0) && <div style={{fontSize:8,color:'#ef4444',fontWeight:700,textAlign:'center' as const,marginTop:1}}>OUT</div>}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 3, cursor: 'pointer', fontSize: 11, color: '#374151' }}>
              <input type="checkbox" checked={v.enabled !== false} onChange={e => update(v.id, 'enabled', e.target.checked)} style={{ accentColor: P }} />
              On
            </label>
            <button onClick={() => move(i, -1)} disabled={i === 0} style={{ padding: '4px 7px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'white', cursor: i === 0 ? 'not-allowed' : 'pointer', opacity: i === 0 ? 0.4 : 1, fontSize: 11 }}>↑</button>
            <button onClick={() => move(i, 1)} disabled={i === variants.length - 1} style={{ padding: '4px 7px', borderRadius: 6, border: '1px solid #e5e7eb', background: 'white', cursor: i === variants.length - 1 ? 'not-allowed' : 'pointer', opacity: i === variants.length - 1 ? 0.4 : 1, fontSize: 11 }}>↓</button>
            <button onClick={() => del(v.id)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fef2f2', cursor: 'pointer', fontSize: 11, color: '#ef4444' }}>✕</button>
          </div>
          {/* This choice's own amounts. Empty = the product's amount. */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' as const, alignItems: 'center', marginTop: 8, fontSize: 11, color: '#92400e', fontWeight: 700 }}>
            {([['artist_royalty_thb', 'ค่าศิลปิน / Artist ฿', artistDefault], ['creator_thb', 'ค่า Creator ฿', creatorDefault]] as const).map(([key, label, fallback]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {label}
                <input type="number" min="0" value={v[key] ?? ''} onChange={e => update(v.id, key, e.target.value)}
                  placeholder={fallback ? `${fallback}` : '—'}
                  style={{ width: 90, padding: '6px 8px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
              </label>
            ))}
            {Number(v.price_thb) > 0 && v.artist_royalty_thb !== undefined && v.artist_royalty_thb !== '' &&
              <span style={{ fontWeight: 500 }}>ศิลปินได้ {Math.round(Number(v.artist_royalty_thb) / Number(v.price_thb) * 100)}% ของ ฿{v.price_thb}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Language CMS ──────────────────────────────────────────────────────────────
function LanguageCMSTab() {
  const [entries, setEntries] = React.useState<Record<string, {th:string;en:string}>>(() => {
    try {
      const stored = localStorage.getItem('fluffy_translations');
      if (stored) return JSON.parse(stored);
    } catch {}
    return { ...DEFAULT_TRANSLATIONS };
  });
  const [saved, setSaved] = React.useState('');

  const save = () => {
    localStorage.setItem('fluffy_translations', JSON.stringify(entries));
    setSaved('✓ Saved!');
    setTimeout(() => setSaved(''), 2000);
  };

  const upd = (key: string, lang: 'th'|'en', val: string) => {
    setEntries(e => ({ ...e, [key]: { ...e[key], [lang]: val } }));
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <div>
          <h2 style={{ fontSize:20, fontWeight:900, color:'#111827', margin:0 }}>🌐 Language CMS</h2>
          <p style={{ fontSize:13, color:'#6b7280', margin:'4px 0 0' }}>Edit all UI text for Thai and English</p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {saved && <span style={{ fontSize:13, color:'#10b981', fontWeight:700 }}>{saved}</span>}
          <button onClick={save} style={{ background:P, color:'white', border:'none', cursor:'pointer', padding:'10px 20px', borderRadius:20, fontSize:14, fontWeight:700, fontFamily:'inherit' }}>Save Changes</button>
        </div>
      </div>

      <div style={{ ...card, padding:16 }}>
        <div style={{ display:'grid', gridTemplateColumns:'140px 1fr 1fr', gap:8, marginBottom:8, padding:'0 8px' }}>
          <span style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textTransform:'uppercase' as const }}>Key</span>
          <span style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textTransform:'uppercase' as const }}>🇹🇭 Thai</span>
          <span style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textTransform:'uppercase' as const }}>🇬🇧 English</span>
        </div>
        {Object.entries(entries).map(([key, val]) => (
          <div key={key} style={{ display:'grid', gridTemplateColumns:'140px 1fr 1fr', gap:8, marginBottom:6, alignItems:'center' }}>
            <span style={{ fontSize:11, color:'#6b7280', fontFamily:'monospace', background:'#f3f4f6', padding:'6px 8px', borderRadius:6 }}>{key}</span>
            <input value={val?.th || ''} onChange={e => upd(key, 'th', e.target.value)}
              style={{ padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', fontFamily:'inherit' }}
              onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            <input value={val?.en || ''} onChange={e => upd(key, 'en', e.target.value)}
              style={{ padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', fontFamily:'inherit' }}
              onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Free Downloads Tab ─────────────────────────────────────────────────────────

function FreeDownloadsTab() {
  const [items, setItems]         = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [editing, setEditing]     = useState<any>(null);   // null = list, {} = new, item = edit
  const [saving, setSaving]       = useState(false);
  const [r2Uploading, setR2Uploading] = useState(false);
  const [msg, setMsg]             = useState('');

  // Form state
  const [titleEn, setTitleEn]         = useState('');
  const [titleTh, setTitleTh]         = useState('');
  const [slug, setSlug]               = useState('');
  const [coverUrl, setCoverUrl]       = useState('');
  const [descEn, setDescEn]           = useState('');
  const [descTh, setDescTh]           = useState('');
  const [highlight, setHighlight]     = useState('');
  const [category, setCategory]       = useState('');
  const [keywords, setKeywords]       = useState('');
  const [sortOrder, setSortOrder]     = useState(0);
  const [fileType, setFileType]       = useState('');
  const [r2Key, setR2Key]             = useState('');
  const [r2FileName, setR2FileName]   = useState('');
  const [fileSize, setFileSize]       = useState(0);
  const [status, setStatus]           = useState<'draft'|'published'>('draft');
  const [artistId, setArtistId]       = useState('');
  const [artists, setArtists]         = useState<any[]>([]);

  const load = () => api.getFreeDownloads().then(d => { setItems(Array.isArray(d) ? d : []); setLoading(false); });
  useEffect(() => {
    load();
    api.getArtistsFresh().then((d: any) => { if (Array.isArray(d)) setArtists(d); });
  }, []);

  const resetForm = (item?: any) => {
    setTitleEn(item?.title_en || '');
    setTitleTh(item?.title_th || '');
    setSlug(item?.slug || '');
    setCoverUrl(item?.cover_image_url || '');
    setDescEn(item?.description_en || '');
    setDescTh(item?.description_th || '');
    setHighlight(item?.highlight || '');
    setCategory(item?.category || '');
    setKeywords((item?.keywords || []).join(', '));
    setSortOrder(item?.sort_order || 0);
    setFileType(item?.file_type || '');
    setR2Key(item?.r2_key || '');
    setR2FileName(item?.r2_file_name || '');
    setFileSize(item?.file_size || 0);
    setStatus(item?.status || 'draft');
    setArtistId(item?.artist_id || '');
  };

  const startNew  = () => { resetForm(); setEditing({}); setMsg(''); };
  const startEdit = (item: any) => { resetForm(item); setEditing(item); setMsg(''); };
  const cancel    = () => { setEditing(null); setMsg(''); };

  const uploadR2File = async (file: File) => {
    setR2Uploading(true);
    setMsg('');
    try {
      const token = localStorage.getItem('fluffy_token') || '';
      const presignRes = await fetch('/api/upload?action=r2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fileName: file.name, fileType: file.type, fileSize: file.size }),
      });
      const presign = await presignRes.json();
      if (presign.error) { setMsg('⚠️ ' + presign.error); setR2Uploading(false); return; }
      const putRes = await fetch(presign.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      if (!putRes.ok) { setMsg('⚠️ Upload failed: ' + putRes.status); setR2Uploading(false); return; }
      setR2Key(presign.r2Key);
      setR2FileName(file.name);
      setFileSize(file.size);
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      setFileType(ext === 'pdf' ? 'pdf' : ext === 'zip' ? 'zip' : ext);
      setMsg('✓ File uploaded: ' + file.name);
    } catch (e: any) {
      setMsg('⚠️ ' + e.message);
    }
    setR2Uploading(false);
  };

  const save = async () => {
    if (!titleEn.trim()) { setMsg('⚠️ Title (EN) is required'); return; }
    setSaving(true); setMsg('');
    const payload = {
      title_en: titleEn.trim(), title_th: titleTh.trim() || null,
      slug: slug.trim() || undefined,
      cover_image_url: coverUrl.trim() || null,
      description_en: descEn.trim() || null, description_th: descTh.trim() || null,
      highlight: highlight.trim() || null, category: category.trim() || null,
      keywords: keywords.split(',').map(s => s.trim()).filter(Boolean),
      sort_order: sortOrder,
      file_type: fileType || null, r2_key: r2Key || null,
      r2_file_name: r2FileName || null, file_size: fileSize || null,
      status, artist_id: artistId || null,
    };
    const res = editing?.id
      ? await api.updateFreeDownload(editing.id, payload)
      : await api.createFreeDownload(payload);
    if (res.error) { setMsg('⚠️ ' + res.error); setSaving(false); return; }
    await load();
    setEditing(null);
    setMsg('');
    setSaving(false);
  };

  const del = async (id: string, titleEn: string) => {
    if (!confirm(`Delete "${titleEn}"? This cannot be undone.`)) return;
    const res = await api.deleteFreeDownload(id);
    if (res.error) { setMsg('⚠️ ' + res.error); return; }
    await load();
  };

  const toggleStatus = async (item: any) => {
    const newStatus = item.status === 'published' ? 'draft' : 'published';
    await api.updateFreeDownload(item.id, { status: newStatus });
    await load();
  };

  const inp = (label: string, val: string, set: (v: string) => void, placeholder = '') => (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 4 }}>{label}</label>
      <input value={val} onChange={e => set(e.target.value)} placeholder={placeholder}
        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }}
        onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
    </div>
  );

  const txta = (label: string, val: string, set: (v: string) => void, rows = 3) => (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 4 }}>{label}</label>
      <textarea value={val} onChange={e => set(e.target.value)} rows={rows}
        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const, resize: 'vertical' as const }}
        onFocus={e => e.target.style.borderColor = P} onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
    </div>
  );

  // ── Form ──
  if (editing !== null) return (
    <div style={{ padding: 24, maxWidth: 640 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#111827', margin: 0 }}>
          {editing?.id ? 'Edit Free Download' : 'New Free Download'}
        </h2>
        <button onClick={cancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20 }}>✕</button>
      </div>

      {/* Basic info */}
      <div style={{ ...card, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', marginBottom: 12 }}>BASIC INFORMATION</div>
        {inp('Title EN *', titleEn, setTitleEn, 'English title')}
        {inp('Title TH', titleTh, setTitleTh, 'ชื่อภาษาไทย')}
        {inp('Slug', slug, setSlug, 'auto-generated if empty')}
        <div style={{ marginBottom: 12 }}>
          <ImageUpload label="Cover Image" value={coverUrl} onChange={setCoverUrl} folder="uploads" hint="Recommended: 800×600px" />
        </div>
        {txta('Highlight / Summary', highlight, setHighlight, 2)}
        {txta('Description EN', descEn, setDescEn, 4)}
        {txta('Description TH', descTh, setDescTh, 4)}
        {inp('Category', category, setCategory, 'e.g. Illustration, Fonts')}
        {inp('Keywords (comma-separated)', keywords, setKeywords, 'procreate, brush, free')}
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Sort Order</label>
          <input type="number" value={sortOrder} onChange={e => setSortOrder(parseInt(e.target.value) || 0)}
            style={{ width: 100, padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit' }} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 4 }}>Artist</label>
          <select value={artistId} onChange={e => setArtistId(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, outline: 'none', fontFamily: 'inherit', background: 'white' }}>
            <option value="">— No artist —</option>
            {artists.map((a: any) => (
              <option key={a.id} value={a.id}>{a.display_name || a.name || a.slug}</option>
            ))}
          </select>
        </div>
      </div>

      {/* File upload */}
      <div style={{ ...card, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', marginBottom: 12 }}>FILE (PDF / ZIP)</div>
        {r2Key ? (
          <div style={{ background: '#f0fdf4', borderRadius: 10, padding: '12px 14px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>{fileType === 'pdf' ? '📄' : fileType === 'png' ? '🖼️' : '🗜️'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#065f46', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{r2FileName}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{fileType?.toUpperCase()} · {fileSize ? (fileSize / 1024 / 1024).toFixed(2) + ' MB' : ''}</div>
            </div>
            <label style={{ cursor: r2Uploading ? 'not-allowed' : 'pointer' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: P, cursor: 'pointer' }}>Replace</span>
              <input type="file" accept=".pdf,.zip,.png" style={{ display: 'none' }} disabled={r2Uploading}
                onChange={e => { const f = e.target.files?.[0]; if (f) uploadR2File(f); e.target.value = ''; }} />
            </label>
          </div>
        ) : (
          <label style={{ cursor: r2Uploading ? 'not-allowed' : 'pointer', display: 'block' }}>
            <div style={{ background: r2Uploading ? '#f3f4f6' : 'white', border: `2px dashed ${r2Uploading ? '#d1d5db' : '#93c5fd'}`, borderRadius: 10, padding: '16px', textAlign: 'center' as const, fontSize: 13, color: r2Uploading ? '#9ca3af' : '#2563eb', fontWeight: 700 }}>
              {r2Uploading ? '⏳ Uploading...' : '📤 Upload PDF, ZIP or PNG'}
            </div>
            <input type="file" accept=".pdf,.zip,.png" style={{ display: 'none' }} disabled={r2Uploading}
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadR2File(f); e.target.value = ''; }} />
          </label>
        )}
      </div>

      {/* Status */}
      <div style={{ ...card, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', marginBottom: 12 }}>STATUS</div>
        <div style={{ display: 'flex', gap: 10 }}>
          {(['draft', 'published'] as const).map(s => (
            <button key={s} onClick={() => setStatus(s)}
              style={{ padding: '8px 20px', borderRadius: 10, border: `2px solid ${status === s ? P : '#e5e7eb'}`, background: status === s ? P + '10' : 'white', color: status === s ? P : '#6b7280', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
              {s === 'published' ? '✅ Published' : '📝 Draft'}
            </button>
          ))}
        </div>
      </div>

      {msg && <div style={{ borderRadius: 10, padding: '9px 13px', marginBottom: 12, fontSize: 13, fontWeight: 600, background: msg.startsWith('✓') ? '#d1fae5' : '#fee2e2', color: msg.startsWith('✓') ? '#065f46' : '#dc2626' }}>{msg}</div>}

      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={save} disabled={saving}
          style={{ flex: 1, padding: '11px', background: saving ? P + '88' : P, color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
          {saving ? 'Saving…' : editing?.id ? 'Save Changes' : 'Create'}
        </button>
        <button onClick={cancel}
          style={{ padding: '11px 20px', background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#6b7280', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
          Cancel
        </button>
      </div>
    </div>
  );

  // ── List ──
  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#111827', margin: 0 }}>⬇️ Free Downloads</h2>
        <button onClick={startNew}
          style={{ background: P, color: 'white', border: 'none', cursor: 'pointer', padding: '9px 18px', borderRadius: 10, fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}>
          + Add New
        </button>
      </div>

      {msg && <div style={{ borderRadius: 10, padding: '9px 13px', marginBottom: 16, fontSize: 13, fontWeight: 600, background: msg.startsWith('✓') ? '#d1fae5' : '#fee2e2', color: msg.startsWith('✓') ? '#065f46' : '#dc2626' }}>{msg}</div>}

      {loading && <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>Loading…</div>}

      {!loading && items.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: 'white', borderRadius: 16, color: '#9ca3af' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
          <div style={{ fontWeight: 700 }}>No free downloads yet. Click "+ Add New" to create one.</div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 10 }}>
        {items.map(item => (
          <div key={item.id} style={{ ...card, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Cover thumbnail */}
            {item.cover_image_url
              ? <img src={item.cover_image_url} alt={item.title_en} style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
              : <div style={{ width: 56, height: 56, borderRadius: 8, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
                  {item.file_type === 'pdf' ? '📄' : item.file_type === 'png' ? '🖼️' : '🗜️'}
                </div>
            }

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: '#111827', fontSize: 14, marginBottom: 2 }}>{item.title_en}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' as const }}>
                {item.file_type && (
                  <span style={{ fontSize: 11, fontWeight: 700, background: item.file_type === 'pdf' ? '#fee2e2' : item.file_type === 'png' ? '#f3e8ff' : '#dbeafe', color: item.file_type === 'pdf' ? '#dc2626' : item.file_type === 'png' ? '#7c3aed' : '#1d4ed8', borderRadius: 5, padding: '1px 6px' }}>
                    {item.file_type.toUpperCase()}
                  </span>
                )}
                {item.category && <span style={{ fontSize: 11, color: '#9ca3af' }}>{item.category}</span>}
                <span style={{ fontSize: 11, color: '#9ca3af' }}>⬇️ {item.download_count || 0} downloads</span>
                {item.last_download_at && (
                  <span style={{ fontSize: 11, color: '#9ca3af' }}>
                    · Last: {new Date(item.last_download_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>

            {/* Status toggle */}
            <button onClick={() => toggleStatus(item)}
              style={{ padding: '5px 12px', borderRadius: 20, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', background: item.status === 'published' ? '#d1fae5' : '#f3f4f6', color: item.status === 'published' ? '#059669' : '#9ca3af' }}>
              {item.status === 'published' ? '✅ Live' : '📝 Draft'}
            </button>

            {/* Actions */}
            <button onClick={() => startEdit(item)}
              style={{ padding: '6px 14px', borderRadius: 8, border: '1.5px solid #e5e7eb', background: 'white', color: '#374151', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              Edit
            </button>
            <button onClick={() => del(item.id, item.title_en)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1.5px solid #fca5a5', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Artist Payouts ─────────────────────────────────────────────────────────

const PAID_STATUSES_PAYOUT = new Set(['paid','packing','shipped','delivered']);

function calcPayoutBreakdown(orders: any[], productMap: Map<string,any>, month: number, year: number) {
  let physicalQty = 0, physicalEarningTHB = 0;
  let digitalQtyTHB = 0, digitalGrossTHB = 0, digitalEarningTHB = 0;
  let digitalQtyUSD = 0, digitalGrossUSD = 0, digitalEarningUSD = 0;

  for (const o of orders) {
    if (!PAID_STATUSES_PAYOUT.has(o.payment_status || o.paymentStatus) || o.status === 'cancelled') continue;
    const d = new Date(o.created_at || o.createdAt || 0);
    if (d.getMonth() + 1 !== month || d.getFullYear() !== year) continue;
    const isUSD = o.currency === 'USD';
    for (const i of (o.items || [])) {
      const qty = i.qty || 1;
      const isDigital = (i.optionType || i.type) === 'digital';
      const product = productMap.get(i.productId || i.product_id || '');
      if (isDigital) {
        const pct = (product?.digital_artist_royalty_percent ?? defaultDigitalRoyaltyPct(o.created_at || o.createdAt)) / 100;
        if (isUSD) {
          const unit = i.unitPriceUSD ?? i.price_usd ?? 0;
          digitalQtyUSD += qty;
          digitalGrossUSD += unit * qty;
          digitalEarningUSD += unit * pct * qty;
        } else {
          const unit = i.unitPriceTHB ?? i.price_thb ?? 0;
          digitalQtyTHB += qty;
          digitalGrossTHB += unit * qty;
          digitalEarningTHB += unit * pct * qty;
        }
      } else {
        const royalty = royaltyPerItem(product, i.optionId);
        physicalQty += qty;
        physicalEarningTHB += royalty * qty;
      }
    }
  }
  return {
    physicalQty, physicalEarningTHB,
    digitalQtyTHB, digitalGrossTHB, digitalEarningTHB,
    digitalQtyUSD, digitalGrossUSD, digitalEarningUSD,
    totalEarningTHB: physicalEarningTHB + digitalEarningTHB,
    totalEarningUSD: digitalEarningUSD,
  };
}

function ArtistPayoutsTab() {
  const now = new Date();
  const [artists, setArtists] = useState<any[]>([]);
  const [selArtist, setSelArtist] = useState('');
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [payouts, setPayouts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [calcLoading, setCalcLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [delConfirm, setDelConfirm] = useState<string|null>(null);
  const [msg, setMsg] = useState('');
  const [payAcct, setPayAcct] = useState<any>(null);

  // Form fields — editable by admin
  const [editId, setEditId] = useState<string|null>(null);
  const [fCalcTHB, setFCalcTHB] = useState('');
  const [fCalcUSD, setFCalcUSD] = useState('');
  const [fPaidTHB, setFPaidTHB] = useState('');
  const [fPaidUSD, setFPaidUSD] = useState('');
  const [fRate, setFRate] = useState('');
  const [fStatus, setFStatus] = useState('pending');
  const [fNote, setFNote] = useState('');
  const [fProof, setFProof] = useState('');
  const [fPaidAt, setFPaidAt] = useState('');
  const [proofUploading, setProofUploading] = useState(false);

  // External sales state
  const [externalSales, setExternalSales] = useState<any[]>([]);
  const [extLocked, setExtLocked]         = useState(false);
  const [showExtForm, setShowExtForm]     = useState(false);
  const [editExtIdx, setEditExtIdx]       = useState<number|null>(null);
  const [extCh, setExtCh]                 = useState('tiktok');
  const [extProd, setExtProd]             = useState('');
  const [extQty, setExtQty]               = useState('1');
  const [extGross, setExtGross]           = useState('');
  const [extNet, setExtNet]               = useState('');
  const [extRoyalty, setExtRoyalty]       = useState('');
  const [extNote, setExtNote]             = useState('');

  const CH_LABELS: Record<string,string> = { tiktok:'TikTok', shopee:'Shopee', other:'Other' };

  const resetExtForm = () => {
    setShowExtForm(false); setEditExtIdx(null);
    setExtCh('tiktok'); setExtProd(''); setExtQty('1');
    setExtGross(''); setExtNet(''); setExtRoyalty(''); setExtNote('');
  };

  const extTotal = externalSales.reduce((s,i) => s + (Number(i.royalty_amount) || 0), 0);
  const extByChannel = (ch: string) => externalSales.filter(i=>i.channel===ch).reduce((s,i)=>s+(Number(i.royalty_amount)||0), 0);

  const months = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const years = Array.from({ length: 4 }, (_,i) => now.getFullYear() - i);

  useEffect(() => { api.getArtistsFresh().then((a: any) => setArtists(Array.isArray(a) ? a : [])); }, []);

  // When artist changes: load their orders + products for calculation
  useEffect(() => {
    if (!selArtist) { setOrders([]); setProducts([]); setPayouts([]); setPayAcct(null); return; }
    api.getPayoutAccount(selArtist).then((d:any) => setPayAcct(d && !d.error ? d : null)).catch(() => setPayAcct(null));
    setCalcLoading(true);
    Promise.all([
      (api as any).getArtistOrdersForAdmin(selArtist),
      api.getMyProducts ? fetch(`/api/products?mine=1`, { headers: { Authorization: `Bearer ${localStorage.getItem('fluffy_token')}` } }).then(r => r.json()) : Promise.resolve([]),
      api.getArtistPayouts(selArtist),
    ]).then(([ords, prods, pays]: any[]) => {
      setOrders(Array.isArray(ords) ? ords : []);
      // fetch products by artist_id via admin endpoint. Deleted ones are included:
      // their past sales still have to be paid at their own royalty.
      fetch(`/api/products?admin=1&include_deleted=1`, { headers: { Authorization: `Bearer ${localStorage.getItem('fluffy_token')}` } })
        .then(r => r.json()).then((allProds: any[]) => {
          setProducts(Array.isArray(allProds) ? allProds.filter((p: any) => p.artist_id === selArtist) : []);
        });
      setPayouts(Array.isArray(pays) ? pays : []);
      setCalcLoading(false);
    }).catch(() => setCalcLoading(false));
  }, [selArtist]);

  const productMap = new Map((products as any[]).map((p: any) => [p.id, p]));
  const breakdown = selArtist && orders.length >= 0
    ? calcPayoutBreakdown(orders, productMap, selMonth, selYear)
    : null;

  const grandTotalTHB = (breakdown?.totalEarningTHB ?? 0) + extTotal;

  const thisPayout = payouts.find(p => p.month === selMonth && p.year === selYear);

  // Auto-fill form when month/year changes or breakdown recalculates
  useEffect(() => {
    if (thisPayout) {
      setEditId(thisPayout.id);
      setFCalcTHB(thisPayout.calculated_earning_thb != null ? String(thisPayout.calculated_earning_thb) : breakdown ? String(Math.round(breakdown.totalEarningTHB * 100) / 100) : '');
      setFCalcUSD(thisPayout.calculated_earning_usd != null ? String(thisPayout.calculated_earning_usd) : breakdown ? String(Math.round(breakdown.totalEarningUSD * 10000) / 10000) : '');
      setFPaidTHB(thisPayout.paid_amount_thb != null ? String(thisPayout.paid_amount_thb) : '');
      setFPaidUSD(thisPayout.paid_amount_usd != null ? String(thisPayout.paid_amount_usd) : '');
      setFRate(thisPayout.usd_to_thb_rate != null ? String(thisPayout.usd_to_thb_rate) : '');
      setFStatus(thisPayout.status || 'pending');
      setFNote(thisPayout.payout_note || '');
      setFProof(thisPayout.payout_proof_url || '');
      setFPaidAt(thisPayout.paid_at ? thisPayout.paid_at.slice(0, 10) : '');
      setExternalSales(Array.isArray(thisPayout.external_sales) ? thisPayout.external_sales : []);
      setExtLocked(thisPayout.status === 'paid');
    } else {
      setEditId(null);
      setFCalcTHB(breakdown ? String(Math.round(breakdown.totalEarningTHB * 100) / 100) : '');
      setFCalcUSD(breakdown ? String(Math.round(breakdown.totalEarningUSD * 10000) / 10000) : '');
      setFPaidTHB(''); setFPaidUSD(''); setFRate('');
      setFStatus('pending'); setFNote(''); setFProof(''); setFPaidAt('');
      setExternalSales([]);
      setExtLocked(false);
    }
    resetExtForm();
  }, [selMonth, selYear, selArtist, payouts.length, orders.length]);

  const uploadProof = async (file: File) => {
    setProofUploading(true);
    const result = await api.uploadFile(file, 'payouts');
    if (result.error) setMsg('⚠️ ' + result.error);
    else { setFProof(result.publicUrl); setMsg('✓ Proof uploaded'); }
    setProofUploading(false);
    setTimeout(() => setMsg(''), 3000);
  };

  const save = async () => {
    if (!selArtist) { setMsg('⚠️ Select an artist first'); return; }
    setSaving(true); setMsg('');
    const payload: any = {
      artist_id: selArtist, month: selMonth, year: selYear,
      calculated_earning_thb: parseFloat(fCalcTHB) || 0,
      calculated_earning_usd: parseFloat(fCalcUSD) || 0,
      paid_amount_thb: parseFloat(fPaidTHB) || 0,
      paid_amount_usd: parseFloat(fPaidUSD) || 0,
      usd_to_thb_rate: fRate ? parseFloat(fRate) : null,
      // legacy field = sum of THB + USD equivalent
      calculated_earning: parseFloat(fCalcTHB) || 0,
      paid_amount: parseFloat(fPaidTHB) || 0,
      currency: 'THB',
      status: fStatus,
      payout_note: fNote || null,
      payout_proof_url: fProof || null,
      paid_at: fStatus === 'paid' ? (fPaidAt ? new Date(fPaidAt).toISOString() : new Date().toISOString()) : null,
      // Breakdown snapshot
      ...(breakdown ? {
        physical_qty: breakdown.physicalQty,
        physical_earning_thb: breakdown.physicalEarningTHB,
        digital_qty_thb: breakdown.digitalQtyTHB,
        digital_gross_thb: breakdown.digitalGrossTHB,
        digital_earning_thb: breakdown.digitalEarningTHB,
        digital_qty_usd: breakdown.digitalQtyUSD,
        digital_gross_usd: breakdown.digitalGrossUSD,
        digital_earning_usd: breakdown.digitalEarningUSD,
      } : {}),
      external_sales: externalSales,
    };
    if (editId) payload.id = editId;
    const result = await api.saveArtistPayout(payload);
    if (result.error) setMsg('⚠️ ' + result.error);
    else {
      setMsg('✓ Saved!');
      api.getArtistPayouts(selArtist).then((d: any) => setPayouts(Array.isArray(d) ? d : []));
    }
    setSaving(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const deletePayout = async (id: string) => {
    const res = await (api as any).deleteArtistPayout(id);
    if (res?.error) { setMsg('⚠️ ' + res.error); setDelConfirm(null); return; }
    setDelConfirm(null);
    if (editId === id) { setEditId(null); }
    setMsg('✓ Payout record deleted.');
    api.getArtistPayouts(selArtist).then((d: any) => setPayouts(Array.isArray(d) ? d : []));
    setTimeout(() => setMsg(''), 4000);
  };

  const artistName = artists.find(a => a.id === selArtist)?.name || '';
  const thbFmt = (n: number) => `฿${Number(n||0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const usdFmt = (n: number) => `$${Number(n||0).toFixed(2)}`;

  const usdEquiv = fCalcUSD && fRate ? parseFloat(fCalcUSD) * parseFloat(fRate) : null;

  return (
    <div style={{ padding:24 }}>
      <h1 style={{ fontSize:22, fontWeight:900, color:'#111827', marginBottom:4 }}>💸 Artist Payouts</h1>
      <p style={{ fontSize:13, color:'#6b7280', marginBottom:20 }}>Select an artist and month to auto-calculate earnings from paid orders. Adjust amounts before marking as paid.</p>

      {/* Selector row */}
      <div style={{ ...card, padding:20, marginBottom:20 }}>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12 }}>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Artist *</label>
            <select value={selArtist} onChange={e=>setSelArtist(e.target.value)} style={{ width:'100%', padding:'9px 12px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
              <option value="">Select artist…</option>
              {artists.map(a => <option key={a.id} value={a.id}>{a.username||a.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Month</label>
            <select value={selMonth} onChange={e=>setSelMonth(Number(e.target.value))} style={{ width:'100%', padding:'9px 12px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
              {months.slice(1).map((m,i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Year</label>
            <select value={selYear} onChange={e=>setSelYear(Number(e.target.value))} style={{ width:'100%', padding:'9px 12px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {selArtist && calcLoading && <div style={{ textAlign:'center', padding:32, color:'#9ca3af' }}>⏳ Loading orders…</div>}

      {/* Payout account details (for transferring money) */}
      {selArtist && (
        <div style={{ ...card, padding:16, marginBottom:20, background:'#f8fafc' }}>
          <div style={{ fontSize:13, fontWeight:800, color:'#374151', marginBottom:6 }}>💳 Payout Account</div>
          {payAcct && (payAcct.payout_account_name || payAcct.payout_account_number || payAcct.payout_payment_method) ? (
            <div style={{ fontSize:13, color:'#475569', lineHeight:1.7 }}>
              <div><b>Name:</b> {payAcct.payout_account_name||'—'}</div>
              <div><b>Method:</b> {payAcct.payout_payment_method||'—'}{payAcct.payout_bank_name?` · ${payAcct.payout_bank_name}`:''}</div>
              <div><b>Account / PayPal:</b> {payAcct.payout_account_number||'—'}</div>
              {payAcct.payout_note&&<div><b>Note:</b> {payAcct.payout_note}</div>}
            </div>
          ) : <div style={{ fontSize:13, color:'#9ca3af' }}>This artist hasn't added payout account details yet.</div>}
        </div>
      )}

      {/* Auto-calculated breakdown */}
      {selArtist && !calcLoading && breakdown && (
        <div style={{ ...card, padding:20, marginBottom:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <h3 style={{ fontSize:15, fontWeight:800, color:'#111827', margin:0 }}>
              📊 Auto-Calculated — {artistName} · {months[selMonth]} {selYear}
            </h3>
            <span style={{ fontSize:11, color:'#9ca3af' }}>From paid orders only</span>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:10, marginBottom:16 }}>
            {/* Physical */}
            <div style={{ background:'#fef9c3', borderRadius:12, padding:'12px 14px', border:'1px solid #fde68a' }}>
              <div style={{ fontSize:10, fontWeight:700, color:'#92400e', marginBottom:6 }}>📦 PHYSICAL</div>
              <div style={{ fontSize:12, color:'#374151' }}>Qty: <b>{breakdown.physicalQty}</b></div>
              <div style={{ fontSize:15, fontWeight:900, color:'#78350f', marginTop:4 }}>{thbFmt(breakdown.physicalEarningTHB)}</div>
            </div>
            {/* Digital THB */}
            <div style={{ background:'#f0fdf4', borderRadius:12, padding:'12px 14px', border:'1px solid #bbf7d0' }}>
              <div style={{ fontSize:10, fontWeight:700, color:'#065f46', marginBottom:6 }}>⬇️ DIGITAL (THB)</div>
              <div style={{ fontSize:12, color:'#374151' }}>Qty: <b>{breakdown.digitalQtyTHB}</b> · Gross: <b>{thbFmt(breakdown.digitalGrossTHB)}</b></div>
              <div style={{ fontSize:15, fontWeight:900, color:'#065f46', marginTop:4 }}>{thbFmt(breakdown.digitalEarningTHB)}</div>
            </div>
            {/* Digital USD */}
            <div style={{ background:'#eff6ff', borderRadius:12, padding:'12px 14px', border:'1px solid #bfdbfe' }}>
              <div style={{ fontSize:10, fontWeight:700, color:'#1e40af', marginBottom:6 }}>⬇️ DIGITAL (USD)</div>
              <div style={{ fontSize:12, color:'#374151' }}>Qty: <b>{breakdown.digitalQtyUSD}</b> · Gross: <b>{usdFmt(breakdown.digitalGrossUSD)}</b></div>
              <div style={{ fontSize:15, fontWeight:900, color:'#1e3a8a', marginTop:4 }}>{usdFmt(breakdown.digitalEarningUSD)}</div>
            </div>
            {/* Totals */}
            <div style={{ background:'#fdf4ff', borderRadius:12, padding:'12px 14px', border:'1px solid #e9d5ff' }}>
              <div style={{ fontSize:10, fontWeight:700, color:'#6b21a8', marginBottom:6 }}>💰 TOTAL</div>
              <div style={{ fontSize:15, fontWeight:900, color:'#4c1d95' }}>{thbFmt(breakdown.totalEarningTHB)}</div>
              {breakdown.totalEarningUSD > 0 && <div style={{ fontSize:13, fontWeight:800, color:'#1e3a8a', marginTop:2 }}>{usdFmt(breakdown.totalEarningUSD)}</div>}
            </div>
          </div>
          {breakdown.physicalQty === 0 && breakdown.digitalQtyTHB === 0 && breakdown.digitalQtyUSD === 0 && (
            <div style={{ textAlign:'center', color:'#9ca3af', fontSize:13, padding:'8px 0' }}>No paid orders found for this period.</div>
          )}
        </div>
      )}

      {/* ── B) External Sales (Manual) ─────────────────────── */}
      {selArtist && !calcLoading && (
        <div style={{ ...card, padding:20, marginBottom:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div>
              <h3 style={{ fontSize:15, fontWeight:800, color:'#111827', margin:'0 0 2px' }}>
                🛒 External Sales (Manual)
              </h3>
              <span style={{ fontSize:11, color:'#9ca3af' }}>TikTok, Shopee, Other — {artistName ? `${artistName} · ` : ''}{months[selMonth]} {selYear}</span>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              {extLocked && (
                <button onClick={()=>setExtLocked(false)}
                  style={{ padding:'6px 14px', borderRadius:10, border:'1.5px solid #d97706', background:'#fef3c7', color:'#d97706', cursor:'pointer', fontSize:12, fontWeight:700 }}>
                  🔓 Unlock to edit
                </button>
              )}
              {!extLocked && !showExtForm && (
                <button onClick={()=>{ resetExtForm(); setShowExtForm(true); }}
                  style={{ padding:'6px 14px', borderRadius:10, border:'none', background:P, color:'white', cursor:'pointer', fontSize:12, fontWeight:700 }}>
                  + Add external sale
                </button>
              )}
            </div>
          </div>

          {/* Add / Edit row form */}
          {!extLocked && showExtForm && (
            <div style={{ background:'#f8fafc', borderRadius:12, padding:14, marginBottom:16, border:'1.5px solid #e5e7eb' }}>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))', gap:10, marginBottom:10 }}>
                <div>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Channel *</label>
                  <select value={extCh} onChange={e=>setExtCh(e.target.value)}
                    style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
                    <option value="tiktok">TikTok</option>
                    <option value="shopee">Shopee</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Product *</label>
                  <select value={extProd} onChange={e=>{
                    setExtProd(e.target.value);
                    const prod = products.find((p:any)=>p.id===e.target.value);
                    if (prod?.artist_physical_royalty_thb && extQty) {
                      setExtRoyalty(String(prod.artist_physical_royalty_thb * Number(extQty)));
                    }
                  }} style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
                    <option value="">Select product…</option>
                    {products.filter((p:any) => p.active !== false || p.id === extProd).map((p:any) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Qty *</label>
                  <input type="number" min="1" value={extQty} onChange={e=>{
                    setExtQty(e.target.value);
                    const prod = products.find((p:any)=>p.id===extProd);
                    if (prod?.artist_physical_royalty_thb && e.target.value) {
                      setExtRoyalty(String(prod.artist_physical_royalty_thb * Number(e.target.value)));
                    }
                  }} style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Gross ฿ <span style={{ color:'#9ca3af', fontWeight:400 }}>(opt)</span></label>
                  <input type="number" value={extGross} onChange={e=>setExtGross(e.target.value)} placeholder="—"
                    style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Net ฿ <span style={{ color:'#9ca3af', fontWeight:400 }}>(opt)</span></label>
                  <input type="number" value={extNet} onChange={e=>setExtNet(e.target.value)} placeholder="—"
                    style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
                </div>
                <div>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Royalty ฿ <span style={{ color:'#9ca3af', fontWeight:400 }}>(opt)</span></label>
                  <input type="number" value={extRoyalty} onChange={e=>setExtRoyalty(e.target.value)} placeholder="auto-suggested"
                    style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
                </div>
                <div style={{ gridColumn:'1/-1' }}>
                  <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#374151', marginBottom:3 }}>Note <span style={{ color:'#9ca3af', fontWeight:400 }}>(opt)</span></label>
                  <input value={extNote} onChange={e=>setExtNote(e.target.value)} placeholder="e.g. event sale, bundle discount…"
                    style={{ width:'100%', padding:'7px 10px', borderRadius:8, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
                </div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={()=>{
                  if (!extProd) { alert('Please select a product.'); return; }
                  const prod = products.find((p:any)=>p.id===extProd);
                  const item = {
                    id: editExtIdx !== null ? externalSales[editExtIdx].id : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                    channel: extCh,
                    product_id: extProd,
                    product_name: prod?.title || extProd,
                    qty: Number(extQty) || 0,
                    gross_amount: extGross !== '' ? Number(extGross) : null,
                    net_amount: extNet !== '' ? Number(extNet) : null,
                    royalty_amount: extRoyalty !== '' ? Number(extRoyalty) : null,
                    note: extNote || null,
                  };
                  if (editExtIdx !== null) {
                    setExternalSales((prev:any[]) => { const n=[...prev]; n[editExtIdx]=item; return n; });
                  } else {
                    setExternalSales((prev:any[]) => [...prev, item]);
                  }
                  resetExtForm();
                }} style={{ padding:'7px 18px', borderRadius:10, border:'none', background:P, color:'white', cursor:'pointer', fontSize:13, fontWeight:700 }}>
                  {editExtIdx !== null ? 'Update item' : 'Add item'}
                </button>
                <button onClick={resetExtForm} style={{ padding:'7px 14px', borderRadius:10, border:'1.5px solid #e5e7eb', background:'white', color:'#374151', cursor:'pointer', fontSize:13, fontWeight:600 }}>Cancel</button>
              </div>
            </div>
          )}

          {/* Sales table */}
          {externalSales.length > 0 ? (
            <>
              <div style={{ overflowX:'auto' as const }}>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:500 }}>
                  <thead><tr style={{ background:'#f9fafb', borderBottom:'2px solid #f3f4f6' }}>
                    {['Channel','Product','Qty','Royalty ฿','Note',...(!extLocked?['']:[''])].map(h=>
                      <th key={h} style={{ textAlign:'left', padding:'8px 10px', fontSize:11, color:'#9ca3af', fontWeight:700, whiteSpace:'nowrap' as const }}>{h}</th>
                    )}
                  </tr></thead>
                  <tbody>
                    {(['tiktok','shopee','other'] as const).map(ch => {
                      const rows = externalSales.map((item,idx)=>({item,idx})).filter(({item})=>item.channel===ch);
                      if (!rows.length) return null;
                      return (
                        <React.Fragment key={ch}>
                          <tr><td colSpan={extLocked?5:6} style={{ padding:'6px 10px 2px', fontSize:11, fontWeight:800, color:'#6b7280', background:'#f9fafb', borderBottom:'1px solid #f3f4f6' }}>{CH_LABELS[ch]}</td></tr>
                          {rows.map(({item,idx})=>(
                            <tr key={item.id} style={{ borderBottom:'1px solid #f9fafb' }}>
                              <td style={{ padding:'8px 10px', color:'#374151', width:80 }}></td>
                              <td style={{ padding:'8px 10px', fontWeight:600, color:'#111827' }}>{item.product_name}</td>
                              <td style={{ padding:'8px 10px', color:'#374151', textAlign:'center' as const, width:60 }}>{item.qty}</td>
                              <td style={{ padding:'8px 10px', fontWeight:700, color:'#059669', whiteSpace:'nowrap' as const }}>
                                {item.royalty_amount != null ? thbFmt(item.royalty_amount) : '—'}
                              </td>
                              <td style={{ padding:'8px 10px', color:'#9ca3af', fontSize:12 }}>{item.note || '—'}</td>
                              {!extLocked && (
                                <td style={{ padding:'8px 10px', whiteSpace:'nowrap' as const }}>
                                  <div style={{ display:'flex', gap:6 }}>
                                    <button onClick={()=>{
                                      setEditExtIdx(idx); setExtCh(item.channel); setExtProd(item.product_id||'');
                                      setExtQty(String(item.qty)); setExtGross(item.gross_amount!=null?String(item.gross_amount):'');
                                      setExtNet(item.net_amount!=null?String(item.net_amount):'');
                                      setExtRoyalty(item.royalty_amount!=null?String(item.royalty_amount):'');
                                      setExtNote(item.note||''); setShowExtForm(true);
                                    }} style={{ padding:'4px 10px', borderRadius:8, border:'1px solid #e5e7eb', background:'white', cursor:'pointer', fontSize:12, fontWeight:600 }}>Edit</button>
                                    <button onClick={()=>setExternalSales((prev:any[])=>prev.filter((_,i)=>i!==idx))}
                                      style={{ padding:'4px 10px', borderRadius:8, border:'1px solid #fca5a5', background:'#fef2f2', cursor:'pointer', fontSize:12, fontWeight:700, color:'#dc2626' }}>Del</button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Channel subtotals + grand */}
              <div style={{ display:'flex', flexWrap:'wrap' as const, gap:10, marginTop:14, padding:'12px 14px', background:'#f8fafc', borderRadius:12, border:'1.5px solid #f3f4f6' }}>
                {(['tiktok','shopee','other'] as const).filter(ch=>externalSales.some(i=>i.channel===ch)).map(ch=>(
                  <div key={ch} style={{ fontSize:13 }}>
                    <span style={{ color:'#6b7280' }}>{CH_LABELS[ch]}:</span>{' '}
                    <span style={{ fontWeight:700 }}>{thbFmt(extByChannel(ch))}</span>
                  </div>
                ))}
                <div style={{ marginLeft:'auto', fontSize:14, fontWeight:900, color:'#111827' }}>
                  External total: {thbFmt(extTotal)}
                </div>
              </div>
            </>
          ) : (
            <div style={{ textAlign:'center' as const, color:'#9ca3af', fontSize:13, padding:'20px 0' }}>
              No external sales added yet.{!extLocked && ' Click "+ Add external sale" to start.'}
            </div>
          )}
        </div>
      )}

      {/* ── C) Grand Total summary ────────────────────────── */}
      {selArtist && !calcLoading && breakdown && (
        <div style={{ ...card, padding:16, marginBottom:20, background:'#fdf4ff', border:'1.5px solid #e9d5ff' }}>
          <div style={{ fontSize:13, fontWeight:800, color:'#6b21a8', marginBottom:10 }}>
            💰 Total Payout — {artistName ? `${artistName} · ` : ''}{months[selMonth]} {selYear}
          </div>
          <div style={{ display:'flex', flexDirection:'column' as const, gap:7 }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
              <span style={{ color:'#374151' }}>A) Fluffy Pub (auto)</span>
              <span style={{ fontWeight:700 }}>
                {thbFmt(breakdown.totalEarningTHB)}
                {breakdown.totalEarningUSD > 0 && <span style={{ color:'#1d4ed8', marginLeft:8 }}>+ {usdFmt(breakdown.totalEarningUSD)}</span>}
              </span>
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
              <span style={{ color:'#374151' }}>B) External (manual)</span>
              <span style={{ fontWeight:700 }}>{thbFmt(extTotal)}</span>
            </div>
            <div style={{ height:1, background:'#e9d5ff', margin:'2px 0' }} />
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontWeight:800, color:'#4c1d95', fontSize:14 }}>C) Grand Total</span>
              <span style={{ fontSize:17, fontWeight:900, color:'#4c1d95' }}>
                {thbFmt(grandTotalTHB)}
                {breakdown.totalEarningUSD > 0 && <span style={{ fontSize:13, color:'#1d4ed8', marginLeft:8 }}>+ {usdFmt(breakdown.totalEarningUSD)}</span>}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Create form */}
      {selArtist && !calcLoading && (
        <div style={{ ...card, padding:20, marginBottom:20 }}>
          <h3 style={{ fontSize:15, fontWeight:800, color:'#111827', marginBottom:16 }}>
            {editId ? '✏️ Edit' : '+ New'} Payout — {artistName} · {months[selMonth]} {selYear}
          </h3>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Calculated Earning THB (฿)</label>
              <input type="number" value={fCalcTHB} onChange={e=>setFCalcTHB(e.target.value)} placeholder="Auto-filled from orders"
                style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Calculated Earning USD ($)</label>
              <input type="number" value={fCalcUSD} onChange={e=>setFCalcUSD(e.target.value)} placeholder="Auto-filled from orders"
                style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Paid Amount THB (฿)</label>
              <input type="number" value={fPaidTHB} onChange={e=>setFPaidTHB(e.target.value)} placeholder="0"
                style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Paid Amount USD ($)</label>
              <input type="number" value={fPaidUSD} onChange={e=>setFPaidUSD(e.target.value)} placeholder="0"
                style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
            </div>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>USD → THB Rate <span style={{ color:'#9ca3af', fontWeight:400 }}>(optional)</span></label>
              <input type="number" value={fRate} onChange={e=>setFRate(e.target.value)} placeholder="e.g. 35.5"
                style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }}
                onFocus={e=>e.target.style.borderColor=P} onBlur={e=>e.target.style.borderColor='#e5e7eb'} />
              {usdEquiv !== null && <div style={{ fontSize:11, color:'#1d4ed8', marginTop:4 }}>= ฿{usdEquiv.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} equivalent</div>}
            </div>
            <div>
              <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Status</label>
              <select value={fStatus} onChange={e=>setFStatus(e.target.value)} style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none' }}>
                <option value="pending">⏳ Pending</option>
                <option value="paid">✅ Paid</option>
              </select>
            </div>
            {fStatus === 'paid' && (
              <div>
                <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Paid Date</label>
                <input type="date" value={fPaidAt} onChange={e=>setFPaidAt(e.target.value)}
                  style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', boxSizing:'border-box' as const }} />
              </div>
            )}
          </div>

          <div style={{ marginBottom:14 }}>
            <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Note for artist</label>
            <textarea value={fNote} onChange={e=>setFNote(e.target.value)} rows={2} placeholder="e.g. Bank transfer ref #1234…"
              style={{ width:'100%', padding:'9px 13px', borderRadius:10, border:'1.5px solid #e5e7eb', fontSize:13, outline:'none', resize:'vertical' as const, boxSizing:'border-box' as const }} />
          </div>

          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:12, fontWeight:700, color:'#374151', marginBottom:5 }}>Payout Proof (image / PDF)</label>
            {fProof ? (
              <div style={{ display:'flex', gap:10, alignItems:'center', background:'#f0fdf4', border:'1.5px solid #86efac', borderRadius:10, padding:'10px 14px' }}>
                <a href={fProof} target="_blank" rel="noreferrer" style={{ flex:1, color:'#059669', fontWeight:700, fontSize:13 }}>📎 View proof</a>
                <label style={{ cursor:'pointer' }}>
                  <span style={{ fontSize:12, fontWeight:700, color:'#2563eb', background:'#dbeafe', borderRadius:8, padding:'4px 10px' }}>Replace</span>
                  <input type="file" accept="image/*,.pdf" style={{ display:'none' }} onChange={e=>{ const f=e.target.files?.[0]; if(f)uploadProof(f); e.target.value=''; }} />
                </label>
              </div>
            ) : (
              <label style={{ cursor:proofUploading?'not-allowed':'pointer', display:'block' }}>
                <div style={{ background:'#f9fafb', border:'2px dashed #d1d5db', borderRadius:10, padding:'12px', textAlign:'center' as const, fontSize:13, color:proofUploading?'#9ca3af':'#374151', fontWeight:600 }}>
                  {proofUploading ? '⏳ Uploading…' : '📎 Upload Proof (image / PDF)'}
                </div>
                <input type="file" accept="image/*,.pdf" style={{ display:'none' }} disabled={proofUploading} onChange={e=>{ const f=e.target.files?.[0]; if(f)uploadProof(f); e.target.value=''; }} />
              </label>
            )}
          </div>

          {msg && <div style={{ marginBottom:12, padding:'9px 13px', borderRadius:10, background:msg.startsWith('✓')?'#d1fae5':'#fee2e2', color:msg.startsWith('✓')?'#065f46':'#dc2626', fontSize:13, fontWeight:600 }}>{msg}</div>}
          <button onClick={save} disabled={saving} style={{ background:saving?P+'88':P, color:'white', border:'none', cursor:'pointer', padding:'10px 28px', borderRadius:12, fontSize:14, fontWeight:700, fontFamily:'inherit' }}>
            {saving ? 'Saving…' : (editId ? 'Update Payout' : 'Create Payout Record')}
          </button>
        </div>
      )}

      {/* Payout history */}
      {selArtist && (
        <div style={{ ...card, overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:'1px solid #f3f4f6', fontWeight:800, fontSize:14, color:'#111827' }}>
            Payout History{artistName && ` — ${artistName}`}
          </div>
          {calcLoading ? <div style={{ textAlign:'center', padding:32, color:'#9ca3af' }}>Loading…</div>
            : !payouts.length ? <div style={{ textAlign:'center', padding:32, color:'#9ca3af' }}>No payout records yet.</div>
            : (
            <div style={{ overflowX:'auto' as const }}>
              <table style={{ width:'100%', borderCollapse:'collapse', minWidth:600 }}>
                <thead><tr style={{ background:'#f9fafb', borderBottom:'2px solid #f3f4f6' }}>
                  {['Period','Fluffy Pub THB','Fluffy Pub USD','External ฿','Paid THB','Paid USD','Status','Proof',''].map(h=><th key={h} style={{ textAlign:'left', padding:'10px 12px', fontSize:11, color:'#9ca3af', fontWeight:700, whiteSpace:'nowrap' as const }}>{h}</th>)}
                </tr></thead>
                <tbody>{payouts.map(py=>(
                  <tr key={py.id} style={{ borderBottom:'1px solid #f9fafb' }}>
                    <td style={{ padding:'10px 12px', fontWeight:700, color:'#111827', fontSize:13, whiteSpace:'nowrap' as const }}>{months[py.month]} {py.year}</td>
                    <td style={{ padding:'10px 12px', fontSize:12, fontWeight:700 }}>{thbFmt(py.calculated_earning_thb || py.calculated_earning || 0)}</td>
                    <td style={{ padding:'10px 12px', fontSize:12, fontWeight:700, color:'#1e40af' }}>{usdFmt(py.calculated_earning_usd || 0)}</td>
                    <td style={{ padding:'10px 12px', fontSize:12, fontWeight:700, color:'#7c3aed' }}>
                      {Array.isArray(py.external_sales) && py.external_sales.length > 0 ? thbFmt(py.external_sales.reduce((s:number,i:any)=>s+(Number(i.royalty_amount)||0),0)) : '—'}
                    </td>
                    <td style={{ padding:'10px 12px', fontSize:12, fontWeight:700, color:'#059669' }}>{thbFmt(py.paid_amount_thb || py.paid_amount || 0)}</td>
                    <td style={{ padding:'10px 12px', fontSize:12, fontWeight:700, color:'#0070ba' }}>{usdFmt(py.paid_amount_usd || 0)}</td>
                    <td style={{ padding:'10px 12px' }}><span style={{ background:py.status==='paid'?'#d1fae5':'#fef3c7', color:py.status==='paid'?'#059669':'#d97706', borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:700 }}>{py.status==='paid'?'✅ Paid':'⏳ Pending'}</span></td>
                    <td style={{ padding:'10px 12px' }}>{py.payout_proof_url ? <a href={py.payout_proof_url} target="_blank" rel="noreferrer" style={{ color:P, fontWeight:700, fontSize:12 }}>View</a> : <span style={{ color:'#9ca3af', fontSize:12 }}>—</span>}</td>
                    <td style={{ padding:'10px 12px' }}>
                      <div style={{ display:'flex', gap:6 }}>
                        <button onClick={()=>{ setSelMonth(py.month); setSelYear(py.year); }}
                          style={{ padding:'5px 10px', borderRadius:8, border:'1px solid #e5e7eb', background:'white', cursor:'pointer', fontSize:12, fontWeight:600, color:'#374151' }}>Edit</button>
                        <button onClick={()=>setDelConfirm(py.id)}
                          style={{ padding:'5px 10px', borderRadius:8, border:'1px solid #fca5a5', background:'#fef2f2', cursor:'pointer', fontSize:12, fontWeight:700, color:'#dc2626' }}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Delete modal */}
      {delConfirm && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'white', borderRadius:20, padding:32, maxWidth:400, width:'90%', boxShadow:'0 8px 32px rgba(0,0,0,0.18)' }}>
            <div style={{ fontSize:36, textAlign:'center', marginBottom:12 }}>🗑️</div>
            <h3 style={{ fontSize:17, fontWeight:800, color:'#111827', textAlign:'center', marginBottom:10 }}>Delete Payout Record?</h3>
            <p style={{ fontSize:13, color:'#6b7280', textAlign:'center', lineHeight:1.6, marginBottom:24 }}>
              This permanently removes the payout record. Orders, products, and sales history are not affected.
            </p>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={()=>setDelConfirm(null)} style={{ flex:1, padding:'10px', borderRadius:12, border:'1.5px solid #e5e7eb', background:'white', cursor:'pointer', fontSize:14, fontWeight:700, color:'#374151' }}>Cancel</button>
              <button onClick={()=>deletePayout(delConfirm)} style={{ flex:1, padding:'10px', borderRadius:12, border:'none', background:'#dc2626', cursor:'pointer', fontSize:14, fontWeight:700, color:'white' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
