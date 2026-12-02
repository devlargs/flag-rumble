import { SerwistProvider } from '@serwist/turbopack/react';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { RoundProvider } from '../features/solo/RoundProvider';
import './global.css';

export const metadata: Metadata = {
  title: 'Flag Rumble',
  description: 'A fun flag quiz for kids.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#1d4ed8',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === 'development'}>
          <RoundProvider>{children}</RoundProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
