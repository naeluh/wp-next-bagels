import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  images: {
    qualities: [50, 75, 100],
  },
  async redirects() {
    return [{ source: '/bagel', destination: '/bagels', permanent: true }];
  },
};

export default nextConfig;
