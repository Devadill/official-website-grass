/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  experimental: {
    serverActions: {
      bodySizeLimit: '6mb',
    },
  },
  serverExternalPackages: ['sharp', 'mysql2'],
  async redirects() {
    return [
      { source: '/index.php', destination: '/', permanent: true },
      { source: '/artikel.php', destination: '/artikel', permanent: true },
      { source: '/sejarah.php', destination: '/sejarah', permanent: true },
      { source: '/struktur.php', destination: '/struktur', permanent: true },
      { source: '/filosofi.php', destination: '/filosofi', permanent: true },
      { source: '/admin/login.php', destination: '/admin/login', permanent: true },
    ];
  },
};

export default nextConfig;
