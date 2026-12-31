import React from 'react';
import { useTheme } from '../lib/theme';
import { useLang } from '../lib/lang';

const LINE_ID = '@fluffydrawing.th';
const LINE_URL = 'https://line.me/R/ti/p/%40fluffydrawing.th';

// Help box shown with a customer's order: problems, address changes and questions go to LINE.
export default function OrderSupport({ orderRef }: { orderRef: string }) {
  const { theme } = useTheme();
  const { tRaw } = useLang();

  return (
    <div style={{ background: 'white', borderRadius: 20, padding: '18px 20px', marginTop: 16, marginBottom: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.06)', fontFamily: theme.fontFamily, textAlign: 'center' }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: theme.textColor, marginBottom: 6 }}>
        💬 {tRaw('ต้องการความช่วยเหลือ?', 'Need help with your order?')}
      </div>
      <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6, margin: '0 0 12px' }}>
        {tRaw(
          'พบปัญหา ต้องการเปลี่ยนที่อยู่ หรือสอบถามเรื่องอื่น ๆ ทักหาเราทาง LINE ได้เลย หากต้องการเปลี่ยนที่อยู่ กรุณาแจ้งก่อนจัดส่ง',
          'Problems, a change of address or any other question? Message us on LINE. To change your address, please tell us before your parcel is shipped.'
        )}
        <br />
        {tRaw('แจ้งเลขคำสั่งซื้อ', 'Please send us your order number')} <strong style={{ color: theme.primaryColor }}>#{orderRef}</strong>
      </p>
      <a href={LINE_URL} target="_blank" rel="noreferrer"
        style={{ display: 'block', background: '#06C755', color: 'white', textDecoration: 'none', padding: '12px 16px', borderRadius: 14, fontSize: 14, fontWeight: 800 }}>
        {tRaw('ติดต่อทาง LINE', 'Contact us on LINE')} {LINE_ID}
      </a>
    </div>
  );
}
