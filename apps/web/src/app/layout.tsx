import { SerwistProvider } from '@serwist/turbopack/react';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { RoundProvider } from '../features/solo/RoundProvider';
import './global.css';

// Downloaded at build time and served from our own origin — no font requests at run time
// (constitution V: works offline, nothing hotlinked).
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Flag Rumble',
  description: 'A fun flag quiz for kids.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#f7f5ec',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === 'development'}>
          <RoundProvider>{children}</RoundProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
