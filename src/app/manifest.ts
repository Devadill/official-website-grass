import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PMR Wira SMK Negeri 2 Banyumas',
    short_name: 'PMR Wira',
    description: 'Situs resmi PMR Wira SMK Negeri 2 Banyumas',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFCF8',
    theme_color: '#385A45',
    lang: 'id',
    icons: [
      {
        src: '/logo-pmr-square.webp',
        sizes: '512x512',
        type: 'image/webp',
        purpose: 'any',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
