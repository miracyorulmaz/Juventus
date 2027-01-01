/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
  // Sharp loads libvips at runtime. Include the shared library in admin functions.
  outputFileTracingIncludes: {
    '/admin/**': ['./node_modules/@img/sharp-libvips-linux-x64/lib/**/*'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '5mb',
    },
  },
};

module.exports = nextConfig;
