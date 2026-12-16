import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // @freshcart/* packages ship TypeScript source, not compiled output.
  transpilePackages: ['@freshcart/ui', '@freshcart/api', '@freshcart/types'],
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
