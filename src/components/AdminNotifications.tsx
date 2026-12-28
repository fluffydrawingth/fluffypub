// Admin panel notifications: what is waiting (new orders, payment slips, artist
// and Fluffy Creator requests), checked every minute while the panel is open.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

export type NoticeTab = 'orders' | 'artist-requests' | 'affiliate-requests';
export interface Notice { id: string; tab: NoticeTab; icon: string; text: string; when: string }

const SEEN_KEY = 'fluffy_admin_orders_seen';
const EVERY_MS = 60_000;
// Unpaid orders count as new until the Orders tab is opened.
const lastSeen = () => localStorage.getItem(SEEN_KEY) || new Date(Date.now() - 7 * 86400000).toISOString();

const money = (o: any) => o.currency === 'USD' ? `$${Number(o.total_usd || 0).toFixed(2)}` : `฿${Number(o.total_thb || 0).toLocaleString('th-TH')}`;
const orderText = (o: any, label: string) => `${label} #${String(o.id).slice(-8).toUpperCase()} · ${o.customer_name || ''} · ${money(o)}`;

function toNotices(d: any): Notice[] {
  return [
    ...d.slips.map((o: any) => ({ id: `slip-${o.id}`, tab: 'orders', icon: '💳', text: orderText(o, 'Payment slip to check'), when: o.slip_uploaded_at || o.created_at })),
    ...d.newOrders.map((o: any) => ({ id: `order-${o.id}`, tab: 'orders', icon: '📦', text: orderText(o, 'New order'), when: o.created_at })),
    ...d.artistRequests.map((r: any) => ({ id: `artist-${r.id}`, tab: 'artist-requests', icon: '🙋', text: `New artist request · ${r.username || r.email || ''}`, when: r.request_date })),
    ...d.creatorRequests.map((r: any) => ({ id: `creator-${r.id}`, tab: 'affiliate-requests', icon: '🤝', text: `New Fluffy Creator request · ${r.username || r.email || ''}`, when: r.request_date })),
  ] as Notice[];
}

export function useAdminNotifications(enabled: boolean, currentTab: string) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [popup, setPopup] = useState<Notice[]>([]);
  const [failed, setFailed] = useState(false);
  const known = useRef<Set<string> | null>(null);

  const refresh = useCallback(() => {
    if (!enabled) return;
    api.getAdminNotifications(lastSeen()).then((d: any) => {
      if (!Array.isArray(d?.slips)) { setFailed(true); return; }
      const next = toNotices(d);
      // Pop up only for things that arrived after the panel was opened.
      if (known.current) {
        const fresh = next.filter(n => !known.current!.has(n.id));
        if (fresh.length) setPopup(fresh);
      }
      known.current = new Set([...(known.current || []), ...next.map(n => n.id)]);
      setNotices(next);
      setFailed(false);
    }).catch(() => setFailed(true));
  }, [enabled]);

  // On open, when switching tabs, every minute, and when coming back to the window.
  useEffect(() => { refresh(); }, [refresh, currentTab]);
  useEffect(() => {
    const timer = window.setInterval(refresh, EVERY_MS);
    window.addEventListener('focus', refresh);
    window.addEventListener('fluffy:admin-changed', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener('fluffy:admin-changed', refresh); };
  }, [refresh]);

  const count = (tab: NoticeTab) => notices.filter(n => n.tab === tab).length;

  useEffect(() => {
    if (!enabled) return;
    const before = document.title;
    document.title = notices.length ? `(${notices.length}) Admin | Fluffy Pub` : 'Admin | Fluffy Pub';
    return () => { document.title = before; };
  }, [enabled, notices.length, currentTab]);

  const markOrdersSeen = () => {
    localStorage.setItem(SEEN_KEY, new Date().toISOString());
    setNotices(list => list.filter(n => !n.id.startsWith('order-')));
  };

  return { notices, count, popup, closePopup: () => setPopup([]), failed, markOrdersSeen };
}

const ago = (when: string) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(when).getTime()) / 60000));
  if (!Number.isFinite(min)) return '';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.round(min / 60)} h ago`;
  return `${Math.round(min / 1440)} d ago`;
};

const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: '1px solid #f3f4f6', cursor: 'pointer', padding: '10px 0', fontSize: 13.5, color: '#111827', fontFamily: 'inherit' };

export function NotificationsCard({ notices, failed, onOpen }: { notices: Notice[]; failed: boolean; onOpen: (tab: NoticeTab) => void }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? notices : notices.slice(0, 6);
  return (
    <div style={{ margin: '24px 32px 0', background: 'white', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.06)', padding: '16px 20px' }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: '#111827', marginBottom: notices.length ? 6 : 0 }}>
        🔔 {notices.length ? `Needs your attention (${notices.length})` : failed ? 'Could not check for notifications' : 'Nothing is waiting for you'}
      </div>
      {shown.map(n => (
        <button key={n.id} style={row} onClick={() => onOpen(n.tab)}>
          <span style={{ fontSize: 17 }}>{n.icon}</span>
          <span style={{ flex: 1, minWidth: 0 }}>{n.text}</span>
          <span style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>{ago(n.when)}</span>
        </button>
      ))}
      {notices.length > 6 && <button onClick={() => setShowAll(v => !v)} style={{ ...row, color: '#f472b6', fontWeight: 700 }}>{showAll ? 'Show less' : `Show all ${notices.length}`}</button>}
    </div>
  );
}

export function NotificationPopup({ popup, onOpen, onClose }: { popup: Notice[]; onOpen: (tab: NoticeTab) => void; onClose: () => void }) {
  if (!popup.length) return null;
  const first = popup[0];
  return (
    <div role="status" style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 60, maxWidth: 360, background: 'white', border: '2px solid #f472b6', borderRadius: 16, boxShadow: '0 10px 30px rgba(0,0,0,0.15)', padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span style={{ fontSize: 20 }}>{first.icon}</span>
      <button onClick={() => { onOpen(first.tab); onClose(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 13.5, fontWeight: 700, color: '#111827', fontFamily: 'inherit', padding: 0 }}>
        {first.text}{popup.length > 1 ? ` (+${popup.length - 1} more)` : ''}
      </button>
      <button aria-label="Close notification" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#9ca3af' }}>✕</button>
    </div>
  );
}
