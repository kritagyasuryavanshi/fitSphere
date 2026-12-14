import { ImageResponse } from 'next/og';

// The picture a shared link shows, on WhatsApp for example.
export const alt = 'FitSphere: learn boxing and gym training, step by step';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#111111', color: '#ffffff', padding: 80 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 40, fontWeight: 700 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: '#d4f000' }} />
          FitSphere
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 92, fontWeight: 800, lineHeight: 1.05 }}>
          <span>Learn boxing and gym training,</span>
          <span style={{ color: '#d4f000' }}>step by step.</span>
        </div>
        <div style={{ display: 'flex', fontSize: 34, color: '#cfcfcf' }}>Free beginner plans, lessons and a form check on your phone</div>
      </div>
    ),
    size,
  );
}
