import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Flag Rumble',
    short_name: 'Flag Rumble',
    description: 'A fun flag quiz for kids.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff8ec',
    theme_color: '#1d4ed8',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
